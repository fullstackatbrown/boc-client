"use client"

import { SignupStatus, TripParticipant, TripStatus, TripWithSignup } from "@/models/models";
import { Requesters } from "@/scripts/requests";
import { EditIcon, EditableComponent } from "./editable";
import { Dispatch, ReactNode, SetStateAction, useEffect, useState } from "react";
import BOCButton from "@/components/BOCButton";
import KeyInfoBar from "./KeyInfoBar";
import Popup from "@/components/Popup";
import AttendanceForm from "./AttendanceForm";
import CancelTripButton from "./CancelTripButton";
import { StatusState, stageState } from "./statusBarState";



interface StatusText {
  past: string,
  current: string, 
  future: string,
}

interface StatusButtonInfo {
  stat: TripStatus,
  text: StatusText,
  onClick: ()=>void,
}

const statusButtonInfos = (trip: TripWithSignup, reqs: Requesters, setPopup: Dispatch<SetStateAction<boolean>>, showAttendanceForm: boolean, setShowAttendanceForm: Dispatch<SetStateAction<boolean>>) => {
  const { backendPost } = reqs;
  const simpleUpdate = (path: string) => {
    backendPost(path, {})
      .then(() => window.location.reload())
      .catch((err) => {
        switch (err.status) {
          case (403):
          case (422):
            alert(`The backend didn't like what you just tried to do. Here's what it had to say about it: ${err.response.data.errMessage}`);
            break;
          default:
            alert(`ERROR. You shouldn't be seeing this! Contact the website's admin and send them a picture of this message! ${err}`);
            console.log(err);
            break;
        }
      })
  }
  return [
    {
      stat: TripStatus.Staging,
      text: {
        past: "Trip Staged",
        current: "In Staging",
        future: "---" //This should never be displayed
      },
      onClick: ()=>{} //This should never be called
    },
    {
      stat: TripStatus.Open,
      text: {
        past: "Trip Opened",
        current: "Trip Open",
        future: "Open Trip",
      },
      onClick: () => simpleUpdate(`/trip/${trip.id}/lead/open`),
    },
    {
      stat: TripStatus.PreTrip,
      text: {
        past: "Pre-Trip",
        current: "Pre-Trip",
        future: "Run Lottery",
      },
      onClick: () => simpleUpdate(`/trip/${trip.id}/lead/lottery`),
    },
    {
      stat: TripStatus.PostTrip,
      text: {
        past: "Post-Trip",
        current: "Post-Trip",
        future: "Run Trip",
      },
      onClick: () => setPopup(true) //Trip running happens automatically
    },
    {
      stat: TripStatus.Complete,
      text: {
        past: "---", //This should never be displayed
        current: "Attendance Taken",
        future: "Attendance",
      },
      onClick: ()=>{
        if (showAttendanceForm) setShowAttendanceForm(false)
        else setShowAttendanceForm(true)
      }
    }
  ]
}

function StatusButton({ state, text, onClick }:{ state: StatusState, text: StatusText, onClick: ()=>void }) {
  const BlankHeader = <div className="h-7 m-2"></div>;
  const Header = ({ text }:{ text: string }) => <div className="h-7 m-2 font-sm text-boc_medbrown font-funky text-center border-boc_medbrown border-b-2 flex items-center justify-center">{text}</div>;
  let extraStyle, currText, headerEl;
  switch (state) {
    case StatusState.Past:
      extraStyle = "border-dashed border-boc_medbrown opacity-50";
      currText = text.past;
      headerEl = BlankHeader;
      break;
    case StatusState.Current:
      extraStyle = "border-boc_medbrown";
      currText = text.current;
      headerEl = <Header text="Current"/>;
      break;
    case StatusState.Next:
      extraStyle = "border-boc_green bg-boc_green text-white text-xl font-bold transition ease-in hover:bg-green-700 hover:border-green-700";
      currText = text.future;
      headerEl = <Header text="Next"/>;
      break;
    case StatusState.Future:
      extraStyle = "border-boc_green opacity-50";
      currText = text.future;
      headerEl = BlankHeader;
      break;
  }
  return (
    //Below desktop every stage takes its own full-width row
    <div className={`flex flex-col ${state == StatusState.Next ? "w-full desktop:w-2/6" : "w-full desktop:w-1/6"}`}>
      { headerEl }
      <div className={`py-3 px-3 rounded-xl border-4 text-center ${extraStyle}`} onClick={state == StatusState.Next ? onClick : ()=>{}}>
        { currText }
      </div>
    </div>
  )
}

