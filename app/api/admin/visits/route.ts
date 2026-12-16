import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { countOpenVisitRequests, listVisitRequests } from "@/lib/visits/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCHEMA_ERROR =
  "Visit booking is coming soon. Run supabase/migrations/20261216_visit_requests.sql.";

export async function GET(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  const url = new URL(req.url);
  if (url.searchParams.get("count") === "open") {
    const counted = await countOpenVisitRequests();
    if (!("ok" in counted)) {
      return NextResponse.json(
        { ok: false, error: counted.schemaMissing ? SCHEMA_ERROR : counted.error },
        { status: counted.schemaMissing ? 503 : 500 }
      );
    }
    return NextResponse.json({ ok: true, count: counted.count });
  }

  const result = await listVisitRequests();
  if (!("ok" in result)) {
    return NextResponse.json(
      {
        ok: false,
        schemaMissing: result.schemaMissing,
        error: result.schemaMissing ? SCHEMA_ERROR : result.error,
      },
      { status: result.schemaMissing ? 503 : 500 }
    );
  }
  return NextResponse.json({ ok: true, requests: result.requests });
}
