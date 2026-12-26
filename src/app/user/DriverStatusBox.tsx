"use client"

import { useState } from "react";
import { AxiosError } from "axios";
import BOCButton from "@/components/BOCButton";

const SAFEDRIVE_URL = "https://brown.co1.qualtrics.com/jfe/form/SV_1Fim82UlEY86KZU";
const MIN_SEATS = 2;  //Mirrors POST /user/driver: the driver plus at least one passenger
const MAX_SEATS = 15;

//Opened by "Change Driver Status" on the profile page. Ticking the box and giving a seat count
//registers the user as a driver; submitting with it unticked unregisters them (seats 0).
export default function DriverStatusBox({ currentSeats, submit, onSaved }:{
  currentSeats: number,
  submit: (seats: number) => Promise<unknown>,
  onSaved: (seats: number) => void,
}) {
  const isDriver = currentSeats > 0;
  const [certified, setCertified] = useState<boolean>(isDriver);
  const [seats, setSeats] = useState<string>(isDriver ? String(currentSeats) : "");
  const [saving, setSaving] = useState<boolean>(false);

  const seatCount = Number(seats);
  const validSeats = Number.isInteger(seatCount) && seatCount >= MIN_SEATS && seatCount <= MAX_SEATS;
  const newSeats = certified ? seatCount : 0;
  //Registering needs a sensible seat count; unregistering only makes sense for a driver
  const ready = !saving && (certified ? validSeats && seatCount !== currentSeats : isDriver);

  function save() {
    if (!ready) return;
    setSaving(true);
    submit(newSeats)
      .then(() => onSaved(newSeats))
      .catch((err: AxiosError<{ errMessage: string }>) => {
        setSaving(false);
        alert(err.response?.data?.errMessage ?? `You shouldn't be seeing this! Send this message to a site administrator. ERROR: ${err}`);
      });
  }

  return (
    <div className="flex flex-col gap-3 p-4 sm:p-6 rounded-lg bg-boc_lightbrown text-boc_darkbrown text-left">
      <h2 className="text-2xl font-funky text-boc_darkgreen">Driver Status</h2>
      <p>Since the club doesn't own any vehicles, some trips rely on student drivers with their own cars for transportation. Registering as a driver and driving for trips is an easy way to get on more trips and allows us to be more ambitious with what we offer!</p>
      <p><b>Benefits:</b> Trips that need drivers will say so, and signing up as a driver means leaders may select you in advance of the lottery (if not, you will enter into the lottery like usual). Mileage reimbursements cover gas expenditures (and potentially a little more, depending on gas prices). And many trips are not possible without drivers; drivers can be hard to come by, which has limited our ability to run trips in the past, so signing up as a driver is a big service to the club!</p>
      <p>
        <b>Requirements:</b> You must own or have access to a personal vehicle and be SafeDrive certified to drive for club activities.
        If you aren&apos;t certified yet, we encourage you to <a href={SAFEDRIVE_URL} target="_blank" rel="noopener noreferrer" className="underline font-bold">get certified</a> now!
        SafeDrive certification can take a week or so to process; if you would like to sign up as a driver for a trip now but haven't gotten certified yet, reach out to that trip's leaders to let them know, and if time permits, they may be able to add you before everything finishes processing.
        Lastly, note that signing up as a driver is a greater commitment than signing up as a participant; once you're selected as a driver for a trip, the leaders are counting on you as they offer spots to participants! If your plans change, leaders need to know as soon as possible.
      </p>
      <label className="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" className="mt-1.5" checked={certified} onChange={(e) => setCertified(e.target.checked)}/>
        <span>I own or have access to a personal vehicle, and I am SafeDrive certified.</span>
      </label>
      <label className={`flex flex-col gap-1 ${certified ? "" : "opacity-50"}`}>
        <span className="font-bold">Seats in your vehicle (including the driver&apos;s)</span>
        <input
          type="number"
          min={MIN_SEATS}
          max={MAX_SEATS}
          value={seats}
          disabled={!certified}
          className="w-32 px-3 py-2 rounded-lg border border-boc_medbrown bg-white"
          onChange={(e) => setSeats(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") save(); }}
        />
      </label>
      {!certified && isDriver && <p className="italic">Submitting with the box unticked removes your driver registration.</p>}
      <div className="self-start">
        <BOCButton
          text={saving ? "Saving…" : !isDriver ? "Register as a Driver" : certified ? "Update Driver Status" : "Remove Driver Status"}
          onClick={save}
          disabled={!ready}
        />
      </div>
    </div>
  )
}