function TripStatusBar({ trip, reqs, setPopup, showAttendanceForm, setShowAttendanceForm }:{ trip: TripWithSignup, reqs: Requesters, setPopup: Dispatch<SetStateAction<boolean>>, showAttendanceForm: boolean, setShowAttendanceForm: Dispatch<SetStateAction<boolean>> }) {
  return (
    trip.status == TripStatus.Complete 
      ? <div className="py-4 text-xl rounded-xl text-center bg-boc_medbrown text-white font-funky">Trip Complete!</div>
      //flex-nowrap at desktop: the five stages total exactly 6/6, so the gaps would otherwise wrap one off
      : <div className="flex flex-wrap desktop:flex-nowrap gap-2">
        { 
          statusButtonInfos(trip, reqs, setPopup, showAttendanceForm, setShowAttendanceForm).map((buttonInf: StatusButtonInfo)=>{
            const state = stageState(buttonInf.stat, trip.status);
            return <StatusButton 
                key={buttonInf.stat}
                state={state} 
                text={buttonInf.text} 
                onClick={buttonInf.onClick}
              />
          }) 
        }
      </div>
  )
}

//Yes/No, edited like the size fields beside it. Only before the lottery, and not once a driver
//has been selected; turning it off with driver signups asks first, since the server converts
//them to normal signups and emails those drivers.
function DriversWanted({ trip, reqs }:{ trip: TripWithSignup, reqs: Requesters }) {
  const [editing, setEditing] = useState(false);
  const [drivers, setDrivers] = useState<TripParticipant[]>([]);
  const [loaded, setLoaded] = useState(trip.status === TripStatus.Staging); //Staging has no signups to load
  const [confirmingOff, setConfirmingOff] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (trip.status !== TripStatus.Open) return;
    reqs.backendGet(`/trip/${trip.id}/lead/participants`)
      .then((res) => { setDrivers(res.data.filter((tp: TripParticipant) => tp.driver)); setLoaded(true); })
      .catch(() => {}); //No pencil without knowing whether a driver is selected
  }, [trip.id, trip.status, reqs]);

  const answer = trip.driversWanted ? "Yes" : "No";
  const editable = loaded && [TripStatus.Staging, TripStatus.Open].includes(trip.status)
    && !drivers.some((d) => d.status === SignupStatus.Selected);
  if (!editable) return <p>{answer}</p>;

  function save(driversWanted: boolean) {
    setSaving(true);
    reqs.backendPost(`/trip/${trip.id}/lead/alter`, { driversWanted })
      .then(() => window.location.reload())
      .catch((err) => { setSaving(false); alert(err.response?.data?.errMessage ?? `You shouldn't be seeing this! Send this message to a site administrator. ERROR: ${err}`); });
  }
  function choose(driversWanted: boolean) {
    setEditing(false);
    if (driversWanted === trip.driversWanted) return;
    if (!driversWanted && drivers.length > 0) setConfirmingOff(true);
    else save(driversWanted);
  }

  return (
    <>
      {editing ? (
        <select autoFocus value={answer} onChange={(e) => choose(e.target.value === "Yes")} onBlur={() => setEditing(false)}
          className="border border-gray-300 rounded px-2 py-1 w-full">
          <option>Yes</option>
          <option>No</option>
        </select>
      ) : (
        <div onClick={() => setEditing(true)} className="cursor-pointer flex items-center gap-2">
          <p>{answer} &nbsp; {EditIcon}</p>
        </div>
      )}
      {confirmingOff && (
        <Popup onClose={() => !saving && setConfirmingOff(false)}>
          <div className="flex flex-col gap-3 max-w-md">
            <h1 className="text-boc_green font-funky text-center">Stop wanting drivers?</h1>
            <p>{drivers.length} {drivers.length === 1 ? "person has" : "people have"} signed up as {drivers.length === 1 ? "a driver" : "drivers"}. Turning off Drivers Wanted will convert all driver signups to regular signups and email those drivers to let them know.</p>
            <BOCButton text={saving ? "Saving…" : "Turn Off Drivers Wanted"} onClick={() => save(false)} disabled={saving} negative/>
          </div>
        </Popup>
      )}
    </>
  );
}

