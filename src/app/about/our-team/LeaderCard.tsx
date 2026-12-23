import photoPlaceholder from "@/assets/images/profile/bear.png";

//One leader's photo and name (and position, for core leadership). Shared by Our Team and
//Retired Leaders; the caller wraps it in the link to the leader's profile.
export default function LeaderCard({ name, image, position }: { name: string, image?: string, position?: string }) {
  // mx-auto is phone-only: the one-per-row link is full width, so a card narrower
  // than it (max-w-sm, binding above ~432px) would sit flush left. Reset at sm so
  // the tablet and desktop rows keep their existing alignment.
  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto sm:mx-0 cursor-pointer group outline-none">
      <div className="w-full aspect-square overflow-hidden rounded-2xl shadow-lg mb-4 transition-transform duration-200 group-hover:scale-[1.02]">
        <img className="w-full h-full object-cover" src={image || photoPlaceholder.src} alt={name} />
      </div>
      {/* desktop:leading-tight is required: a responsive text-* utility also sets
          line-height, and its media query would otherwise beat the base leading-tight. */}
      <h2 className="font-funky text-gray-800 text-base sm:text-xl desktop:text-2xl font-semibold text-center leading-tight desktop:leading-tight">
        {name}
      </h2>
      {position && (
        <p className="text-gray-600 text-sm sm:text-base desktop:text-lg text-center mt-1">{position}</p>
      )}
    </div>
  );
}
