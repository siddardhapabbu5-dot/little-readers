/**
 * Priority tests for Grade 2 B2 image resolution (no RN Image / network).
 * Run: node --experimental-strip-types ./services/grade2-b2-resolve.test.ts
 */
import assert from "node:assert/strict";
import d1 from "../data/pilot-batch-d1.json" with { type: "json" };
import d2 from "../data/pilot-batch-d2.json" with { type: "json" };
import accepted from "../data/grade2-accepted-images.json" with { type: "json" };
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const localSrc = fs.readFileSync(
  path.join(root, "data/grade2-local-images.ts"),
  "utf8"
);
const local140 = new Set(
  [...localSrc.matchAll(/"(cmw[a-z0-9]+)":\s*require\(/g)].map((m) => m[1])
);

function kind(wordId: string): string {
  if ((d1 as { byWordId: Record<string, string> }).byWordId[wordId]) return "d1";
  if ((d2 as { byWordId: Record<string, string> }).byWordId[wordId]) return "d2";
  if (local140.has(wordId)) return "local140";
  if ((accepted as { byWordId: Record<string, string> }).byWordId[wordId])
    return "accepted910";
  return "none";
}

const d1Id = Object.keys((d1 as { byWordId: Record<string, string> }).byWordId)[0];
const d2Id = Object.keys((d2 as { byWordId: Record<string, string> }).byWordId)[0];
const aId = Object.keys(
  (accepted as { byWordId: Record<string, string> }).byWordId
)[0];
const lId = [...local140][0];

assert.equal(kind(d1Id), "d1");
assert.equal(kind(d2Id), "d2");
assert.equal(kind(lId), "local140");
assert.equal(kind(aId), "accepted910");
assert.equal(Object.keys((d1 as { byWordId: Record<string, string> }).byWordId).length, 750);
assert.equal(Object.keys((d2 as { byWordId: Record<string, string> }).byWordId).length, 30);
assert.equal(
  Object.keys((accepted as { byWordId: Record<string, string> }).byWordId).length,
  910
);
assert.equal(local140.size, 140);
assert.equal(local140.size + 910 + 30, 1080);

// No silent cross-map: a 910 id must not resolve as d2/local
assert.equal(kind(aId), "accepted910");
assert.ok(!local140.has(aId));
assert.ok(
  !(d2 as { byWordId: Record<string, string> }).byWordId[aId]
);

console.log("grade2-b2-resolve.test.ts: PASS");
