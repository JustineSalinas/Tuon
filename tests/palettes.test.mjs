/**
 * Colour palettes.
 *
 * `readPalette` is the only thing standing between a hand-edited localStorage
 * string and `data-palette` on <html>. And a palette that appears in the
 * picker without a matching override in globals.css would do nothing when
 * chosen, which looks like a broken button, so the CSS is checked against the
 * list rather than trusting two files to stay in step.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { DEFAULT_PALETTE, PALETTES, readPalette } from "../src/lib/theme/palettes.ts";

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

console.log("\nPalettes");

check("ids are unique and each has a label, hint and real hex swatch", () => {
  const ids = new Set();
  for (const p of PALETTES) {
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`);
    ids.add(p.id);
    assert.ok(p.label && p.hint, p.id);
    assert.match(p.swatch, /^#[0-9A-Fa-f]{6}$/, p.id);
  }
});

check("the default is one of the palettes", () => {
  assert.ok(PALETTES.some((p) => p.id === DEFAULT_PALETTE));
});

check("readPalette accepts known ids and falls back for anything else", () => {
  for (const p of PALETTES) assert.equal(readPalette(p.id), p.id);
  for (const bad of ["", "neon", "Indigo", null, undefined, 3, {}, "indigo "]) {
    assert.equal(readPalette(bad), DEFAULT_PALETTE, String(bad));
  }
});

check("every non-default palette has a light and a dark override in globals.css", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  for (const { id } of PALETTES) {
    if (id === DEFAULT_PALETTE) continue;
    assert.ok(css.includes(`[data-palette="${id}"] {`), `no light override for ${id}`);
    assert.ok(css.includes(`.dark[data-palette="${id}"] {`), `no dark override for ${id}`);
  }
});

console.log(`\n${passed} checks passed.`);
