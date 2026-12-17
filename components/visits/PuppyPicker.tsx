"use client";

import * as React from "react";
import Image from "next/image";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { Dog } from "@/types/dogs";
import { carouselArrowState, nextPuppyCardIndex, puppyPhotoUrl, puppyTraitLine } from "@/lib/visits/picker";

const arrowClass = [
  "grid h-9 w-9 place-items-center rounded-full bg-white/90 text-amber-950",
  "ring-1 ring-amber-950/15 shadow-sm",
  "hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700/80",
  "disabled:pointer-events-none disabled:opacity-35",
].join(" ");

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
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [arrows, setArrows] = React.useState({ scrollable: false, canPrev: false, canNext: false });
  const selectedIndex = dogs.findIndex((dog) => dog.id === value);
  const tabIndexFor = selectedIndex >= 0 ? selectedIndex : 0;

  const measure = React.useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setArrows(
      carouselArrowState({
        scrollLeft: el.scrollLeft,
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
      })
    );
  }, []);

  React.useEffect(() => {
    measure();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [dogs, measure]);

  React.useEffect(() => {
    if (selectedIndex < 0) return;
    refs.current[selectedIndex]?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [selectedIndex, dogs]);

  function choose(index: number) {
    const dog = dogs[index];
    if (!dog) return;
    onChange(dog.id);
    refs.current[index]?.focus();
    refs.current[index]?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const result = nextPuppyCardIndex({ key: event.key, count: dogs.length, index });
    if (!result.handled) return;
    event.preventDefault();
    choose(result.index);
  }

  function scrollByCard(direction: 1 | -1) {
    const scroller = scrollerRef.current;
    const card = refs.current.find((node) => node);
    if (!scroller || !card) return;
    scroller.scrollBy({ left: direction * (card.offsetWidth + 12), behavior: "smooth" });
  }

  if (dogs.length === 0) return null;

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span id={labelledBy} className="text-sm font-extrabold text-ink-primary">
          Puppy
        </span>
        {arrows.scrollable ? (
          <div className="flex gap-1.5">
          <button
            type="button"
            className={arrowClass}
            aria-label="Show previous puppies"
            disabled={!arrows.canPrev}
            onClick={() => scrollByCard(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className={arrowClass}
            aria-label="Show next puppies"
            disabled={!arrows.canNext}
            onClick={() => scrollByCard(1)}
          >
            <ChevronRight size={18} />
          </button>
          </div>
        ) : null}
      </div>
      <div
        ref={scrollerRef}
        role="radiogroup"
        aria-labelledby={labelledBy}
        className="flex w-full min-w-0 snap-x snap-mandatory flex-nowrap gap-3 overflow-x-auto px-0.5 py-1"
      >
        {dogs.map((dog, index) => {
          const chosen = dog.id === value;
          const trait = puppyTraitLine(dog);
          const src = puppyPhotoUrl(dog);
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
                "relative w-[160px] shrink-0 snap-start overflow-hidden rounded-2xl bg-white/90 text-left outline-none sm:w-[190px]",
                "focus-visible:ring-2 focus-visible:ring-amber-700/80 focus-visible:ring-offset-2",
                chosen ? "ring-2 ring-meadow-600" : "ring-1 ring-amber-950/12 hover:ring-amber-950/25",
              ].join(" ")}
              onClick={() => choose(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span className="relative block aspect-[4/3] w-full overflow-hidden bg-[linear-gradient(to_bottom,rgba(255,236,218,0.90),rgba(255,255,255,0.60))]">
                {src ? (
                  <Image src={src} alt="" fill sizes="190px" className="object-contain" />
                ) : (
                  <span className="grid h-full w-full place-items-center text-xs font-bold text-amber-950/70">
                    No photo
                  </span>
                )}
              </span>
              <span className="block px-2.5 pb-2.5 pt-2">
                <span className="block truncate text-sm font-extrabold text-ink-primary">{dog.name}</span>
                <span className="block h-4 truncate text-xs font-medium text-ink-secondary">{trait ?? ""}</span>
              </span>
              {chosen ? (
                <span
                  aria-hidden
                  className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-meadow-600 text-white shadow ring-2 ring-white"
                >
                  <Check size={16} strokeWidth={3} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
