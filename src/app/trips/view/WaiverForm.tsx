"use client"

import { ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AxiosError } from "axios";
import BOCButton from "@/components/BOCButton";
import { TripWithSignup } from "@/models/models";
import { Requesters } from "@/scripts/requests";
import { WAIVER_PARAGRAPHS, WAIVER_TITLE } from "./waiverText";

//Where the waiver opens: a slot TripInfoBar places beneath its image and info columns
export const WAIVER_SLOT_ID = "waiver-form-slot";

//The Selected and Waitlisted panels: confirming IS signing the trip waiver. Confirm opens
//the waiver across the full width below the trip info (portalled into WAIVER_SLOT_ID, so
//its state still lives here); "Confirm and Submit" sends the typed name as the signature.
export default function WaiverForm({ trip, reqs, message, onCancel }:{ trip: TripWithSignup, reqs: Requesters, message: ReactNode, onCancel: () => void }) {
  const [open, setOpen] = useState<boolean>(false);
  const [signature, setSignature] = useState<string>("");
  const [agreed, setAgreed] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById(WAIVER_SLOT_ID)), []);
  const ready = signature.trim().length > 0 && agreed && !submitting;

  function submit() {
    if (!ready) return;
    setSubmitting(true);
    reqs.backendPost(`/trip/${trip.id}/participate/confirm`, { signature: signature.trim() })
      .then(() => window.location.reload())
      .catch((err: AxiosError<{ errMessage: string }>) => {
        setSubmitting(false);
        alert(err.response?.data?.errMessage ?? `You shouldn't be seeing this! Send this message to a site administrator. ERROR: ${err}`);
      });
  }

  const today = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  //Grid rows animate to the content's natural height, which max-height can't do without a
  //guess; inert keeps the closed form out of the tab order
  const waiver = (
    <div className={`grid transition-[grid-template-rows,opacity] duration-500 ease-in-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="overflow-hidden" inert={!open}>
        <div className="flex flex-col gap-3 mt-4 p-4 rounded-lg bg-boc_lightbrown text-boc_darkbrown">
          <p>Confirming means signing the club&apos;s waiver for this trip. Please read it, then sign by typing your full name.</p>
          <div className="max-h-72 overflow-y-auto p-3 rounded-lg bg-white/70 border border-boc_medbrown/40 text-sm flex flex-col gap-2">
            <h3 className="font-bold text-center">{WAIVER_TITLE}</h3>
            {WAIVER_PARAGRAPHS.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-bold">Full name (your signature)</span>
            <input
              type="text"
              value={signature}
              maxLength={100}
              autoComplete="name"
              className="w-full desktop:w-96 px-3 py-2 rounded-lg border border-boc_medbrown bg-white"
              onChange={(e) => setSignature(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
            />
          </label>
          <p><span className="font-bold">Date:</span> {today}</p>
          <label className="flex items-start gap-2 cursor-pointer">
            <input type="checkbox" className="mt-1" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}/>
            <span>I have read and agree to the {WAIVER_TITLE}.</span>
          </label>
          <BOCButton text={submitting ? "Submitting…" : "Confirm and Submit"} onClick={submit} disabled={!ready}/>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex flex-col desktop:flex-row gap-2">
        {/*Stacked, the message reads first and the buttons go full-width beneath it*/}
        <div className="flex flex-col gap-1 w-full order-last desktop:order-none desktop:w-1/4 desktop:shrink-0">
          <BOCButton text="Confirm" onClick={() => setOpen(!open)}/>
          <BOCButton text="Cancel" onClick={onCancel} negative/>
        </div>
        {message}
      </div>
      {slot && createPortal(waiver, slot)}
    </>
  )
}
