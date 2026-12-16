"use client";

import * as React from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import type { Dog } from "@/types/dogs";
import { nextPuppyCardIndex, puppyCardGridClass, puppyPhotoUrl } from "@/lib/visits/picker";

function PuppyPhoto({ src }: { src: string | null }) {
  if (!src) {
    return (
      <span className="grid aspect-[4/3] w-full place-items-center bg-[rgba(255,236,218,0.95)] text-xs font-bold text-amber-950/70">
        No photo
      </span>
    );
  }
  return (
    <span className="relative block aspect-[4/3] w-full overflow-hidden bg-[rgba(255,236,218,0.7)]">
      <Image
        src={src}
        alt=""
        fill
        sizes="(max-width: 640px) 46vw, 220px"
        className="object-cover"
      />
    </span>
  );
}

export function PuppyPicker({
  dogs,
  value,
  onChange,
  labelledBy,
}: {
  dogs: Dog[];
  value: string;
  onChange: (id: string) => void;
  labelledBy: string;
}) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = dogs.findIndex((dog) => dog.id === value);
  const tabIndexFor = selectedIndex >= 0 ? selectedIndex : 0;

  function move(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const result = nextPuppyCardIndex({ key: event.key, count: dogs.length, index });
    if (!result.handled) return;
    event.preventDefault();
    onChange(dogs[result.index].id);
    refs.current[result.index]?.focus();
  }

  if (dogs.length === 0) return null;

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className={puppyCardGridClass(dogs.length)}>
      {dogs.map((dog, index) => {
        const chosen = dog.id === value;
        return (
          <button
            key={dog.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={chosen}
            tabIndex={index === tabIndexFor ? 0 : -1}
            className={[
              "relative flex w-full flex-col overflow-hidden rounded-2xl bg-white/90 text-left outline-none",
              "focus-visible:ring-2 focus-visible:ring-amber-700/80 focus-visible:ring-offset-2",
              chosen
                ? "ring-2 ring-meadow-600"
                : "ring-1 ring-amber-950/12 hover:ring-amber-950/25",
            ].join(" ")}
            onClick={() => onChange(dog.id)}
            onKeyDown={(event) => move(event, index)}
          >
            <PuppyPhoto src={puppyPhotoUrl(dog)} />
            <span className="truncate px-2.5 py-2 text-sm font-extrabold text-ink-primary">{dog.name}</span>
            {chosen ? (
              <span
                aria-hidden
                className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-meadow-600 text-white shadow ring-2 ring-white"
              >
                <Check size={14} strokeWidth={3} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
