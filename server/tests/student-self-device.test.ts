import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Static contract checks for Architecture B student device bind.
 * Full DB integration remains in device-subscription.test.ts (needs DATABASE_URL).
 */

const root = join(process.cwd());
const deviceService = readFileSync(
  join(root, "src/devices/device.service.ts"),
  "utf8"
);
const studentRoutes = readFileSync(
  join(root, "src/student-auth/student-auth.routes.ts"),
  "utf8"
);
const learningService = readFileSync(
  join(root, "src/learning/learning.service.ts"),
  "utf8"
);
const learnTab = readFileSync(
  join(root, "../apps/mobile/app/(tabs)/learn.tsx"),
  "utf8"
);

assert.match(deviceService, /export async function ensureStudentSelfDevice/);
assert.match(deviceService, /Student self device registration/);
assert.match(
  deviceService,
  /Sign out and sign in again on this phone, then open Learn/
);
assert.match(deviceService, /DEVICE_REVOKED/);
assert.match(deviceService, /sessionVersion: \{ increment: 1 \}/);

assert.match(studentRoutes, /"\/register-device"/);
assert.match(studentRoutes, /ensureStudentSelfDevice/);

assert.match(learningService, /assertStudentSessionDevice/);
assert.match(learningService, /ensureStudentSelfDevice/);

assert.match(learnTab, /ensureStudentDeviceBound/);
assert.match(learnTab, /user\?\.role === "STUDENT"/);

const playScreen = readFileSync(join(root, "../apps/mobile/app/play.tsx"), "utf8");
assert.match(playScreen, /ensureStudentDeviceBound/);
assert.match(playScreen, /isDeviceRegistrationError/);

const studentDeviceHelper = readFileSync(
  join(root, "../apps/mobile/services/student-device.ts"),
  "utf8"
);
assert.match(studentDeviceHelper, /\/student\/auth\/register-device/);

console.log("student-self-device.test.ts: ok");
