"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatUsPhone } from "@/lib/format";
import { useDogs } from "@/hooks/useDogs";

const inputClass =
  "w-full rounded-xl bg-white/90 px-4 py-3 text-sm ring-1 ring-black/10 outline-none focus:ring-2 focus:ring-amber-300/55 focus:ring-offset-2";

function localInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function VisitForm() {
  const params = useSearchParams();
  const preset = params.get("dog");
  const { dogs, loading: dogsLoading } = useDogs({ statuses: ["available"] });
  const [ready, setReady] = React.useState<boolean | null>(null);
  const [dogId, setDogId] = React.useState("");
  const [when, setWhen] = React.useState("");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [note, setNote] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const minWhen = React.useMemo(() => localInputValue(new Date()), []);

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

  React.useEffect(() => {
    if (!preset || dogs.length === 0) return;
    const match = dogs.find((dog) => dog.slug === preset || dog.id === preset);
    if (match) setDogId(match.id);
  }, [preset, dogs]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!dogId) {
      setError("Choose a puppy to visit.");
      return;
    }
    if (!when) {
      setError("Choose a date and time.");
      return;
    }
    const requested = new Date(when);
    if (Number.isNaN(requested.getTime()) || requested.getTime() < Date.now() - 60_000) {
      setError("That time has already passed. Pick a later one.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dog_id: dogId,
          buyer_name: name,
          buyer_phone: phone,
          buyer_email: email,
          note,
          requested_at: requested.toISOString(),
          company_website: honeypot,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error || "We couldn't save that request. Please try again.");
        return;
      }
      setDone(true);
    } catch {
      setError("We couldn't save that request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (ready === null || dogsLoading) {
    return <p className="text-sm text-ink-secondary">Loading visit times…</p>;
  }

  if (!ready) {
    return (
      <div>
        <h2 className="text-lg font-extrabold text-ink-primary">Visit booking is coming soon</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          You can still look through the puppies. We&apos;ll open visit requests here once it&apos;s ready.
        </p>
        <Link href="/dogs" className="mt-4 inline-flex font-extrabold text-ink-primary underline underline-offset-4">
          See the puppies
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div>
        <h2 className="text-lg font-extrabold text-ink-primary">We&apos;ll be in touch</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          Thanks. This is a request, not a confirmed visit. We&apos;ll reach out to confirm the time
          and share the address.
        </p>
        <Link href="/dogs" className="mt-4 inline-flex font-extrabold text-ink-primary underline underline-offset-4">
          Back to the puppies
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <p className="text-sm leading-relaxed text-ink-secondary">
        Pick who you&apos;d like to meet and a time that works for you. We&apos;ll confirm before anything
        is booked.
      </p>
      <label className="grid gap-1 text-sm font-extrabold text-ink-primary">
        Puppy
        <select
          className={inputClass}
          value={dogId}
          onChange={(event) => setDogId(event.target.value)}
          required
        >
          <option value="">Choose a puppy</option>
          {dogs.map((dog) => (
            <option key={dog.id} value={dog.id}>
              {dog.name}
            </option>
          ))}
        </select>
      </label>
      {dogs.length === 0 ? (
        <p className="text-sm text-ink-secondary">No puppies are available to visit right now.</p>
      ) : null}
      <label className="grid gap-1 text-sm font-extrabold text-ink-primary">
        Preferred date and time
        <input
          className={inputClass}
          type="datetime-local"
          value={when}
          min={minWhen}
          onChange={(event) => setWhen(event.target.value)}
          required
        />
      </label>
      <label className="grid gap-1 text-sm font-extrabold text-ink-primary">
        Name
        <input
          className={inputClass}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          required
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-extrabold text-ink-primary">
          Phone <span className="font-medium text-ink-secondary">(phone or email)</span>
          <input
            className={inputClass}
            value={phone}
            onChange={(event) => setPhone(formatUsPhone(event.target.value))}
            autoComplete="tel"
            inputMode="tel"
          />
        </label>
        <label className="grid gap-1 text-sm font-extrabold text-ink-primary">
          Email <span className="font-medium text-ink-secondary">(phone or email)</span>
          <input
            className={inputClass}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            inputMode="email"
          />
        </label>
      </div>
      <label className="grid gap-1 text-sm font-extrabold text-ink-primary">
        Note <span className="font-medium text-ink-secondary">(optional)</span>
        <textarea
          className={inputClass}
          rows={3}
          value={note}
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="company_website">Company website</label>
        <input
          id="company_website"
          name="company_website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
        />
      </div>
      {error ? (
        <p className="text-sm font-semibold text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={submitting || dogs.length === 0}
        className="inline-flex items-center justify-center rounded-2xl bg-amber-950 px-5 py-3 text-sm font-extrabold text-white disabled:opacity-60"
      >
        {submitting ? "Sending…" : "Request this visit"}
      </button>
    </form>
  );
}
