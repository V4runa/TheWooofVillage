import { supabaseAdmin } from "@/lib/supabase/server";
import type { VisitRequest } from "@/types/visits";
import {
  countsAsOpenVisit,
  isVisitId,
  validateVisitSubmission,
  validateVisitUpdate,
} from "./rules";
import { isMissingVisitSchema } from "./schemaError";

const COLUMNS =
  "id, created_at, updated_at, dog_id, dog_name, buyer_name, buyer_phone, buyer_email, note, requested_at, confirmed_at, status, dogs(name, slug, status)";

export type SchemaGap = { schemaMissing: true };
export type DbFail = { schemaMissing: false; error: string };

function gapOrFail(error: { code?: string; message?: string } | null): SchemaGap | DbFail {
  if (error && isMissingVisitSchema(error)) return { schemaMissing: true };
  return { schemaMissing: false, error: error?.message || "Visit request failed." };
}

export async function visitsReady(): Promise<boolean> {
  const { error } = await supabaseAdmin.from("visit_requests").select("id").limit(1);
  if (!error) return true;
  return false;
}

export async function createVisitRequest(body: Record<string, unknown>): Promise<
  | { ok: true }
  | { ok: false; status: number; error: string; schemaMissing?: boolean }
> {
  const parsed = validateVisitSubmission(body);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };

  const dog = await supabaseAdmin
    .from("dogs")
    .select("id, name, status")
    .eq("id", parsed.value.dogId)
    .maybeSingle();

  if (dog.error) {
    const gap = gapOrFail(dog.error);
    if (gap.schemaMissing) {
      return { ok: false, status: 503, schemaMissing: true, error: "Visit booking is coming soon." };
    }
    return { ok: false, status: 500, error: "Visit booking is not available right now." };
  }
  if (!dog.data || dog.data.status !== "available") {
    return { ok: false, status: 400, error: "That puppy isn't available for a visit." };
  }

  const inserted = await supabaseAdmin.from("visit_requests").insert({
    dog_id: dog.data.id,
    dog_name: dog.data.name,
    buyer_name: parsed.value.buyerName,
    buyer_phone: parsed.value.buyerPhone,
    buyer_email: parsed.value.buyerEmail,
    note: parsed.value.note,
    requested_at: parsed.value.requestedAt,
    status: "new",
  });

  if (inserted.error) {
    const gap = gapOrFail(inserted.error);
    if (gap.schemaMissing) {
      return { ok: false, status: 503, schemaMissing: true, error: "Visit booking is coming soon." };
    }
    return { ok: false, status: 500, error: "We couldn't save that request. Please try again." };
  }
  return { ok: true };
}

export async function listVisitRequests(): Promise<
  { ok: true; requests: VisitRequest[] } | SchemaGap | DbFail
> {
  const { data, error } = await supabaseAdmin
    .from("visit_requests")
    .select(COLUMNS)
    .order("requested_at", { ascending: true });

  if (error) return gapOrFail(error);
  return { ok: true, requests: (data ?? []) as unknown as VisitRequest[] };
}

export async function countOpenVisitRequests(): Promise<
  { ok: true; count: number } | SchemaGap | DbFail
> {
  const { data, error } = await supabaseAdmin
    .from("visit_requests")
    .select("status, requested_at, confirmed_at")
    .in("status", ["new", "confirmed"]);

  if (error) return gapOrFail(error);
  const now = Date.now();
  const count = (data ?? []).filter((row) =>
    countsAsOpenVisit(
      {
        status: String(row.status),
        requestedAt: String(row.requested_at),
        confirmedAt: row.confirmed_at ? String(row.confirmed_at) : null,
      },
      now
    )
  ).length;
  return { ok: true, count };
}

export async function getVisitRequest(id: string): Promise<
  | { ok: true; request: VisitRequest }
  | SchemaGap
  | DbFail
  | { schemaMissing: false; error: string; missing?: true; status?: number }
> {
  if (!isVisitId(id)) return { schemaMissing: false, error: "That request id is not valid.", status: 400 };
  const { data, error } = await supabaseAdmin
    .from("visit_requests")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) return gapOrFail(error);
  if (!data) return { schemaMissing: false, error: "Request not found.", missing: true };
  return { ok: true, request: data as unknown as VisitRequest };
}

export async function updateVisitRequest(
  id: string,
  body: Record<string, unknown>
): Promise<
  { ok: true; request: VisitRequest } | SchemaGap | DbFail | { schemaMissing: false; error: string; status: number }
> {
  if (!isVisitId(id)) return { schemaMissing: false, error: "That request id is not valid.", status: 400 };
  const parsed = validateVisitUpdate(body);
  if (!parsed.ok) return { schemaMissing: false, error: parsed.error, status: 400 };

  const { data, error } = await supabaseAdmin
    .from("visit_requests")
    .update({
      status: parsed.value.status,
      confirmed_at: parsed.value.confirmedAt,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();

  if (error) return gapOrFail(error);
  if (!data) return { schemaMissing: false, error: "Request not found.", status: 404 };
  return { ok: true, request: data as unknown as VisitRequest };
}

export async function deleteVisitRequest(id: string): Promise<
  { ok: true } | SchemaGap | DbFail | { schemaMissing: false; error: string; status: number }
> {
  if (!isVisitId(id)) return { schemaMissing: false, error: "That request id is not valid.", status: 400 };
  const existing = await supabaseAdmin.from("visit_requests").select("id").eq("id", id).maybeSingle();
  if (existing.error) return gapOrFail(existing.error);
  if (!existing.data) return { schemaMissing: false, error: "Request not found.", status: 404 };

  const removed = await supabaseAdmin.from("visit_requests").delete().eq("id", id);
  if (removed.error) return gapOrFail(removed.error);
  return { ok: true };
}
