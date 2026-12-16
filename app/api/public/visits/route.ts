import { NextResponse } from "next/server";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { createVisitRequest, visitsReady } from "@/lib/visits/db";
import { isVisitHoneypotTripped } from "@/lib/visits/rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COMING_SOON = "Visit booking is coming soon.";

export async function GET() {
  try {
    const ready = await visitsReady();
    return NextResponse.json({ ok: true, ready });
  } catch {
    return NextResponse.json({ ok: true, ready: false });
  }
}

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`visits:${getClientIp(req)}`, 5, 60_000);
    if (!limit.ok) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (isVisitHoneypotTripped(body)) {
      return NextResponse.json({ ok: true, accepted: true });
    }

    const result = await createVisitRequest(body);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.schemaMissing ? COMING_SOON : result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ ok: true, accepted: true });
  } catch {
    return NextResponse.json({ ok: false, error: COMING_SOON }, { status: 503 });
  }
}
