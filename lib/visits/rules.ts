/**
 * Visit-request decisions that must not depend on the database.
 * A request is not a confirmed booking, and the public site never has an address to show.
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function phoneDigits(input: string): string | null {
  let digits = input.trim().replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  if (!email || email.length > 120 || !EMAIL_RE.test(email)) return null;
  return email;
}

export const VISIT_STATUSES = ["new", "confirmed", "completed", "cancelled"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

const MAX_AHEAD_MS = 1000 * 60 * 60 * 24 * 549;

export type VisitSubmission = {
  dogId: string;
  buyerName: string;
  buyerPhone: string | null;
  buyerEmail: string | null;
  note: string | null;
  requestedAt: string;
};

export function isVisitId(id: string): boolean {
  return UUID_RE.test(id);
}

/** Bots that fill the hidden field get a pretend success and no row. */
export function isVisitHoneypotTripped(body: Record<string, unknown>): boolean {
  return String(body.company_website ?? "").trim().length > 0;
}

export function validateVisitSubmission(
  body: Record<string, unknown>,
  now = Date.now()
): { ok: true; value: VisitSubmission } | { ok: false; error: string } {
  const buyerName = String(body.buyer_name ?? "").trim();
  if (buyerName.length < 1 || buyerName.length > 80) {
    return { ok: false, error: "Please enter your name." };
  }

  const phoneRaw = String(body.buyer_phone ?? "").trim();
  const emailRaw = String(body.buyer_email ?? "").trim();
  let buyerPhone: string | null = null;
  let buyerEmail: string | null = null;

  if (phoneRaw) {
    if (!phoneDigits(phoneRaw)) {
      return { ok: false, error: "That phone number doesn't look complete." };
    }
    buyerPhone = phoneRaw.slice(0, 32);
  }
  if (emailRaw) {
    buyerEmail = normalizeEmail(emailRaw);
    if (!buyerEmail) return { ok: false, error: "That email doesn't look right." };
  }
  if (!buyerPhone && !buyerEmail) {
    return { ok: false, error: "Add a phone number or an email so we can reach you." };
  }

  const dogId = String(body.dog_id ?? "").trim();
  if (!isVisitId(dogId)) {
    return { ok: false, error: "Choose a puppy to visit." };
  }

  const requested = new Date(String(body.requested_at ?? ""));
  if (Number.isNaN(requested.getTime())) {
    return { ok: false, error: "Choose a date and time." };
  }
  if (requested.getTime() < now - 2 * 60 * 1000) {
    return { ok: false, error: "That time has already passed. Pick a later one." };
  }
  if (requested.getTime() > now + MAX_AHEAD_MS) {
    return { ok: false, error: "Pick a time within the next year and a half." };
  }

  const noteRaw = String(body.note ?? "").trim();
  if (noteRaw.length > 500) {
    return { ok: false, error: "Please keep the note under 500 characters." };
  }

  return {
    ok: true,
    value: {
      dogId,
      buyerName,
      buyerPhone,
      buyerEmail,
      note: noteRaw || null,
      requestedAt: requested.toISOString(),
    },
  };
}

export function isVisitStatus(value: string): value is VisitStatus {
  return (VISIT_STATUSES as readonly string[]).includes(value);
}

export function validateVisitUpdate(
  body: Record<string, unknown>
):
  | { ok: true; value: { status: VisitStatus; confirmedAt: string | null } }
  | { ok: false; error: string } {
  const status = String(body.status ?? "").trim();
  if (!isVisitStatus(status)) {
    return { ok: false, error: "Choose new, confirmed, completed, or cancelled." };
  }

  if (body.confirmed_at == null || String(body.confirmed_at).trim() === "") {
    return { ok: true, value: { status, confirmedAt: null } };
  }

  const confirmed = new Date(String(body.confirmed_at));
  if (Number.isNaN(confirmed.getTime())) {
    return { ok: false, error: "That confirmed time isn't a real date." };
  }
  const now = Date.now();
  if (confirmed.getTime() < now - 1000 * 60 * 60 * 24 * 366 * 2) {
    return { ok: false, error: "That confirmed time is too far in the past." };
  }
  if (confirmed.getTime() > now + MAX_AHEAD_MS) {
    return { ok: false, error: "Pick a confirmed time within the next year and a half." };
  }
  return { ok: true, value: { status, confirmedAt: confirmed.toISOString() } };
}

/** Open work: every new request, plus confirmed visits that have not happened yet. */
export function countsAsOpenVisit(
  row: { status: string; requestedAt: string; confirmedAt: string | null },
  now = Date.now()
): boolean {
  if (row.status === "new") return true;
  if (row.status !== "confirmed") return false;
  const when = new Date(row.confirmedAt ?? row.requestedAt).getTime();
  return Number.isFinite(when) && when >= now;
}

export function visitStatusLabel(status: string): string {
  if (status === "new") return "New";
  if (status === "confirmed") return "Confirmed";
  if (status === "completed") return "Completed";
  if (status === "cancelled") return "Cancelled / declined";
  return status;
}
