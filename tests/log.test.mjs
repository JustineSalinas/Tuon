/**
 * Structured logging.
 *
 * Log drains parse these lines and alerts key off `level`, `scope` and
 * `event`, so the envelope has to be trustworthy: a caller's own fields must
 * never be able to overwrite it, errors must serialise without leaking a
 * stack at the wrong level, and every line must be a single JSON object.
 */
import assert from "node:assert/strict";
import Module from "node:module";
import { fileURLToPath } from "node:url";

const stub = fileURLToPath(new URL("./support/server-only.cjs", import.meta.url));
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "server-only" ? stub : resolveFilename.call(this, request, ...rest);
};

const { log } = await import("../src/lib/observability/log.ts");

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

/** Runs fn with console captured; returns the lines written per method. */
function capture(fn) {
  const out = { log: [], warn: [], error: [] };
  const original = { log: console.log, warn: console.warn, error: console.error };
  for (const k of Object.keys(out)) console[k] = (line) => out[k].push(line);
  try {
    fn();
  } finally {
    Object.assign(console, original);
  }
  return out;
}

console.log("\nStructured logging");

check("each level writes one JSON line to its own console method", () => {
  const out = capture(() => {
    log.info({ scope: "t", event: "a" });
    log.warn({ scope: "t", event: "b" });
    log.error({ scope: "t", event: "c" });
  });
  assert.equal(out.log.length, 1);
  assert.equal(out.warn.length, 1);
  assert.equal(out.error.length, 1);
  assert.equal(JSON.parse(out.log[0]).level, "info");
  assert.equal(JSON.parse(out.warn[0]).level, "warn");
  assert.equal(JSON.parse(out.error[0]).level, "error");
});

check("the line carries scope, event, an ISO timestamp and context fields", () => {
  const out = capture(() => log.info({ scope: "billing", event: "paid", uid: "u1", plan: "pro" }));
  const line = JSON.parse(out.log[0]);
  assert.equal(line.scope, "billing");
  assert.equal(line.event, "paid");
  assert.equal(line.uid, "u1");
  assert.equal(line.plan, "pro");
  assert.equal(new Date(line.ts).toISOString(), line.ts);
});

check("a context field cannot overwrite the level or timestamp", () => {
  const out = capture(() =>
    log.error({ scope: "t", event: "x", level: "info", ts: "yesterday" }),
  );
  assert.equal(out.error.length, 1, "went to the wrong console method");
  const line = JSON.parse(out.error[0]);
  assert.equal(line.level, "error");
  assert.notEqual(line.ts, "yesterday");
});

check("an Error is serialised with name, message and code", () => {
  const error = Object.assign(new RangeError("too far"), { code: 42 });
  const line = JSON.parse(capture(() => log.warn({ scope: "t", event: "e" }, error)).warn[0]);
  assert.deepEqual(line.error, { name: "RangeError", message: "too far" });
  assert.equal(line.code, "42");
});

check("the stack is kept on errors only", () => {
  const error = new Error("boom");
  const asError = JSON.parse(capture(() => log.error({ scope: "t", event: "e" }, error)).error[0]);
  const asWarn = JSON.parse(capture(() => log.warn({ scope: "t", event: "e" }, error)).warn[0]);
  assert.match(asError.stack, /boom/);
  assert.equal("stack" in asWarn, false);
});

check("a thrown non-Error is stringified rather than dropped", () => {
  const line = JSON.parse(capture(() => log.error({ scope: "t", event: "e" }, "just a string")).error[0]);
  assert.deepEqual(line.error, { message: "just a string" });
});

console.log(`\n${passed} checks passed.`);
