/**
 * The open error-report endpoint.
 *
 * Anyone on the internet can POST here, so these pin the bounds: nothing
 * oversized is parsed, every field is clipped, and only a JSON object counts.
 */
import assert from "node:assert/strict";

import { MAX_REPORT_BYTES, readClientError } from "../src/lib/observability/client-error.ts";

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

console.log("\nClient error reports");

check("a normal report comes through unchanged", () => {
  const raw = JSON.stringify({ message: "x is undefined", digest: "abc123", route: "/app/sets" });
  assert.deepEqual(readClientError(raw), {
    message: "x is undefined", digest: "abc123", route: "/app/sets",
  });
});

check("fields are clipped to their limits", () => {
  const raw = JSON.stringify({ message: "m".repeat(2500), digest: "d".repeat(600), route: "r".repeat(600) });
  const report = readClientError(raw);
  assert.equal(report.message.length, 500);
  assert.equal(report.digest.length, 100);
  assert.equal(report.route.length, 200);
});

check("a body over the cap is refused before it is parsed", () => {
  const raw = JSON.stringify({ message: "m".repeat(MAX_REPORT_BYTES) });
  assert.equal(readClientError(raw), null);
});

check("the cap counts bytes, not characters", () => {
  // 'é' is two bytes; this is under the cap in characters and over it in bytes.
  const raw = JSON.stringify({ message: "é".repeat(MAX_REPORT_BYTES / 2 + 100) });
  assert.ok(raw.length < MAX_REPORT_BYTES + 200);
  assert.equal(readClientError(raw), null);
});

check("non-string fields are dropped, not coerced", () => {
  const report = readClientError(JSON.stringify({ message: 42, digest: { a: 1 }, route: ["/"] }));
  assert.deepEqual(report, { message: undefined, digest: undefined, route: undefined });
});

check("anything that is not a JSON object is rejected", () => {
  for (const raw of ["", "not json", "null", "42", '"text"', "[]", '[{"message":"x"}]']) {
    assert.equal(readClientError(raw), null, raw);
  }
});

console.log(`\n${passed} checks passed.`);
