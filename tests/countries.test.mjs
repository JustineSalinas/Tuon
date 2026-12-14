/**
 * The country list drives which strands and board exams a student is shown,
 * so a malformed row or a changed default silently changes what existing
 * Filipino accounts see.
 */
import assert from "node:assert/strict";

import {
  COUNTRIES,
  PHILIPPINES,
  countryName,
  countryOrDefault,
  isCountryCode,
  isPhilippines,
  suggestCountries,
} from "../src/lib/countries.ts";

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

console.log("\nCountry data");

check("every row is a unique two-letter upper-case code with a name", () => {
  const seen = new Set();
  for (const { code, name } of COUNTRIES) {
    assert.match(code, /^[A-Z]{2}$/, `bad code ${code}`);
    assert.ok(name.trim().length > 0, `empty name for ${code}`);
    assert.ok(!seen.has(code), `duplicate code ${code}`);
    seen.add(code);
  }
});

check("the Philippines is listed first, the rest alphabetically", () => {
  assert.equal(COUNTRIES[0].code, PHILIPPINES);
  const rest = COUNTRIES.slice(1).map((c) => c.name);
  const sorted = [...rest].sort((a, b) => a.localeCompare(b, "en"));
  assert.deepEqual(rest, sorted);
});

console.log("\nLookups");

check("codes are validated, not trusted", () => {
  assert.equal(isCountryCode("PH"), true);
  for (const bad of ["ph", "XX", "", null, undefined, 63, {}]) {
    assert.equal(isCountryCode(bad), false, String(bad));
  }
});

check("a name resolves, and an unknown or empty code is null", () => {
  assert.equal(countryName("PH"), "Philippines");
  assert.equal(countryName("XX"), null);
  assert.equal(countryName(null), null);
  assert.equal(countryName(""), null);
});

check("an account with no country is treated as Philippine, not unknown", () => {
  // Every account predating the field has no country. Defaulting to anything
  // else would switch their strand picker off the day it shipped.
  assert.equal(countryOrDefault(undefined), PHILIPPINES);
  assert.equal(countryOrDefault(null), PHILIPPINES);
  assert.equal(countryOrDefault("US"), "US");
  assert.equal(isPhilippines("PH"), true);
  assert.equal(isPhilippines("US"), false);
  assert.equal(isPhilippines(null), false);
});

console.log("\nSearch");

check("prefix matches rank before substring matches", () => {
  const names = suggestCountries("ind").map((c) => c.name);
  assert.ok(names.length > 1);
  const firstContains = names.findIndex((n) => !n.toLowerCase().startsWith("ind"));
  if (firstContains !== -1) {
    assert.ok(
      names.slice(firstContains).every((n) => !n.toLowerCase().startsWith("ind")),
      "a prefix match appeared after a substring match",
    );
  }
});

check("search ignores case and surrounding spaces", () => {
  assert.deepEqual(suggestCountries("  PHILIP "), suggestCountries("philip"));
  assert.equal(suggestCountries("philip")[0].code, "PH");
});

check("an empty query returns nothing, and the limit is honoured", () => {
  assert.deepEqual(suggestCountries(""), []);
  assert.deepEqual(suggestCountries("   "), []);
  assert.ok(suggestCountries("a", 3).length <= 3);
  assert.deepEqual(suggestCountries("zzzzzz"), []);
});

console.log(`\n${passed} checks passed.`);
