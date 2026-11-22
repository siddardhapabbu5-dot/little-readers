import assert from "node:assert/strict";
import {
  audioFileSlug,
  expectedGrade1AudioPath,
  isLegacyPlaceholderAudioUrl,
  isUsableRecordedAudioUrl,
  mediaOriginFromApiUrl,
  resolvePlayableAudioUrl,
} from "./word-audio-url";
import { playWordWithFallback } from "./word-audio-playback";

async function main() {
  assert.equal(audioFileSlug("Cat"), "cat");
  assert.equal(audioFileSlug("ice cream"), "ice-cream");
  assert.equal(audioFileSlug("mother's"), "mothers");
  assert.equal(expectedGrade1AudioPath("animals", "cat"), "grade1/animals/cat.mp3");

  assert.equal(
    mediaOriginFromApiUrl("https://api.siwiapp.shop/api"),
    "https://api.siwiapp.shop"
  );
  assert.equal(
    mediaOriginFromApiUrl("http://192.168.1.230:4100/api"),
    "http://192.168.1.230:4100"
  );

  assert.equal(isLegacyPlaceholderAudioUrl("/assets/audio/level1/cat.mp3"), true);
  assert.equal(
    isLegacyPlaceholderAudioUrl(
      "http://127.0.0.1:4100/media/vocab/audio/cmw8uf4jt01fyhtosevzht35s.mp3"
    ),
    true
  );
  assert.equal(isUsableRecordedAudioUrl("/assets/audio/level1/cat.mp3"), false);
  assert.equal(isUsableRecordedAudioUrl(null), false);
  assert.equal(isUsableRecordedAudioUrl(""), false);
  assert.equal(isUsableRecordedAudioUrl("/media/vocab/grade1/animals/cat.mp3"), true);

  const api = "https://api.siwiapp.shop/api";
  assert.equal(
    resolvePlayableAudioUrl("/media/vocab/grade1/animals/cat.mp3", api),
    "https://api.siwiapp.shop/media/vocab/grade1/animals/cat.mp3"
  );
  assert.equal(
    resolvePlayableAudioUrl("https://cdn.example/a.mp3", api),
    "https://cdn.example/a.mp3"
  );
  assert.equal(resolvePlayableAudioUrl("/assets/audio/level1/cat.mp3", api), null);
  assert.equal(resolvePlayableAudioUrl(null, api), null);

  assert.equal(
    await playWordWithFallback({
      text: "cat",
      audioUrl: "/media/vocab/grade1/animals/cat.mp3",
      apiUrl: api,
      playRecorded: async (uri) => {
        assert.match(uri, /\/media\/vocab\/grade1\/animals\/cat\.mp3$/);
        return true;
      },
      playTts: async () => {
        throw new Error("should not TTS");
      },
    }),
    "recorded"
  );

  assert.equal(
    await playWordWithFallback({
      text: "dog",
      audioUrl: null,
      apiUrl: api,
      playRecorded: async () => {
        throw new Error("should not play recorded");
      },
      playTts: async () => undefined,
    }),
    "tts"
  );

  assert.equal(
    await playWordWithFallback({
      text: "bird",
      audioUrl: "/assets/audio/level1/bird.mp3",
      apiUrl: api,
      playRecorded: async () => {
        throw new Error("should not play legacy");
      },
      playTts: async () => undefined,
    }),
    "tts"
  );

  assert.equal(
    await playWordWithFallback({
      text: "fish",
      audioUrl: "/media/vocab/grade1/animals/fish.mp3",
      apiUrl: api,
      playRecorded: async () => false,
      playTts: async () => undefined,
    }),
    "tts"
  );

  let calls = 0;
  const playRecorded = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 5));
    return true;
  };
  const modes = await Promise.all([
    playWordWithFallback({
      text: "cow",
      audioUrl: "/media/vocab/grade1/animals/cow.mp3",
      apiUrl: api,
      playRecorded,
      playTts: async () => undefined,
    }),
    playWordWithFallback({
      text: "cow",
      audioUrl: "/media/vocab/grade1/animals/cow.mp3",
      apiUrl: api,
      playRecorded,
      playTts: async () => undefined,
    }),
  ]);
  assert.ok(calls >= 1);
  assert.ok(modes.every((m) => m === "recorded"));

  console.log("word-audio.test.ts: ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
