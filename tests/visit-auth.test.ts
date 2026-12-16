import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("visit admin auth", () => {
  it("requires an admin check before list, update, and delete", () => {
    const list = readFileSync(new URL("../app/api/admin/visits/route.ts", import.meta.url), "utf8");
    const item = readFileSync(
      new URL("../app/api/admin/visits/[id]/route.ts", import.meta.url),
      "utf8"
    );
    for (const source of [list, item]) {
      assert.match(source, /requireAdmin\(req\)/);
    }
    for (const name of ["GET", "PATCH", "DELETE"]) {
      const handler = item.slice(item.indexOf(`export async function ${name}`));
      assert.ok(handler.indexOf("requireAdmin") >= 0);
      assert.ok(handler.indexOf("requireAdmin") < handler.indexOf("const { id }"));
    }
    assert.match(list, /status: 401|authError/);
  });
});
