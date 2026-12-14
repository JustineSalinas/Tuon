/**
 * The canonical origin feeds the sitemap, robots.txt and Open Graph tags, so
 * a wrong value publishes wrong absolute URLs everywhere at once.
 */
import assert from "node:assert/strict";

import { siteUrl } from "../src/lib/site.ts";

let passed = 0;
function check(name, fn) {
  const saved = {
    a: process.env.NEXT_PUBLIC_SITE_URL,
    b: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  };
  try {
    fn();
  } finally {
    for (const [key, v] of [["NEXT_PUBLIC_SITE_URL", saved.a], ["VERCEL_PROJECT_PRODUCTION_URL", saved.b]]) {
      if (v === undefined) delete process.env[key];
      else process.env[key] = v;
    }
  }
  passed++;
  console.log(`  ok  ${name}`);
}

const set = (explicit, vercel) => {
  if (explicit === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = explicit;
  if (vercel === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  else process.env.VERCEL_PROJECT_PRODUCTION_URL = vercel;
};

console.log("\nCanonical site URL");

check("an explicit URL wins, with any trailing slash removed", () => {
  set("https://tuon.example/", "other.vercel.app");
  assert.equal(siteUrl(), "https://tuon.example");
});

check("otherwise the Vercel production host is used, over https", () => {
  set(undefined, "tuon.vercel.app");
  assert.equal(siteUrl(), "https://tuon.vercel.app");
});

check("with neither set it falls back to localhost for development", () => {
  set(undefined, undefined);
  assert.equal(siteUrl(), "http://localhost:3000");
});

check("an empty explicit value is treated as unset", () => {
  set("", "tuon.vercel.app");
  assert.equal(siteUrl(), "https://tuon.vercel.app");
});

console.log(`\n${passed} checks passed.`);
