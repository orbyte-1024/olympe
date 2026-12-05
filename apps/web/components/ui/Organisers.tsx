import Image from "next/image";
import { landing } from "@/content/landing.fr";

// In Charge Madagascar n'apparaît que dans cette mention « Organisé par », jamais dans les cadres 3D.
const ORGANISERS = [
  { name: "Red Shalk Inclusion", src: "/logos/red-shalk.svg" },
  { name: "In Charge Madagascar", src: "/logos/in-charge-madagascar.svg" },
  { name: "JCI Antananarivo", src: "/logos/jci-antananarivo.svg" },
];

export function Organisers() {
  return (
    <footer className="pointer-events-auto relative border-t border-line bg-paper/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-[110rem] flex-col gap-6 px-[var(--gutter)] pb-[calc(var(--dock-h)+2rem)] pt-9 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">{landing.organisers.label}</p>
          <p className="note-text mt-2 max-w-[38ch]">{landing.organisers.event}</p>
        </div>

        <ul className="flex flex-wrap items-center gap-x-8 gap-y-4">
          {ORGANISERS.map((organiser) => (
            <li key={organiser.name}>
              <Image
                src={organiser.src}
                alt={`Logo ${organiser.name}`}
                width={120}
                height={40}
                unoptimized
                className="h-7 w-auto opacity-80"
              />
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
