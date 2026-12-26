"use client"

import { ReactNode, useEffect, useRef, useState } from "react";
import { AtSymbolIcon, ClipboardDocumentCheckIcon, ClipboardDocumentIcon, EllipsisHorizontalIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import HoverButton from "@/components/HoverButton";
import { SignupStatus, TripParticipant, TripWithSignup } from "@/models/models";
import { Requesters } from "@/scripts/requests";
import WaitlistAddButton from "./WaitlistAddButton";
import AddByEmailButton from "./AddByEmailButton";

const iconClass = "w-5 h-5 text-boc_darkgreen";

//A side-action button whose options open in a box laid over the page beneath it, closing on
//any click outside. `icon` lets the caller change the button's icon with the box's state.
function MenuButton({ header, icon, open, setOpen, children }:{ header: string, icon: ReactNode, open: boolean, setOpen: (open: boolean) => void, children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open, setOpen]);
  return (
    <div ref={ref} className="relative">
      <HoverButton header={header} icon={icon} onClick={() => setOpen(!open)}/>
      {open && (
        <div className="absolute z-50 left-0 top-full mt-1 bg-background border border-boc_darkgreen shadow-lg rounded-2xl p-2 flex flex-col min-w-max">
          {children}
        </div>
      )}
    </div>
  );
}

//Pre-Trip's ways to add people. Picking one replaces this button with that tool, which hands
//back here when it closes.
export function AddParticipantsMenu({ trip, reqs, waitlistCount, selected, onEmptyWaitlist }:{ trip: TripWithSignup, reqs: Requesters, waitlistCount: number, selected: TripParticipant[], onEmptyWaitlist: () => void }) {
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<"waitlist" | "email" | null>(null);
  if (tool === "waitlist") return <WaitlistAddButton trip={trip} reqs={reqs} waitlistCount={waitlistCount} onEmpty={onEmptyWaitlist} startOpen onClose={() => setTool(null)}/>;
  if (tool === "email") return <AddByEmailButton trip={trip} reqs={reqs} startOpen onClose={() => setTool(null)}
    selectedEmails={selected.map((tp) => tp.email)} selectedDriverEmails={selected.filter((tp) => tp.driver).map((tp) => tp.email)}/>;
  return (
    <MenuButton header="Add Participants" icon={<EllipsisHorizontalIcon className={iconClass}/>} open={open} setOpen={setOpen}>
      <HoverButton header="From Waitlist" icon={<UserPlusIcon className={iconClass}/>} onClick={() => {
        setOpen(false);
        if (waitlistCount === 0) onEmptyWaitlist(); //Nobody to add - keep the old explanation
        else setTool("waitlist");
      }}/>
      <HoverButton header="By Email" icon={<AtSymbolIcon className={iconClass}/>} onClick={() => { setOpen(false); setTool("email"); }}/>
    </MenuButton>
  );
}

export function copyStringsToClipboard(strings: string[]) {
  const text = strings.join('\n');
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text)
      .catch((err) => console.log(`Failure to copy to clipboard: ${err}`))
  } else {
    alert("Browser unequipped with modern clipboard copying functionality. Please switch to a more modern browser.");
    // Fallback for older browsers
    // const textArea = document.createElement('textarea');
    // textArea.value = text;
    // document.body.appendChild(textArea);
    // textArea.focus();
    // textArea.select();
    // try {
    //   document.execCommand('copy');
    //   console.log('Copied to clipboard');
    // } catch (err) {
    //   console.error('Fallback: Copy failed', err);
    // }
    // document.body.removeChild(textArea);
  }
}

//Pre-Trip's email lists. The button's icon is the ellipsis until opened, the clipboard while
//open, and the checked clipboard once something has been copied.
export function CopyEmailsMenu({ signups }:{ signups: TripParticipant[] }) {
  const [open, setOpenState] = useState(false);
  const [copied, setCopied] = useState(false);
  const setOpen = (value: boolean) => { setOpenState(value); if (value) setCopied(false); };
  const emails = (keep: (tp: TripParticipant) => boolean) => signups.filter(keep).map((tp) => tp.email);
  const options: [string, string[]][] = [
    ["Selected", emails((tp) => tp.status === SignupStatus.Selected)], //Drivers included
    ["Just Drivers", emails((tp) => tp.status === SignupStatus.Selected && tp.driver)],
    ["Waitlisted", emails((tp) => tp.status === SignupStatus.Waitlisted)],
    ["Not Selected", emails((tp) => tp.status === SignupStatus.NotSelected)],
  ];
  const icon = copied ? <ClipboardDocumentCheckIcon className={iconClass}/>
    : open ? <ClipboardDocumentIcon className={iconClass}/>
    : <EllipsisHorizontalIcon className={iconClass}/>;
  return (
    <MenuButton header="Copy Emails" icon={icon} open={open} setOpen={setOpen}>
      {options.map(([label, list]) => (
        <button key={label} className="text-left px-4 py-2 rounded-2xl hover:bg-boc_lightbrown text-boc_darkgreen font-medium"
          onClick={() => { copyStringsToClipboard(list); setCopied(true); setOpenState(false); }}>
          {label} <span className="text-sm text-gray-500">({list.length})</span>
        </button>
      ))}
    </MenuButton>
  );
}
