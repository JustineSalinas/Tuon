/**
 * The two doors through which a plan gets granted.
 *
 * Both billing webhooks end in "set this account to Pro". The signature check
 * is the only thing between that and anyone who can guess the URL, so these
 * lean on the cases an attacker would actually try: a forged signature, a
 * tampered body, a replayed capture, the wrong mode's signature, and header
 * garbage that might make the comparison throw instead of fail.
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import Module from "node:module";
import { fileURLToPath } from "node:url";

// Resolve `server-only` to a no-op so server files can be imported here.
const stub = fileURLToPath(new URL("./support/server-only.cjs", import.meta.url));
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return request === "server-only" ? stub : resolveFilename.call(this, request, ...rest);
};

const paymongo = await import("../src/lib/billing/paymongo.ts");
const revenuecat = await import("../src/lib/billing/revenuecat.ts");
const { PLANS } = await import("../src/lib/ai/config.ts");

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

const sign = (secret, t, body) =>
  createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
const nowSec = () => Math.floor(Date.now() / 1000);
const BODY = '{"data":{"id":"evt_1"}}';

console.log("\nPayMongo signatures");

process.env.PAYMONGO_SECRET_KEY = "sk_test_abc";
process.env.PAYMONGO_WEBHOOK_SECRET = "whsec_pm";

check("a correctly signed test-mode request is accepted", () => {
  const t = nowSec();
  const header = `t=${t},te=${sign("whsec_pm", t, BODY)},li=`;
  assert.deepEqual(paymongo.verifyWebhookSignature(BODY, header), { valid: true });
});

check("a missing header is rejected", () => {
  assert.equal(paymongo.verifyWebhookSignature(BODY, null).valid, false);
});

check("a tampered body is rejected", () => {
  const t = nowSec();
  const header = `t=${t},te=${sign("whsec_pm", t, BODY)}`;
  const result = paymongo.verifyWebhookSignature(BODY.replace("evt_1", "evt_2"), header);
  assert.equal(result.valid, false);
  assert.equal(result.reason, "signature mismatch");
});

check("a signature made with the wrong secret is rejected", () => {
  const t = nowSec();
  const header = `t=${t},te=${sign("not-the-secret", t, BODY)}`;
  assert.equal(paymongo.verifyWebhookSignature(BODY, header).valid, false);
});

check("a captured request replayed after the tolerance is rejected", () => {
  const t = nowSec() - 3600;
  const header = `t=${t},te=${sign("whsec_pm", t, BODY)}`;
  const result = paymongo.verifyWebhookSignature(BODY, header);
  assert.equal(result.valid, false);
  assert.match(result.reason, /tolerance/);
});

check("a timestamp from the far future is rejected too", () => {
  const t = nowSec() + 3600;
  const header = `t=${t},te=${sign("whsec_pm", t, BODY)}`;
  assert.equal(paymongo.verifyWebhookSignature(BODY, header).valid, false);
});

check("header garbage fails cleanly instead of throwing", () => {
  for (const header of ["", "garbage", "t=,te=", "t=abc,te=zz", `t=${nowSec()},te=short`]) {
    assert.equal(paymongo.verifyWebhookSignature(BODY, header).valid, false, header);
  }
});

check("in test mode, the live signature slot is not honoured", () => {
  const t = nowSec();
  const header = `t=${t},te=,li=${sign("whsec_pm", t, BODY)}`;
  assert.equal(paymongo.verifyWebhookSignature(BODY, header).valid, false);
});

check("in live mode only the live signature counts", () => {
  process.env.PAYMONGO_SECRET_KEY = "sk_live_abc";
  try {
    const t = nowSec();
    const good = sign("whsec_pm", t, BODY);
    assert.equal(paymongo.verifyWebhookSignature(BODY, `t=${t},te=${good},li=`).valid, false);
    assert.equal(paymongo.verifyWebhookSignature(BODY, `t=${t},te=,li=${good}`).valid, true);
  } finally {
    process.env.PAYMONGO_SECRET_KEY = "sk_test_abc";
  }
});

console.log("\nPayMongo events and prices");

check("metadata is read from the checkout session level", () => {
  const body = JSON.stringify({
    data: { id: "evt_1", attributes: { type: "checkout_session.payment.paid",
      data: { attributes: { metadata: { uid: "u1", plan: "pro" } } } } },
  });
  assert.deepEqual(paymongo.parseWebhookEvent(body), {
    id: "evt_1", type: "checkout_session.payment.paid",
    metadata: { uid: "u1", plan: "pro" },
  });
});

check("metadata falls back to the first payment", () => {
  const body = JSON.stringify({
    data: { id: "evt_2", attributes: { type: "payment.paid",
      data: { attributes: { payments: [{ attributes: { metadata: { uid: "u2" } } }] } } } },
  });
  assert.deepEqual(paymongo.parseWebhookEvent(body).metadata, { uid: "u2" });
});

check("an event with no metadata still parses, with null metadata", () => {
  const body = JSON.stringify({ data: { id: "e", attributes: { type: "x" } } });
  assert.equal(paymongo.parseWebhookEvent(body).metadata, null);
});

check("unparseable or incomplete bodies are null, never a throw", () => {
  for (const body of ["", "not json", "null", "{}", '{"data":{"id":"e"}}']) {
    assert.equal(paymongo.parseWebhookEvent(body), null, body);
  }
});

check("amounts come from the server's plan table, in centavos", () => {
  assert.equal(paymongo.amountFor("free", "monthly"), null);
  for (const plan of ["plus", "pro"]) {
    assert.equal(paymongo.amountFor(plan, "monthly"), PLANS[plan].phpMonthly * 100);
    assert.equal(paymongo.amountFor(plan, "annual"), PLANS[plan].phpAnnual * 100);
  }
  assert.equal(paymongo.amountFor("not-a-plan", "monthly"), null);
});

check("config errors name the missing variable", () => {
  assert.equal(paymongo.paymongoConfigError(), null);
  delete process.env.PAYMONGO_WEBHOOK_SECRET;
  assert.match(paymongo.paymongoConfigError(), /WEBHOOK_SECRET/);
  process.env.PAYMONGO_WEBHOOK_SECRET = "whsec_pm";
});

console.log("\nRevenueCat signatures");

process.env.REVENUECAT_WEBHOOK_SECRET = "whsec_rc";

check("a correctly signed request is accepted", () => {
  const t = nowSec();
  const header = `t=${t},v1=${sign("whsec_rc", t, BODY)}`;
  assert.deepEqual(revenuecat.verifyRevenueCatSignature(BODY, header), { valid: true });
});

check("an unconfigured secret rejects everything", () => {
  const saved = process.env.REVENUECAT_WEBHOOK_SECRET;
  delete process.env.REVENUECAT_WEBHOOK_SECRET;
  const t = nowSec();
  const result = revenuecat.verifyRevenueCatSignature(BODY, `t=${t},v1=${sign("", t, BODY)}`);
  process.env.REVENUECAT_WEBHOOK_SECRET = saved;
  assert.deepEqual(result, { valid: false, reason: "not_configured" });
});

check("tampered, wrong-secret and stale requests are rejected", () => {
  const t = nowSec();
  const ok = sign("whsec_rc", t, BODY);
  assert.equal(revenuecat.verifyRevenueCatSignature(BODY + " ", `t=${t},v1=${ok}`).reason, "mismatch");
  assert.equal(revenuecat.verifyRevenueCatSignature(BODY, `t=${t},v1=${sign("x", t, BODY)}`).reason, "mismatch");
  const old = t - 3600;
  assert.equal(revenuecat.verifyRevenueCatSignature(BODY, `t=${old},v1=${sign("whsec_rc", old, BODY)}`).reason, "stale");
});

check("malformed headers fail cleanly", () => {
  assert.equal(revenuecat.verifyRevenueCatSignature(BODY, null).reason, "missing_header");
  for (const header of ["", "v1=abc", "t=1", `t=${nowSec()},v1=ZZ`, `t=${nowSec()},v1=abc`]) {
    assert.equal(revenuecat.verifyRevenueCatSignature(BODY, header).valid, false, header);
  }
});

console.log("\nRevenueCat products and events");

check("product ids resolve to a plan and period, and nothing else does", () => {
  assert.deepEqual(revenuecat.planFromProductId("plus_monthly"), { plan: "plus", period: "monthly" });
  assert.deepEqual(revenuecat.planFromProductId("pro_annual"), { plan: "pro", period: "annual" });
  for (const id of ["free_monthly", "plus", "plus_weekly", "gold_monthly", "", null, undefined]) {
    assert.equal(revenuecat.planFromProductId(id), null, String(id));
  }
});

check("a well-formed event parses to the fields the app reads", () => {
  const body = JSON.stringify({ event: {
    id: "e1", type: "INITIAL_PURCHASE", app_user_id: "uid1",
    product_id: "pro_monthly", expiration_at_ms: 1_800_000_000_000, environment: "SANDBOX",
  } });
  assert.deepEqual(revenuecat.parseRevenueCatEvent(body), {
    id: "e1", type: "INITIAL_PURCHASE", appUserId: "uid1",
    productId: "pro_monthly", expirationAtMs: 1_800_000_000_000, environment: "SANDBOX",
  });
});

check("missing optional fields degrade, missing required ones reject", () => {
  const minimal = JSON.stringify({ event: { id: "e", type: "T", app_user_id: "u" } });
  const parsed = revenuecat.parseRevenueCatEvent(minimal);
  assert.equal(parsed.productId, null);
  assert.equal(parsed.expirationAtMs, null);
  assert.equal(parsed.environment, "PRODUCTION");
  for (const body of ["", "nope", "[]", "{}", '{"event":null}',
    '{"event":{"id":"e","type":"T"}}', '{"event":{"id":"e","type":"T","app_user_id":""}}']) {
    assert.equal(revenuecat.parseRevenueCatEvent(body), null, body);
  }
});

console.log(`\n${passed} checks passed.`);
