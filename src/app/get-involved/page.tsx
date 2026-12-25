"use client";
import { Suspense, useEffect, useState } from "react";
import { useRequesters, AuthStat } from "@/scripts/requests";
import { signIn } from "next-auth/react";
import Login from "@/components/Login";
import BOCButton from "@/components/BOCButton";
import { usePathname, useSearchParams } from "next/navigation";

//The club's listserv. Brown members can join it straight from this page; anyone else gets an
//"ask to join" button there instead. Also in boc-server's notifications.mjs (the weekly report).
const LISTSERV_GROUP_URL = "https://groups.google.com/a/group.brown.edu/g/boc/";

export default function MailingList() { //Any component that uses useSearchParams MUST be wrapped in a Suspense component as of the latest Next version
  return (
    <Suspense fallback={<div className="px-6 sm:px-10 desktop:px-20 text-center">Loading...</div>}>
      <MailingListContent/>
    </Suspense>
  )
}

function MailingListContent() {
  const [joined, setJoined] = useState<boolean|null>(null);
  const { backendPost, backendGet, sessionStatus } = useRequesters();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const handleSubmit = async () => {
    if (await sessionStatus() == AuthStat.Unauth) {
      await signIn("google", { callbackUrl: `${window.location.origin}${pathname}?post_login_action=subscribe` })
    } else {
      if (!joined) {
        //Opened before the request, while the click still counts as one - otherwise the
        //browser blocks it as a popup. Joining itself happens on the group's page.
        window.open(LISTSERV_GROUP_URL, "_blank", "noopener");
        backendPost("/user/listserv-add", {})
        .then((_): void => { window.location.href = window.location.href.split("?")[0]; })
        .catch((err): void => { 
          switch (err.status) {
            case (401): //Do nothing, user just isn't logged in, which is fine
              break;
            default:
              alert(`ERROR. You shouldn't be seeing this! Contact the website's admin and send them a picture of this message! ${err}`)
              console.log(err);
              break;
          }
        })
      }
    }
  };

  function checkListservStatus() {
    sessionStatus()
      .then((res) => {
        if (res == AuthStat.Unauth) setJoined(false) //User isn't logged in, so we don't know if they are signed up or not
        else {
          backendGet("/user/")
            .then((res): void => { setJoined(res.data.joinedListserv); })
            .catch((err): void => { console.log(err); })
        }
      })
      .catch((err) => { console.log(err); })
  }

  function checkSubscribeParam() {
    const action = searchParams.get("post_login_action");
    if (joined != null && action === 'subscribe') { handleSubmit() }
  }

  useEffect(checkSubscribeParam, [searchParams, joined]);
  useEffect(checkListservStatus, [sessionStatus, backendGet]);
  if (joined === null) return <div className="text-center">Loading...</div>

  return (
    <div className="h-full w-full">
      {/* Dynamic spacer based on header height */}
      <div style={{ minHeight: `5px` }}></div>

      {/* Centered content with margin */}
      <div className="flex flex-col items-center mt-12 px-6 desktop:px-4">
        {/* leading restated at sm: the responsive text-* step carries its own line-height */}
        <p
          id="paragraph"
          className="text-lg sm:text-xl font-light leading-7 sm:leading-8 mb-12 text-center max-w-2xl"
        >
          You will receive one weekly newsletter email informing you of the
          trips going out soon. We don't spam—we promise! :-)
        </p>

        {/* Centered email form */}
        { joined 
          ? <div className="flex flex-col items-center gap-3">
              <div className="border-2 border-boc_medbrown p-4 rounded-2xl text-xl">
                Thanks for Signing Up!
              </div>
              <p className="text-center text-gray-600">
                In case you didn&apos;t finish signing up, you can join from the club&apos;s{" "}
                <a href={LISTSERV_GROUP_URL} target="_blank" rel="noopener noreferrer" className="underline">Google Group page</a>.
              </p>
            </div>
          : <BOCButton text="Join Listserv" onClick={handleSubmit}/>
        }
        {/* <form
          onSubmit={handleSubmit}
          className="flex flex-col items-center w-full max-w-2xl"
        >
          <input
            type="email"
            placeholder="Enter your .edu email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-gray-300 p-4 rounded-lg w-full mb-4 max-w-md"
            required
            pattern="^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu$"
            title="Please enter a .edu email address"
          />
        </form> */}
      </div>
    </div>
  );
}
