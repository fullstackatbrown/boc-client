"use client"

import { SignupStatus, TripParticipant, TripStatus, TripWithSignup } from "@/models/models";
import { Requesters } from "@/scripts/requests";
import { AxiosResponse } from "axios";
import { ReactNode, useState, useEffect, SetStateAction, Dispatch } from "react";
import ParticipantList from "./ParticipantList";
import Dropdown from "@/components/Dropdown";
import { ArrowDownTrayIcon, ClipboardDocumentCheckIcon, ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import HoverButton, { HoverButtonProps } from "@/components/HoverButton";
import Popup from "@/components/Popup";
import DriverTable from "./DriverTable";
import { AddParticipantsMenu, CopyEmailsMenu, copyStringsToClipboard } from "./PreTripMenus";


function downloadSingupsCsv(signups: TripParticipant[]) {
  //Generate headers and rows and compile into content list
  const headers = ['First Name', 'Last Name', 'Email', 'Status', 'Confirmed', 'Paid', 'Driver', 'Driver Seats'];
  const rows = signups.map(p => [
    p.firstName,
    p.lastName,
    p.email,
    p.status,
    p.confirmed ? 'Yes' : 'No',
    p.paid ? 'Yes' : 'No',
    p.driver ? 'Yes' : 'No', //Signed up as a driver on this trip
    p.driver ? p.driverSeats : '',
  ]);
  const csvContent = [
    headers.join(','),
    ...rows.map(r => r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
  ].join('\n');
  //Create downloadable blob and temporary download link
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', 'trip_signups.csv');
  //Force download link click
  document.body.appendChild(link);
  link.click();
  //Remove temporary download objects
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const copyIcon = <ClipboardDocumentIcon className={`w-5 h-5 text-boc_darkgreen`}/>
const copiedIcon = <ClipboardDocumentCheckIcon className={`w-5 h-5 text-boc_darkgreen`}/>
//`content` replaces the default single participant table (drivers and participants split);
//`allSignups` is every signup, which Pre-Trip's Copy Emails menu picks lists from
function ParticipantDropdown({ header, signups, trip, reqs, setParticipantPopup, waitlistCount, content, allSignups }:{ header: string, signups: TripParticipant[], trip: TripWithSignup, reqs?: Requesters, setParticipantPopup?: Dispatch<SetStateAction<boolean>>, waitlistCount?: number, content?: ReactNode, allSignups?: TripParticipant[] }) {
  const [currCopyIcon, setCurrCopyIcon] = useState<ReactNode>(copyIcon);
  const preTrip = setParticipantPopup && reqs; //Pre-Trip is the one caller passing these
  let sideActions: (HoverButtonProps | ReactNode)[] = [];
  //Pre-Trip copies emails from its Copy Emails menu instead
  if (!preTrip) sideActions.push({
    header: "Copy Emails",
    icon: copyIcon,
    repIcon: {
      replacementIcon: copiedIcon,
      currIcon: currCopyIcon,
      setCurrIcon: setCurrCopyIcon,
    },
    onClick: () => { copyStringsToClipboard(signups.map((tp) => tp.email)) }
  });
  sideActions.push({
    header: "Download Table as CSV",
    icon: <ArrowDownTrayIcon className={`w-5 h-5 text-boc_darkgreen`}/>,
    onClick: () => { downloadSingupsCsv(signups) }
  });
  if (preTrip) sideActions.push(
    <AddParticipantsMenu trip={trip} reqs={reqs} waitlistCount={waitlistCount ?? 0}
      selected={signups} onEmptyWaitlist={() => setParticipantPopup(true)}/>,
    <CopyEmailsMenu signups={allSignups ?? signups}/>
  )
  return <Dropdown
    header={header}
    content={content ?? <ParticipantList trip={trip} participants={signups} reqs={reqs}/>}
    sideActions={sideActions}
  />
}

const tableLabel = (text: string) => <h3 className="px-2 text-lg font-bold text-boc_darkbrown">{text}</h3>;

//From Pre-Trip on, a trip with drivers shows them in their own table, with seats, above
//everyone else; `reqs` enables Remove Participant on both, as on the single table
function DriverSplit({ trip, list, reqs }:{ trip: TripWithSignup, list: TripParticipant[], reqs?: Requesters }) {
  const drivers = list.filter((tp) => tp.driver);
  if (!trip.driversWanted && drivers.length === 0) return <ParticipantList trip={trip} participants={list} reqs={reqs}/>;
  return (
    <div className="flex flex-col gap-4">
      <div>{tableLabel("Drivers")}{drivers.length
        ? <ParticipantList trip={trip} participants={drivers} reqs={reqs} showSeats/>
        : <p className="px-2 italic text-boc_darkbrown">No drivers on the trip.</p>}</div>
      <div>{tableLabel("Participants")}<ParticipantList trip={trip} participants={list.filter((tp) => !tp.driver)} reqs={reqs}/></div>
    </div>
  );
}

//The link to the waiver page leaders send the club administrator, from Pre-Trip on. The
//whole bar is one button: clicking anywhere copies the link.
function WaiverLinkBar({ trip }:{ trip: TripWithSignup }) {
  const [copied, setCopied] = useState<boolean>(false);
  if (!trip.waiverKey) return null; //The server has no WAIVER_LINK_SECRET set
  const url = `${window.location.origin}/trips/waivers?id=${trip.id}&key=${trip.waiverKey}`;
  return (
    <button
      type="button"
      title="Click to copy"
      className="w-full p-4 rounded-lg bg-boc_lightbrown hover:bg-boc_earthyorange transition text-left flex items-center gap-2 cursor-pointer"
      onClick={() => { copyStringsToClipboard([url]); setCopied(true); }}
    >
      <span className="font-bold shrink-0">Waiver Page Link:</span>
      <span className="min-w-0 break-all text-boc_darkbrown">{url}</span>
      <span className="shrink-0">{copied ? copiedIcon : copyIcon}</span>
    </button>
  )
}

export default function KeyInfoBar({ trip, reqs }:{ trip: TripWithSignup, reqs: Requesters }) {
  const { backendGet } = reqs;
  const [signups, setSignups] = useState<TripParticipant[]|null>(null);
  const [selectedSignups, setSelectedSignups] = useState<TripParticipant[]|null>(null);
  const [addParticipantPopup, setAddParticipantPopup] = useState<boolean>(false);
  useEffect(()=>{
    backendGet(`/trip/${trip.id}/lead/participants`)
      .then((res: AxiosResponse<any,any>) => {
        setSignups(res.data)
        setSelectedSignups(res.data.filter((signup: TripParticipant) => signup.status == SignupStatus.Selected))
      }).catch((err) => alert(`ERROR: ${err}`));
  },[trip.id, backendGet])
  const Bar = (text: ReactNode) => <div className="p-4 rounded-lg bg-gray-200 w-full">{text}</div>
  let content;
  switch (trip.status) {
    case TripStatus.Staging:
      //Complete is handled in its own case below - it is NOT a fall-through of this one
      content = <></>;
      break;
    case TripStatus.Open:
      if (signups) {
        const bar = Bar(<p>
          <span className="font-bold">Signups:&nbsp;</span> 
          {signups.length}  {signups.length < trip.maxSize 
            ? <>❌<span className="text-red-500 italic"> less signups than trip size</span></>
            : <>✅<span className="text-green-500 italic"> more (or equal) signups than trip size</span></>
          }
          </p>);
        //Driver signups get their own table above everyone else's, once a trip wants drivers
        const drivers = signups.filter((tp) => tp.driver);
        const tables = trip.driversWanted || drivers.length > 0
          ? <div className="flex flex-col gap-4">
              <div>{tableLabel("Drivers")}<DriverTable trip={trip} drivers={drivers} reqs={reqs}/></div>
              <div>{tableLabel("Participants")}<ParticipantList trip={trip} participants={signups.filter((tp) => !tp.driver)}/></div>
            </div>
          : undefined;
        content = <div className="flex flex-col gap-1">
          <ParticipantDropdown header="Signup List" signups={signups} trip={trip} content={tables}/>
          { bar }
        </div>
      }
      break;
    case TripStatus.PreTrip:
      if (signups && selectedSignups) {
        const confirmedNum = selectedSignups.reduce((accum: number, tp: TripParticipant) => (tp.confirmed ? accum + 1 : accum), 0);
        const paidNum = selectedSignups.reduce((accum: number, tp: TripParticipant) => (tp.paid ? accum + 1 : accum), 0);
        const bar = Bar(<div className="flex flex-wrap gap-3">
            <p><span className="font-bold">Confirmed:</span>&nbsp;{confirmedNum} / {selectedSignups.length}</p>
            <p><span className="font-bold">Paid:</span>&nbsp;{paidNum} / {selectedSignups.length}</p>
          </div>);
        content = <div className="flex flex-col gap-1">
          <ParticipantDropdown header="Participant List" signups={selectedSignups} trip={trip} reqs={reqs} setParticipantPopup={setAddParticipantPopup}
            waitlistCount={signups.filter((tp) => tp.status == SignupStatus.Waitlisted).length} allSignups={signups}
            content={<DriverSplit trip={trip} list={selectedSignups} reqs={reqs}/>}/>
          { bar }
          <WaiverLinkBar trip={trip} />
        </div>
      }
      break;
    case TripStatus.PostTrip:
      if (selectedSignups) {
        const paidNum = selectedSignups.reduce((accum: number, tp: TripParticipant) => (tp.paid ? accum + 1 : accum), 0);
        const bar = Bar(<div className="flex flex-wrap gap-3">
            <p><span className="font-bold">Paid:</span>&nbsp;{paidNum} / <span className="text-red-500">?</span>&nbsp;<span className="italic">Take attendance to know how many payments are needed</span></p>
          </div>);
        content = <div className="flex flex-col gap-1">
          <ParticipantDropdown header="Participant List" signups={selectedSignups} trip={trip}
            content={<DriverSplit trip={trip} list={selectedSignups}/>}/>
          { bar }
          <WaiverLinkBar trip={trip} />
        </div>
      }
      break;
    case TripStatus.Complete:
      if (signups) {
        const attendedSignups = signups.filter((tp: TripParticipant) => tp.status == SignupStatus.Attended);
        const paidNum = attendedSignups.reduce((accum: number, tp: TripParticipant) => (tp.paid ? accum + 1 : accum), 0);
        const paymentsNeeded = attendedSignups.length;
        const bar = Bar(<div className="flex flex-wrap gap-3">
            <p>
              <span className="font-bold">Paid:</span>&nbsp;{paidNum} / {paymentsNeeded}&nbsp;
              { paidNum < paymentsNeeded ? <>❌</> : <>✅</> }
            </p>
          </div>);
        content = <div className="flex flex-col gap-1">
          <ParticipantDropdown header="Participant List" signups={attendedSignups} trip={trip}
            content={<DriverSplit trip={trip} list={attendedSignups}/>}/>
          { bar }
          <WaiverLinkBar trip={trip} />
        </div>
      }
      break;
  }
  return (content 
    ? <>
      { content }
      { addParticipantPopup 
        ? <Popup onClose={()=>{setAddParticipantPopup(false)}}>
            <p className="mt-2">No more signups on the waitlist to add.</p>
          </Popup>
        : <></>
      }
    </> : <></>)
}