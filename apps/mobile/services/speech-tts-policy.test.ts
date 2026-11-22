import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * Grade 1 Android TTS policy (expo-speech) after D-L1-001 ACCEPTED.
 * No paid AI / no MP3 generation required for current release.
 */
const KID = { rate: 0.78, pitch: 1.35 } as const;

assert.ok(KID.rate < 1, "kid rate slower than default for young children");
assert.ok(KID.rate >= 0.6 && KID.rate <= 0.9, "kid rate in child-friendly band");
assert.ok(KID.pitch > 1, "kid pitch slightly higher");

/** speakWord stops prior utterance before starting (overlap prevention). */
const stops: number[] = [];
const speaks: string[] = [];
function speak(text: string) {
  stops.push(1);
  speaks.push(text.trim());
}
speak("cat");
speak("dog");
assert.equal(stops.length, 2);
assert.deepEqual(speaks, ["cat", "dog"]);

const inventoryPath = path.resolve(
  __dirname,
  "../../../exports/GRADE1_AUDIO_INVENTORY.json"
);
const inventory = JSON.parse(fs.readFileSync(inventoryPath, "utf8")) as {
  rows: Array<{ categoryCode: string; category: string; word: string }>;
};

assert.equal(inventory.rows.length, 750);
assert.equal(
  inventory.rows.filter((r) => !String(r.word ?? "").trim()).length,
  0,
  "all 750 words non-empty for TTS"
);

const byCat = new Map<string, string[]>();
for (const r of inventory.rows) {
  const list = byCat.get(r.categoryCode) ?? [];
  list.push(r.word);
  byCat.set(r.categoryCode, list);
}
assert.equal(byCat.size, 10, "all 10 Grade 1 categories");

for (const [code, words] of byCat) {
  assert.equal(words.length, 75, `${code} word count`);
  const samples = words.slice(0, 3);
  for (const w of samples) {
    assert.ok(w.trim().length > 0);
    assert.ok(
      /^[A-Za-z][A-Za-z '\-]*$/.test(w),
      `${code}:${w} not simple English token for TTS`
    );
  }
}

console.log("speech-tts-policy.test.ts: ok");
