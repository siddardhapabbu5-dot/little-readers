import assert from "node:assert/strict";
import { ADMIN_LOGIN_PATH } from "./admin-login-path";
import {
  loginHrefForRole,
  loginHrefFromIntent,
  resolveLoginHrefParts,
} from "./login-href";

assert.equal(loginHrefFromIntent(null), "/login");
assert.equal(loginHrefFromIntent({ mode: "parent" }), "/login");
assert.equal(loginHrefFromIntent({ mode: "admin" }), ADMIN_LOGIN_PATH);
assert.equal(loginHrefFromIntent({ mode: "student" }), "/login?mode=student");
assert.equal(
  loginHrefFromIntent({
    mode: "student",
    studentLoginId: "KHEZLE2014",
    passwordUpdated: true,
  }),
  "/login?mode=student&passwordUpdated=1&studentLoginId=KHEZLE2014"
);
assert.equal(loginHrefForRole("STUDENT"), "/login?mode=student");
assert.equal(loginHrefForRole("PARENT"), "/login");
assert.equal(loginHrefForRole("ADMIN"), "/login");
assert.equal(loginHrefForRole("SUPER_ADMIN"), "/login");
assert.equal(loginHrefForRole(null), "/login");

// DEF-02 resolution order
assert.equal(
  resolveLoginHrefParts({
    intent: { mode: "student", passwordUpdated: true, studentLoginId: "VC40S24QA01" },
    lastRole: null,
    lastMode: "parent",
  }),
  "/login?mode=student&passwordUpdated=1&studentLoginId=VC40S24QA01"
);
assert.equal(
  resolveLoginHrefParts({ intent: null, lastRole: "STUDENT", lastMode: "parent" }),
  "/login?mode=student"
);
assert.equal(
  resolveLoginHrefParts({ intent: null, lastRole: null, lastMode: "student" }),
  "/login?mode=student"
);
assert.equal(
  resolveLoginHrefParts({ intent: null, lastRole: "PARENT", lastMode: "parent" }),
  "/login"
);
assert.equal(
  resolveLoginHrefParts({ intent: null, lastRole: null, lastMode: null }),
  "/login"
);
assert.equal(
  resolveLoginHrefParts({ intent: { mode: "admin" }, lastRole: null, lastMode: "parent" }),
  ADMIN_LOGIN_PATH
);
// Prior Admin session must not hijack public /app → Student/Parent login
assert.equal(
  resolveLoginHrefParts({ intent: null, lastRole: "ADMIN", lastMode: "parent" }),
  "/login"
);
assert.equal(
  resolveLoginHrefParts({ intent: null, lastRole: null, lastMode: "admin" }),
  "/login"
);

console.log("login-intent.test.ts: ok");
