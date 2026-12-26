"use client"

import { SignupStatus, TripParticipant, TripWithSignup } from '@/models/models';
import { Requesters } from '@/scripts/requests';
import Popup from '@/components/Popup';
import BOCButton from '@/components/BOCButton';
import { AxiosError } from 'axios';
import React, { useEffect, useState } from 'react';

interface AttendanceFormProps {
  trip: TripWithSignup;
  reqs: Requesters
}

interface BackendError {
  errMessage: string;
}

function handleNetError(err: AxiosError<BackendError>) {
  switch (err.status) {
    case (403):
    case (422):
      alert(`The backend didn't like what you just tried to do. Here's what it had to say about it: ${err.response?.data?.errMessage }`);
      break;
    default:
      alert(`ERROR. You shouldn't be seeing this! Contact the website's admin and send them a picture of this message! ${err}`)
      console.log(err);
      break;
  }
}

// ✅ Enum for attendance status
export enum AttendanceStatus {
  Attended = "Attended",
  ExcusedAbsence = "Excused Absence",
  NoShow = "No Show",
}

const AttendanceForm: React.FC<AttendanceFormProps> = ({ trip, reqs }) => {
  const [participants, setParticipants] = useState<TripParticipant[]>([]);
  const [emailOptions, setEmailOptions] = useState<string[]>([]);
  const [participantStatuses, setParticipantStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [emailInputs, setEmailInputs] = useState<string[]>(['']);
  const [showDropdown, setShowDropdown] = useState<boolean[]>([false]);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { backendGet, backendPost } = reqs;

  // ✅ Compute filtered options on the fly
  const getFilteredOptions = (index: number) => {
    const value = emailInputs[index] || "";
    const participantEmails = participants.map(p => p.email);
    const usedEmails = new Set([...participantEmails, ...emailInputs.filter((_, i) => i !== index)]);

    return emailOptions.filter(option =>
      option.toLowerCase().includes(value.toLowerCase()) &&
      !usedEmails.has(option)
    );
  };

  const handleStatusChange = (email: string, status: AttendanceStatus) => {
    setParticipantStatuses(prev => ({
      ...prev,
      [email]: status,
    }));
  };

  const handleEmailInputChange = (index: number, value: string) => {
    const newInputs = [...emailInputs];
    const participantEmails = participants.map(p => p.email);
    const otherInputs = newInputs.filter((_, i) => i !== index);

    if (participantEmails.includes(value.trim()) || otherInputs.includes(value.trim())) {
      newInputs[index] = "";
    } else {
      newInputs[index] = value.trim();
    }

    setEmailInputs(newInputs);
  };

  const handleAddEmailInput = () => {
    setEmailInputs([...emailInputs, '']);
    setShowDropdown([...showDropdown, false]);
  };

  const handleRemoveEmailInput = () => {
    if (emailInputs.length > 1) {
      setEmailInputs(emailInputs.slice(0, -1));
      setShowDropdown(showDropdown.slice(0, -1));
    }
  };

  const handleSelectEmail = (index: number, email: string) => {
    const newInputs = [...emailInputs];
    newInputs[index] = email;
    setEmailInputs(newInputs);

    const newShowDropdown = [...showDropdown];
    newShowDropdown[index] = false;
    setShowDropdown(newShowDropdown);
  };

  //Submitting only asks for confirmation - attendance can't be undone and emails participants
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirming(true);
  };

  const additionalEmails = emailInputs.filter(e => e);
  const countOf = (status: AttendanceStatus) => Object.values(participantStatuses).filter(s => s === status).length;

  const submitAttendance = () => {
    setSubmitting(true); //Disables the button until the page reloads, so a double click can't submit twice

    const attendanceJson = {
      selectedParticipants: participantStatuses,
      additionalParticipants: additionalEmails,
    };

    backendPost(`/trip/${trip.id}/lead/attendance`, attendanceJson)
      .then(() => window.location.reload())
      .catch((err) => { setSubmitting(false); handleNetError(err); });
  };

  useEffect(() => {
    backendGet(`/trip/${trip.id}/lead/participants`)
      .then((res) => {
        const selectedParticipants = res.data.filter((p: TripParticipant) => p.status == SignupStatus.Selected);
        setParticipants(selectedParticipants);
        // initialize all participants with "No Show"
        const initialStatuses: Record<string, AttendanceStatus> = {};
        selectedParticipants.forEach((p: TripParticipant) => {
          initialStatuses[p.email] = AttendanceStatus.NoShow;
        });
        setParticipantStatuses(initialStatuses);
      })
      .catch((err) => handleNetError(err));

    backendGet(`/trip/${trip.id}/lead/all-possible-participants`)
      .then((res) => setEmailOptions(res.data))
      .catch((err) => handleNetError(err));
  }, [trip.id, backendGet]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Signed Up Participants */}
      <div>
        <h3 className="text-lg font-semibold mb-2">Signed Up Participants</h3>
        {/* Below sm the select drops onto its own full-width line under the name */}
        <ul className="space-y-2">
          {participants.map(p => (
            <li key={p.email} className="flex flex-col items-stretch gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2 border-b pb-1">
              <span className="text-sm break-words sm:break-normal">
                {p.firstName} {p.lastName} <span className="text-gray-500">({p.email})</span>:
              </span>
              <select
                value={participantStatuses[p.email] || AttendanceStatus.NoShow}
                onChange={(e) => handleStatusChange(p.email, e.target.value as AttendanceStatus)}
                className="w-full sm:w-auto border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.values(AttendanceStatus).map(status => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </div>

      {/* Additional Participants */}
      <div>
        <h3 className="text-lg font-semibold mb-2">Additional Participants</h3>
        {emailInputs.map((value, index) => {
          const options = getFilteredOptions(index);
          return (
            <div key={index} className="relative mb-4">
              <input
                type="text"
                value={value}
                onChange={e => handleEmailInputChange(index, e.target.value)}
                onFocus={() => {
                  const newShow = [...showDropdown];
                  newShow[index] = true;
                  setShowDropdown(newShow);
                }}
                onBlur={() => {
                  setTimeout(() => {
                    const newShow = [...showDropdown];
                    newShow[index] = false;
                    setShowDropdown(newShow);
                  }, 150);
                }}
                placeholder="Enter Participant Email"
                className="w-full border rounded px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {showDropdown[index] && options.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded shadow mt-1 max-h-36 overflow-y-auto">
                  {options.map(option => (
                    <li
                      key={option}
                      className="px-3 py-2 hover:bg-blue-100 cursor-pointer text-sm"
                      onClick={() => handleSelectEmail(index, option)}
                    >
                      {option}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleAddEmailInput}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
          >
            Add Email
          </button>
          <button
            type="button"
            onClick={handleRemoveEmailInput}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
          >
            Remove Email
          </button>
        </div>
      </div>

      {/* Submit */}
      <div>
        <button
          type="submit"
          className="px-6 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 transition"
        >
          Submit
        </button>
      </div>

      {confirming && (
        <Popup onClose={() => !submitting && setConfirming(false)}>
          <div className="flex flex-col gap-3 max-w-md">
            <h1 className="text-boc_green font-funky text-center">Submit attendance?</h1>
            <ul className="list-disc pl-5">
              <li><b>{countOf(AttendanceStatus.Attended)}</b> attended</li>
              <li><b>{countOf(AttendanceStatus.NoShow)}</b> no show</li>
              <li><b>{countOf(AttendanceStatus.ExcusedAbsence)}</b> excused absence</li>
              <li><b>{additionalEmails.length}</b> additional participant{additionalEmails.length === 1 ? "" : "s"}</li>
            </ul>
            <p>This can&apos;t be undone: participants are emailed, and no shows lose lottery priority.</p>
            <BOCButton text={submitting ? "Submitting…" : "Submit attendance"} onClick={submitAttendance} disabled={submitting}/>
          </div>
        </Popup>
      )}
    </form>
  );
};

export default AttendanceForm;
