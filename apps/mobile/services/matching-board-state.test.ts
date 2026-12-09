import assert from "node:assert/strict";
import {
  matchingRowMetrics,
  progressAfterCorrectMatch,
  resolveTileTap,
  type BoardTile,
} from "./matching-board-state";

const wordA: BoardTile = { id: "w-a", kind: "word", wordId: "a" };
const wordB: BoardTile = { id: "w-b", kind: "word", wordId: "b" };
const picA: BoardTile = { id: "e-a", kind: "emoji", wordId: "a" };
const picB: BoardTile = { id: "e-b", kind: "emoji", wordId: "b" };

// NV-02 selection / deselection / switch
assert.equal(
  resolveTileTap({
    saving: false,
    hasResults: false,
    matched: new Set(),
    selected: null,
    tile: wordA,
  }).type,
  "select"
);
assert.equal(
  resolveTileTap({
    saving: false,
    hasResults: false,
    matched: new Set(),
    selected: wordA,
    tile: wordA,
  }).type,
  "deselect"
);
assert.equal(
  resolveTileTap({
    saving: false,
    hasResults: false,
    matched: new Set(),
    selected: wordA,
    tile: wordB,
  }).type,
  "switch"
);

// Correct / incorrect evaluate
const ok = resolveTileTap({
  saving: false,
  hasResults: false,
  matched: new Set(),
  selected: wordA,
  tile: picA,
});
assert.equal(ok.type, "evaluate");
if (ok.type === "evaluate") assert.equal(ok.ok, true);

const bad = resolveTileTap({
  saving: false,
  hasResults: false,
  matched: new Set(),
  selected: wordA,
  tile: picB,
});
assert.equal(bad.type, "evaluate");
if (bad.type === "evaluate") assert.equal(bad.ok, false);

// Matched tiles ignored
assert.equal(
  resolveTileTap({
    saving: false,
    hasResults: false,
    matched: new Set(["a"]),
    selected: null,
    tile: wordA,
  }).type,
  "ignore"
);

// NV-03 progress binding values (ProgressBar value/max + label)
const p0 = progressAfterCorrectMatch(0, 6);
assert.deepEqual(p0, { value: 1, max: 6, label: "1/6", complete: false });
const p5 = progressAfterCorrectMatch(5, 6);
assert.equal(p5.complete, true);
assert.equal(p5.label, "6/6");

// Responsive row metrics (F06 / matching widths)
for (const [w, h] of [
  [360, 640],
  [375, 812],
  [393, 851],
  [412, 915],
] as const) {
  const m = matchingRowMetrics(w, h);
  assert.ok(m.rowHeight >= 84 && m.rowHeight <= 112, `rowHeight ${w}x${h}`);
  assert.ok(m.visualSize >= 56 && m.visualSize <= 88);
  assert.ok(m.cardWidth > 0);
}

console.log("matching-board-state.test.ts: ok");
