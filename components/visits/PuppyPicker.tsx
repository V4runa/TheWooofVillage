"use client";

import * as React from "react";
import Image from "next/image";
import type { Dog } from "@/types/dogs";
import { pickerOnKey, puppyPhotoUrl } from "@/lib/visits/picker";

function PuppyThumb({ src, missing = false }: { src: string | null; missing?: boolean }) {
  if (!src) {
    return (
      <span
        aria-hidden
        className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[rgba(255,236,218,0.95)] text-[10px] font-bold leading-tight text-amber-950/70 ring-1 ring-amber-950/10"
      >
        {missing ? "No photo" : ""}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={96}
      height={96}
      sizes="48px"
      className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-amber-950/10"
    />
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
  const listId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const selectedIndex = dogs.findIndex((dog) => dog.id === value);
  const selected = selectedIndex >= 0 ? dogs[selectedIndex] : null;

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    document.getElementById(`${listId}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, listId]);

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const result = pickerOnKey({
      state: { open, activeIndex },
      key: event.key,
      count: dogs.length,
      selectedIndex,
    });
    if (!result.handled) return;
    event.preventDefault();
    setOpen(result.state.open);
    setActiveIndex(result.state.activeIndex);
    if (result.selectIndex != null) onChange(dogs[result.selectIndex].id);
  }

  const activeId = open ? `${listId}-option-${activeIndex}` : undefined;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="flex w-full items-center gap-3 rounded-xl bg-white/90 px-3 py-2 text-left text-sm ring-1 ring-black/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-300/55 focus-visible:ring-offset-2"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelledBy}
        aria-activedescendant={activeId}
        onKeyDown={onKeyDown}
        onClick={() => {
          setOpen((current) => {
            const next = !current;
            if (next) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
            return next;
          });
        }}
      >
        <PuppyThumb src={selected ? puppyPhotoUrl(selected) : null} missing={Boolean(selected)} />
        <span className={selected ? "font-extrabold text-ink-primary" : "font-semibold text-ink-secondary"}>
          {selected ? selected.name : "Choose a puppy"}
        </span>
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={labelledBy}
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-2xl border border-amber-950/12 bg-[rgba(255,252,248,0.98)] p-1 shadow-[0_18px_44px_-24px_rgba(17,24,39,0.45)]"
        >
          {dogs.map((dog, index) => {
            const chosen = dog.id === value;
            const active = index === activeIndex;
            return (
              <li key={dog.id} role="presentation">
                <button
                  id={`${listId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={chosen}
                  className={[
                    "flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm",
                    active ? "bg-[rgba(255,236,218,0.85)]" : "bg-transparent",
                    chosen ? "ring-1 ring-amber-950/15" : "",
                  ].join(" ")}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    onChange(dog.id);
                    setActiveIndex(index);
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                >
                  <PuppyThumb src={puppyPhotoUrl(dog)} missing />
                  <span className="font-extrabold text-ink-primary">{dog.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
