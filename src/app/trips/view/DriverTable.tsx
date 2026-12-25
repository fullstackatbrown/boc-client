"use client"

import { useState } from "react";
import { AxiosError } from "axios";
import BOCButton from "@/components/BOCButton";
import Popup from "@/components/Popup";
import { SignupStatus, TripParticipant, TripWithSignup } from "@/models/models";
import { Requesters } from "@/scripts/requests";
import { Td, Th } from "./ParticipantList";

const alertError = (err: AxiosError<{ errMessage: string }>) =>
  alert(err.response?.data?.errMessage ?? `You shouldn't be seeing this! Send this message to a site administrator. ERROR: ${err}`);

//Leaders' table of driver signups while a trip is Open: tick drivers and "Select Drivers" to
//lock them in ahead of the lottery (they're emailed). Selected drivers show whether they've
//confirmed; a driver who drops out cancels their own signup.
export default function DriverTable({ trip, drivers, reqs }:{ trip: TripWithSignup, drivers: TripParticipant[], reqs: Requesters }) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const toggle = (email: string) => setTicked((t) => t.includes(email) ? t.filter((e) => e !== email) : [...t, email]);
  const names = drivers.filter((d) => ticked.includes(d.email)).map((d) => `${d.firstName} ${d.lastName}`);

  function select() {
    setSubmitting(true);
    reqs.backendPost(`/trip/${trip.id}/lead/select-drivers`, { emails: ticked })
      .then(() => window.location.reload())
      .catch((err) => { setSubmitting(false); alertError(err); });
  }

  if (drivers.length === 0) return <p className="px-2 italic text-boc_darkbrown">No drivers have signed up yet.</p>;
  return (
    <div className="flex flex-col gap-2">
      <table className="block sm:table table-fixed w-full border-separate border-spacing-2">
        <tbody className="block sm:table-row-group">
          <tr className="hidden sm:table-row px-4 py-2 text-center font-bold">
            <Th>NAME</Th><Th>EMAIL</Th><Th>SEATS</Th><Th>SELECT</Th>
          </tr>
          {drivers.map((driver) => (
            <DriverRow key={driver.email} driver={driver}
              ticked={ticked.includes(driver.email)} onToggle={() => toggle(driver.email)} />
          ))}
        </tbody>
      </table>
      {ticked.length > 0 && (
        <div className="self-end px-2">
          <BOCButton text={`Select Drivers (${ticked.length})`} onClick={() => setConfirming(true)}/>
        </div>
      )}
      {confirming && (
        <Popup onClose={() => !submitting && setConfirming(false)}>
          <div className="flex flex-col gap-3 max-w-md">
            <h1 className="text-boc_green font-funky text-center">Select Drivers?</h1>
            <p>{names.join(", ")} will be selected as {names.length === 1 ? "a driver" : "drivers"} for this trip ahead of the lottery and will receive an email saying they were selected.</p>
            <BOCButton text={submitting ? "Selecting…" : "Select Drivers"} onClick={select} disabled={submitting}/>
          </div>
        </Popup>
      )}
    </div>
  );
}

function DriverRow({ driver, ticked, onToggle }:{ driver: TripParticipant, ticked: boolean, onToggle: () => void }) {
  const selected = driver.status === SignupStatus.Selected;
  return (
    <tr className="flex flex-wrap gap-2 mb-4 sm:table-row sm:mb-0 px-4 py-2 text-center">
      <Td className="w-full sm:w-auto">{driver.firstName} {driver.lastName}</Td>
      <Td className="w-full sm:w-auto">{driver.email}</Td>
      <Td className="w-full sm:w-auto"><span className="sm:hidden">Seats: </span>{driver.driverSeats}</Td>
      <Td className="w-full sm:w-auto">
        {selected
          ? <>Confirmed: {driver.confirmed ? "Yup!" : "Nope"}</>
          : <label className="flex items-center justify-center gap-2 cursor-pointer">
              <input type="checkbox" checked={ticked} onChange={onToggle} />
              <span className="sm:hidden">Select</span>
            </label>}
      </Td>
    </tr>
  );
}
