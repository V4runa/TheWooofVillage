import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteVisitRequest, getVisitRequest, updateVisitRequest } from "@/lib/visits/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCHEMA_ERROR =
  "Visit booking is coming soon. Run supabase/migrations/20261216_visit_requests.sql.";

function failureStatus(result: {
  schemaMissing?: boolean;
  status?: number;
  missing?: boolean;
}) {
  if (result.schemaMissing) return 503;
  if (result.missing) return 404;
  if (result.status) return result.status;
  return 500;
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  const { id } = await ctx.params;
  const result = await getVisitRequest(id);
  if (!("ok" in result)) {
    return NextResponse.json(
      { error: result.schemaMissing ? SCHEMA_ERROR : result.error },
      { status: failureStatus(result) }
    );
  }
  return NextResponse.json({ ok: true, request: result.request });
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await updateVisitRequest(id, body);
  if (!("ok" in result)) {
    return NextResponse.json(
      { error: result.schemaMissing ? SCHEMA_ERROR : result.error },
      { status: failureStatus(result) }
    );
  }
  return NextResponse.json({ ok: true, request: result.request });
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  const { id } = await ctx.params;
  const result = await deleteVisitRequest(id);
  if (!("ok" in result)) {
    return NextResponse.json(
      { error: result.schemaMissing ? SCHEMA_ERROR : result.error },
      { status: failureStatus(result) }
    );
  }
  return NextResponse.json({ ok: true, deleted: true });
}
