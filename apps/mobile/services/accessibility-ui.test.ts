import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname ?? __dirname, "..");
const ui = readFileSync(join(root, "components/ui.tsx"), "utf8");
const kids = readFileSync(join(root, "components/kids.tsx"), "utf8");

assert.match(ui, /export function PrimaryButton/, "PrimaryButton exists");
assert.match(
  ui,
  /accessibilityRole="button"[\s\S]*accessibilityLabel=\{label\}/,
  "PrimaryButton exposes role + label"
);
assert.match(ui, /maxFontSizeMultiplier=\{1\.35\}/, "PrimaryButton caps font scaling");

assert.match(
  ui,
  /export function SoftButton[\s\S]*accessibilityRole="button"[\s\S]*accessibilityLabel=\{label\}/,
  "SoftButton exposes role + label"
);

assert.match(
  kids,
  /export function KidsButton[\s\S]*accessibilityLabel=\{label\}/,
  "KidsButton exposes accessibilityLabel"
);

console.log("accessibility-ui.test.ts: ok");
