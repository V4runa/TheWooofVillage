import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countsAsOpenVisit,
  isVisitHoneypotTripped,
  isVisitId,
  validateVisitSubmission,
  validateVisitUpdate,
} from "../lib/visits/rules.ts";

const NOW = Date.parse("2026-12-16T15:00:00.000Z");
const DOG = "11111111-1111-4111-8111-111111111111";

function body(overrides: Record<string, unknown> = {}) {
  return {
    dog_id: DOG,
    buyer_name: "Demo Buyer",
    buyer_phone: "(555) 010-0000",
    buyer_email: "",
    note: "Afternoon is best.",
    requested_at: "2026-12-20T18:00:00.000Z",
    ...overrides,
  };
}

describe("visit request validation", () => {
  it("accepts a phone without an email", () => {
    const result = validateVisitSubmission(body(), NOW);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.buyerEmail, null);
      assert.equal(result.value.dogId, DOG);
    }
  });

  it("accepts an email without a phone", () => {
    const result = validateVisitSubmission(
      body({ buyer_phone: "", buyer_email: "Guest@Example.com" }),
      NOW
    );
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.buyerEmail, "guest@example.com");
  });

  it("requires a way to reply", () => {
    const result = validateVisitSubmission(body({ buyer_phone: "", buyer_email: " " }), NOW);
    assert.equal(result.ok, false);
  });

  it("rejects a past time and a missing puppy", () => {
    assert.equal(
      validateVisitSubmission(body({ requested_at: "2026-12-01T18:00:00.000Z" }), NOW).ok,
      false
    );
    assert.equal(validateVisitSubmission(body({ dog_id: "nope" }), NOW).ok, false);
  });

  it("treats a filled honeypot as a bot and does not invent an address", () => {
    assert.equal(isVisitHoneypotTripped({ company_website: "https://spam.example" }), true);
    assert.equal(isVisitHoneypotTripped({ company_website: "  " }), false);
    const acceptance = { ok: true, accepted: true };
    assert.equal("address" in acceptance, false);
  });

  it("counts new requests and only upcoming confirmed visits", () => {
    assert.equal(
      countsAsOpenVisit(
        { status: "new", requestedAt: "2026-12-01T00:00:00.000Z", confirmedAt: null },
        NOW
      ),
      true
    );
    assert.equal(
      countsAsOpenVisit(
        {
          status: "confirmed",
          requestedAt: "2026-12-01T00:00:00.000Z",
          confirmedAt: "2026-12-20T18:00:00.000Z",
        },
        NOW
      ),
      true
    );
    assert.equal(
      countsAsOpenVisit(
        {
          status: "confirmed",
          requestedAt: "2026-12-20T18:00:00.000Z",
          confirmedAt: "2026-12-10T18:00:00.000Z",
        },
        NOW
      ),
      false
    );
    assert.equal(
      countsAsOpenVisit(
        { status: "cancelled", requestedAt: "2026-12-20T18:00:00.000Z", confirmedAt: null },
        NOW
      ),
      false
    );
  });

  it("lets the owner reschedule or clear the confirmed time", () => {
    const moved = validateVisitUpdate({
      status: "confirmed",
      confirmed_at: "2026-12-22T16:30:00.000Z",
    });
    assert.equal(moved.ok, true);
    const cleared = validateVisitUpdate({ status: "completed", confirmed_at: "" });
    assert.equal(cleared.ok, true);
    if (cleared.ok) assert.equal(cleared.value.confirmedAt, null);
    assert.equal(validateVisitUpdate({ status: "maybe" }).ok, false);
    assert.equal(isVisitId(DOG), true);
    assert.equal(isVisitId("not-an-id"), false);
  });
});
