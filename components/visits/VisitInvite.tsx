"use client";

import * as React from "react";
import Link from "next/link";

const buttonClass = [
  "inline-flex items-center justify-center rounded-2xl font-extrabold",
  "min-h-12 px-5 py-3 text-sm sm:px-6 sm:text-base text-center",
  "text-amber-950 bg-white/80 border border-amber-950/18",
  "ring-1 ring-inset ring-white/40",
  "shadow-[0_14px_34px_-22px_rgba(17,24,39,0.28)]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700/80",
  "focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,252,248,0.96)]",
  "hover:-translate-y-[1px] hover:bg-white hover:border-amber-950/30",
  "active:translate-y-[1px]",
].join(" ");

/**
 * Link to /visits. Hidden until the visit table is ready, so a missing
 * migration does not advertise a form that cannot save.
 */
export function VisitInvite({
  dog,
  fullWidth = false,
}: {
  dog?: string | null;
  fullWidth?: boolean;
}) {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    fetch("/api/public/visits", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (alive) setReady(Boolean(json?.ready));
      })
      .catch(() => {
        if (alive) setReady(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!ready) return null;

  const href = dog ? `/visits?dog=${encodeURIComponent(dog)}` : "/visits";
  return (
    <Link href={href} className={[buttonClass, fullWidth ? "w-full" : ""].join(" ")}>
      Book a visit
    </Link>
  );
}
