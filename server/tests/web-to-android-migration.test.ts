import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Contract checks for Chrome/Web → Android migration (no silent device overwrite).
 * Full DB scenarios need DATABASE_URL + isolated fixtures (not run against prod).
 */

const root = join(process.cwd());
const sessionService = readFileSync(
  join(root, "src/student-auth/student-session.service.ts"),
  "utf8"
);
const deviceService = readFileSync(
  join(root, "src/devices/device.service.ts"),
  "utf8"
);
const devicesScreen = readFileSync(
  join(root, "../apps/mobile/app/devices.tsx"),
  "utf8"
);
const studentLogin = readFileSync(
  join(root, "../apps/mobile/app/student-login.tsx"),
  "utf8"
);
const authErrors = readFileSync(
  join(root, "../apps/mobile/services/auth-errors.ts"),
  "utf8"
);

// No silent latest-login-wins takeover
assert.doesNotMatch(sessionService, /latest-login-wins device takeover/);
assert.match(sessionService, /transferRequired:\s*true/);
assert.match(sessionService, /DEVICE_ALREADY_REGISTERED/);
assert.match(sessionService, /isNativeLearningPlatform/);
assert.match(sessionService, /leave StudentDevice untouched/);

// Authorized transfer + session revoke still present
assert.match(deviceService, /export async function transferStudentDevice/);
assert.match(deviceService, /DEVICE_TRANSFER/);
assert.match(deviceService, /sessionVersion: \{ increment: 1 \}/);
assert.match(deviceService, /Move to this phone/);

// Parent UX points Chrome → Android
assert.match(devicesScreen, /Move Chrome → this phone/);
assert.match(devicesScreen, /Google Play app becomes the[\s\S]*learning device/);
assert.match(deviceService, /Ask a parent to open Device management/);

// Web must not hardcode platform android on student login
assert.doesNotMatch(
  studentLogin,
  /platform:\s*"android"/
);
assert.match(studentLogin, /platform:\s*Platform\.OS/);

assert.match(authErrors, /DEVICE_ALREADY_REGISTERED/);
assert.match(authErrors, /STUDENT_DEVICE_TRANSFER_REQUIRED/);

console.log("web-to-android-migration.test.ts: ok");
