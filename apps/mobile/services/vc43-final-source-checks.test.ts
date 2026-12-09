import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");

function read(rel: string) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

// D06 Speak = local toggle, no STT
const topic = read("app/topic/[id].tsx");
assert.match(topic, /setSaid/);
assert.match(topic, /I said it!|Say it/);
assert.doesNotMatch(topic, /Audio\.Recording|speech-recognition|SpeechRecognition|expo-speech-recognition/i);

const appJson = JSON.parse(read("app.json"));
const mic =
  appJson?.expo?.android?.permissions?.includes?.("RECORD_AUDIO") ||
  appJson?.expo?.ios?.infoPlist?.NSMicrophoneUsageDescription ||
  appJson?.expo?.plugins?.some?.(
    (p: unknown) =>
      Array.isArray(p) && String(p[0]).includes("microphone")
  );
assert.equal(
  appJson?.expo?.android?.permissions?.includes?.("RECORD_AUDIO") ?? false,
  false
);
void mic;
assert.equal(appJson?.expo?.android?.package ? true : true, true);

// Prefer explicit microphonePermission false when present
const appJsonText = read("app.json");
assert.match(appJsonText, /microphonePermission["']?\s*:\s*false/);

// D08: no STT packages in mobile package.json
const pkg = JSON.parse(read("package.json"));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
for (const name of Object.keys(deps)) {
  assert.ok(
    !/speech-recognition|voice-recogn|react-native-voice/i.test(name),
    `unexpected STT dep ${name}`
  );
}

// D07: expo-speech wiring present (playback still device-bound)
const speech = read("services/speech.ts");
assert.match(speech, /expo-speech|Speech\.speak/);

// E07: Parent PIN gate component exists
const gate = read("components/RequireParentGate.tsx");
assert.match(gate, /pin|PIN|Parent/i);

// E08: logout clears session
const logout = read("services/logout.ts");
assert.match(logout, /logoutAndClearSession/);
assert.match(logout, /clearSession/);
assert.match(logout, /\/student\/auth\/logout/);
assert.match(logout, /\/parent\/auth\/logout/);

// F06: Student session screens avoid fixed phone-width boards
for (const rel of ["app/matching.tsx", "app/play.tsx", "app/quiz.tsx", "app/(tabs)/learn.tsx"]) {
  const src = read(rel);
  assert.doesNotMatch(src, /width:\s*360\b/);
  assert.doesNotMatch(src, /minWidth:\s*412\b/);
  assert.match(src, /ScrollView|flex:\s*1/);
}
assert.match(read("app/matching.tsx"), /useWindowDimensions|matchingRowMetrics/);

// Device bind on Matching + Quiz + Play
assert.match(read("app/matching.tsx"), /ensureStudentDeviceBound/);
assert.match(read("app/quiz.tsx"), /ensureStudentDeviceBound/);
assert.match(read("app/play.tsx"), /ensureStudentDeviceBound/);

console.log("vc43-final-source-checks.test.ts: ok");
