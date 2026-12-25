import assert from "node:assert/strict";
import test from "node:test";
import { allPages, localTime, summarize } from "../src/lib/monthly-reports.ts";

test("prescription returns reduce usage, admin changes stay separate", () => {
  const movement = (source, quantity_delta) => ({ source, quantity_delta });
  assert.deepEqual(
    summarize([
      movement("patient_checkup", -8),
      movement("admin", -100),
      movement("patient_checkup", 3),
      movement("admin", 60),
    ]),
    { issued: 8, returned: 3, net: 5, added: 60, removed: 100 },
  );
});

test("pagination includes the last page and rejects incomplete reports", async () => {
  const fetch = async (page) => ({ data: [page], meta: { total: 3 } });
  assert.deepEqual(await allPages(fetch), [1, 2, 3]);
  assert.deepEqual(await allPages(fetch, (last) => last === 2), [1, 2]);
  await assert.rejects(
    allPages(async () => ({ data: [], meta: { total: 1 } })),
  );
});

test("monthly boundaries use local time", () => {
  assert.equal(localTime(new Date(2026, 2, 1, 0, 0)), "2026-03-01 00:00");
  assert.equal(localTime(new Date(2026, 2, 1, 0, -1)), "2026-02-28 23:59");
});
