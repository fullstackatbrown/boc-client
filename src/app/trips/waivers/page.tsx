"use client";

import { ReactNode, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import Title from "@/components/Title";
import BOCButton from "@/components/BOCButton";
import HoverButton from "@/components/HoverButton";
import { AuthStat, useRequesters } from "@/scripts/requests";
import { TripWaivers, Waiver } from "@/models/models";

//The page trip leaders send the club administrator: who on the trip has signed the waiver.
//Reached by a link carrying the trip's key (see the waiver link on the trip page), and only
//shown to signed-in Brown/RISD accounts.

type Row = TripWaivers["participants"][number];
type PageState = "loading" | "signedOut" | "invalid" | "error" | "ready";

const byName = (a: Row, b: Row) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);
const signedAt = (waiver: Waiver) => new Date(waiver.signedAt).toLocaleString(undefined, {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
});

function downloadCsv(data: TripWaivers) {
  const headers = ["First Name", "Last Name", "Email", "Signed", "Signature", "Signed At"];
  const rows = [...data.participants].sort(byName).map((p) => [
    p.firstName, p.lastName, p.email, p.waiver ? "Yes" : "No", p.waiver?.signature ?? "", p.waiver ? signedAt(p.waiver) : "",
  ]);
  const csv = [headers, ...rows].map((r) => r.map((f) => `"${String(f).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `waivers_${data.tripName.trim().replace(/\W+/g, "_")}_${data.plannedDate}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

//Same table look as the profile page; below sm each row becomes a card labelling its own cells
function Th({ children }: { children: ReactNode }) {
  return <th className="border-boc_green rounded-t-lg p-[5px] bg-green-100 text-center text-boc_darkbrown border-2">{children}</th>
}
function Td({ label, children }: { label: string, children: ReactNode }) {
  return (
    <td className="block sm:table-cell border-boc_green rounded-lg p-[5px] text-left text-boc_darkbrown border-2 break-words">
      <span className="font-bold sm:hidden">{label}: </span>{children}
    </td>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="w-full text-center border-2 border-dashed border-boc_green rounded-lg p-6 sm:p-8 text-xl sm:text-2xl text-gray-500">{children}</p>
}

export default function WaiversPage() { //useSearchParams must sit inside a Suspense boundary
  return (
    <Suspense fallback={<div className="px-6 sm:px-10 desktop:px-20">Loading...</div>}>
      <WaiversContent/>
    </Suspense>
  )
}

function WaiversContent() {
  const params = useSearchParams();
  const tripId = params.get("id");
  const key = params.get("key");
  const reqs = useRequesters();
  const [state, setState] = useState<PageState>("loading");
  const [data, setData] = useState<TripWaivers | null>(null);

  useEffect(() => {
    if (!tripId || !key) { setState("invalid"); return; }
    reqs.sessionStatus().then((stat) => {
      if (stat !== AuthStat.Auth) { setState("signedOut"); return; }
      reqs.backendGet(`/trip/${tripId}/waivers?key=${encodeURIComponent(key)}`)
        .then((res) => { setData(res.data); setState("ready"); })
        .catch((err) => setState(err.status === 401 ? "signedOut" : err.status === 404 ? "invalid" : "error"));
    });
  }, [reqs, tripId, key]);

  let content: ReactNode;
  if (state === "loading") content = <p>Loading...</p>;
  else if (state === "signedOut") content = (
    <div className="flex flex-col gap-3 p-4 rounded-lg bg-boc_lightbrown text-boc_darkbrown desktop:max-w-2xl">
      <p><b>Sign in to see this trip&apos;s waivers.</b> This page lists the waivers participants have signed for a Brown Outing Club trip, and is only shown to signed-in Brown or RISD accounts. You&apos;ll come straight back here after signing in.</p>
      <BOCButton text="Sign in with Google" onClick={() => signIn("google", { callbackUrl: window.location.href })}/>
    </div>
  );
  else if (state === "invalid") content = <Empty>This waiver link isn&apos;t valid. Check that you have the whole link, or ask the trip&apos;s leaders to send it again.</Empty>;
  else if (state === "error" || !data) content = <Empty>Something went wrong loading the waivers. Try refreshing the page.</Empty>;
  else {
    //Signed first, then those still to sign - each alphabetical
    const rows = [...data.participants].sort((a, b) => Number(!a.waiver) - Number(!b.waiver) || byName(a, b));
    const missing = rows.filter((p) => !p.waiver).length;
    content = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl sm:text-3xl font-funky text-boc_darkgreen">{data.tripName}</h2>
          <HoverButton header="Download as CSV" icon={<ArrowDownTrayIcon className="w-5 h-5 text-boc_darkgreen"/>} onClick={() => downloadCsv(data)}/>
        </div>
        {rows.length === 0 ? <Empty>No one is on this trip yet.</Empty> : <>
          <table className="block sm:table table-fixed w-full border-separate border-spacing-2">
            <tbody className="block sm:table-row-group">
              <tr className="hidden sm:table-row"><Th>Name</Th><Th>Email</Th><Th>Signature</Th><Th>Signed</Th></tr>
              {rows.map((p) => (
                <tr key={p.email} className="flex flex-col gap-1 mb-4 sm:table-row sm:mb-0">
                  <Td label="Name">{p.firstName} {p.lastName}</Td>
                  <Td label="Email">{p.email}</Td>
                  <Td label="Signature">{p.waiver ? p.waiver.signature : <span className="text-red-500 italic">Not signed</span>}</Td>
                  <Td label="Signed">{p.waiver ? signedAt(p.waiver) : "-"}</Td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 rounded-lg bg-gray-200">
            <span className="font-bold">Signed:</span>&nbsp;{rows.length - missing} / {rows.length}&nbsp;
            {missing === 0
              ? <>✅</>
              : <>❌<span className="text-red-500 italic"> {missing} waiver{missing === 1 ? "" : "s"} missing</span></>}
          </div>
        </>}
      </div>
    );
  }

  return (
    <div className="w-full pb-10 px-6 sm:px-10 desktop:px-20">
      <Title text="Trip Waivers"/>
      {content}
    </div>
  )
}
