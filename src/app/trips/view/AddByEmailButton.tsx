"use client"

import { TripWithSignup } from "@/models/models";
import { Requesters } from "@/scripts/requests";
import { AtSymbolIcon } from "@heroicons/react/24/outline";
import HoverButton from "@/components/HoverButton";
import Popup from "@/components/Popup";
import { AxiosError } from "axios";
import { useEffect, useState } from "react";

//A side action for the participant dropdown: click to reveal an email box with suggestions,
//then Enter to add that person to the trip outright - usually an invited driver. An address
//with no account is caught here, before anything is sent: only signing in makes an account,
//so the leader is told to have the person do that first.
//startOpen shows the email box straight away (opened from the Add Participants menu), and
//onClose hands back to that menu when the box closes. The Driver switch adds them as a driver.
//With the Driver switch on, people already on the trip as regular participants are suggested
//too, since they can be made drivers; only those already driving are left out
export default function AddByEmailButton({ trip, reqs, selectedEmails, selectedDriverEmails = [], startOpen = false, onClose }:{ trip: TripWithSignup, reqs: Requesters, selectedEmails: string[], selectedDriverEmails?: string[], startOpen?: boolean, onClose?: () => void }) {
  const [open, setOpenState] = useState<boolean>(false);
  const setOpen = (value: boolean) => { setOpenState(value); if (!value) onClose?.(); };
  const [asDriver, setAsDriver] = useState<boolean>(false);
  useEffect(() => { if (startOpen) reveal(); }, []); //eslint-disable-line react-hooks/exhaustive-deps
  const [email, setEmail] = useState<string>("");
  const [accounts, setAccounts] = useState<string[] | null>(null); //Every account but this trip's leaders; null until loaded
  const [noAccount, setNoAccount] = useState<string | null>(null); //An entered address with no account

  function reveal() {
    setOpen(true);
    reqs.backendGet(`/trip/${trip.id}/lead/all-possible-participants`)
      .then((res) => setAccounts(res.data.map((e: string) => e.toLowerCase())))
      .catch(() => {}); //Without the list there are no suggestions, and the server does the account check
  }

  function add(address: string) {
    reqs.backendPost(`/trip/${trip.id}/lead/add-by-email`, asDriver ? { email: address, asDriver } : { email: address })
      .then(() => window.location.reload())
      .catch((err: AxiosError<{ errMessage: string }>) =>
        alert(err.response?.data?.errMessage ?? `You shouldn't be seeing this! Send this message to a site administrator. ERROR: ${err}`));
  }

  function submit(address: string) {
    const known = !accounts || accounts.includes(address) || trip.leaders.some((l) => l.email.toLowerCase() === address);
    if (known) add(address); //Leaders aren't in the list, but have accounts - the server explains why they can't be added
    else setNoAccount(address);
  }

  const typed = email.trim().toLowerCase();
  const excluded = asDriver ? selectedDriverEmails : selectedEmails;
  const matches = typed && accounts ? accounts.filter((o) => o.includes(typed) && !excluded.includes(o)).slice(0, 8) : [];
  return (
    <>
      {!open ? (
        <HoverButton
          header="Add by Email"
          icon={<AtSymbolIcon className="w-5 h-5 text-boc_darkgreen"/>}
          onClick={reveal}
        />
      ) : (
        //Closes when focus leaves the whole box, so the Driver switch can be clicked
        <div className="relative px-4 py-3 flex items-center gap-3"
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
          <input
            type="email"
            value={email}
            autoFocus
            placeholder="Participant email"
            className="w-48 max-w-full px-2 py-1 rounded-lg border border-boc_darkgreen text-boc_darkgreen"
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && typed) submit(typed);
              if (e.key === "Escape") setOpen(false);
            }}
          />
          <button
            type="button"
            role="switch"
            aria-checked={asDriver}
            onClick={() => setAsDriver(!asDriver)}
            className="flex items-center gap-2 text-boc_darkgreen font-medium shrink-0"
          >
            <span className={`relative w-9 h-5 rounded-full transition-colors ${asDriver ? "bg-boc_darkgreen" : "bg-gray-300"}`}>
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${asDriver ? "translate-x-4" : ""}`}/>
            </span>
            Driver
          </button>
          {matches.length > 0 && (
            <ul className="absolute z-10 left-4 top-full w-48 max-w-[calc(100%-2rem)] -mt-2 bg-white border border-gray-300 rounded shadow max-h-48 overflow-y-auto">
              {matches.map((option) => (
                //mousedown, not click, with the default prevented - so the input keeps focus and stays open
                <li key={option} className="px-3 py-2 hover:bg-boc_lightbrown cursor-pointer text-sm break-all"
                  onMouseDown={(e) => { e.preventDefault(); setEmail(option); }}>
                  {option}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {noAccount && (
        <Popup onClose={() => setNoAccount(null)}>
          <div className="flex flex-col gap-3 max-w-md">
            <h1 className="text-boc_green font-funky text-center">No account yet</h1>
            <p>No account exists for <b>{noAccount}</b>.</p>
            <p>Ask them to sign in to this site once with their Brown or RISD Google account, which creates their account. Then you can add them here.</p>
          </div>
        </Popup>
      )}
    </>
  )
}