export default function BottomLeaderControls({ trip, reqs }:{ trip: TripWithSignup, reqs: Requesters }) {
  const [popup, setPopup] = useState(false);
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const sentenceDesc = <EditableComponent
      currVal={trip.sentenceDesc ? trip.sentenceDesc : ""}
      withIcon={
        <p>
          { trip.sentenceDesc ? trip.sentenceDesc : "" }
          &nbsp; { EditIcon }
        </p>
      }
      editEl={<input type="text" maxLength={100}/>}
      createBody={(newVal: string) => {return { sentenceDesc: newVal }}}
      trip={trip}
      reqs={reqs}
    />;
  const maxSize = <EditableComponent 
    currVal={ trip.maxSize.toString() }
    withIcon={
      <p>
        { trip.maxSize.toString() }
        &nbsp; { EditIcon }
      </p>
    }
    editEl={<input type="number" min={1} max={1000} step={1}/>}
    createBody={(newVal: string) => {return { maxSize: newVal }}}
    trip={trip}
    reqs={reqs}
  />
  //null waitlistSize means unlimited; clearing the input restores that
  const waitlistSize = <EditableComponent
    currVal={ trip.waitlistSize === null ? "" : trip.waitlistSize.toString() }
    withIcon={
      <p>
        { trip.waitlistSize === null ? "Unlimited" : trip.waitlistSize.toString() }
        &nbsp; { EditIcon }
      </p>
    }
    editEl={<input type="number" min={0} max={1000} step={1} placeholder="Unlimited"/>}
    createBody={(newVal: string) => {return { waitlistSize: newVal === "" ? null : newVal }}}
    trip={trip}
    reqs={reqs}
  />
  return (
    <div className="flex flex-col gap-4 mb-4">
      <div className="w-full border-b-2 border-dashed border-boc_medbrown"></div>
      {/*The description gets the extra room; the three short values share the rest*/}
      <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
        <div className="w-full sm:w-2/5">
          <p className="font-bold">Sentence Description:</p>
          { sentenceDesc }
        </div>
        <div className="w-full sm:w-1/5">
          <p className="font-bold">Trip Size:</p>
          { maxSize }
        </div>
        <div className="w-full sm:w-1/5">
          <p className="font-bold">Waitlist Size:</p>
          { waitlistSize }
        </div>
        <div className="w-full sm:w-1/5">
          <p className="font-bold">Drivers Wanted:</p>
          <DriversWanted trip={trip} reqs={reqs}/>
        </div>
      </div>
      <KeyInfoBar trip={trip} reqs={reqs}/>
      <TripStatusBar trip={trip} reqs={reqs} setPopup={setPopup} showAttendanceForm={showAttendanceForm} setShowAttendanceForm={setShowAttendanceForm}/>
      { showAttendanceForm ? <AttendanceForm trip={trip} reqs={reqs}/> : <></> }
      { popup 
        ? <Popup onClose={()=>{setPopup(false)}}>
            <p className="mt-2">Trip will "run" automatically upon trip date</p>
          </Popup>
        : <></>
      }
      <CancelTripButton trip={trip} reqs={reqs}/>
    </div>
  )
}