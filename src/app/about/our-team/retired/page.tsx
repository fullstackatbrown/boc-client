"use client";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import Link from "next/link";
import Title from "@/components/Title";
import db from "@/scripts/firebase";
import LeaderCard from "../LeaderCard";
import { TeamMember, isRetired } from "../coreLeadership";

type Retiree = TeamMember & { name: string, image?: string };

//Leaders who have moved on, usually by graduating: every team doc that isRetired. Retiring
//someone is a flag on their doc, set in the Firebase console, so their profile page and trip
//history stay exactly where they were.
export default function RetiredLeaders() {
  const [retirees, setRetirees] = useState<Retiree[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDocs(collection(db, "team"))
      .then((snap) => setRetirees(snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Retiree))
        .filter(isRetired)
        .sort((a, b) => a.name.localeCompare(b.name))))
      .catch((error) => console.error("Error fetching Firestore data:", error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-20 text-center font-funky text-xl">Loading...</div>;

  return (
    <div className="min-h-screen w-full px-6 sm:px-10 desktop:px-20 py-10">
      <Title text="Retired Leaders" />
      <p className="text-center text-lg">The leaders who came before - thank you for all the trips!</p>

      <section className="flex flex-col items-center mt-8">
        {retirees.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 desktop:grid-cols-4 gap-x-4 sm:gap-x-8 gap-y-8 sm:gap-y-12 w-full max-w-7xl px-0 sm:px-4">
            {retirees.map((member) => (
              <Link href={`/about/our-team/${member.id}`} key={member.id} className="transition-transform hover:scale-105">
                <LeaderCard name={member.name} image={member.image} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="w-full max-w-3xl text-center border-2 border-dashed border-boc_green rounded-lg p-6 sm:p-8 text-xl sm:text-2xl text-gray-500">No retired leaders yet!</p>
        )}
      </section>

      <div className="w-full px-0 sm:px-10 desktop:px-20 py-10">
        <hr className="bg-boc_medbrown border-0 h-[2px] my-5" />
        <p className="text-center">Looking for our current leaders? Head back to <Link href="/about/our-team" className="underline text-blue-600">Our Team</Link>.</p>
      </div>
    </div>
  );
}
