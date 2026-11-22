import assert from "node:assert/strict";
import {
  shouldClearSessionForUnauthorized,
  shouldClearStudentSessionOn401,
} from "./session";

assert.equal(
  shouldClearSessionForUnauthorized(undefined, "tok-student"),
  false,
  "no bearer on request → do not clear"
);

assert.equal(
  shouldClearSessionForUnauthorized("tok-admin", null),
  false,
  "no current token → already cleared / logged out"
);

assert.equal(
  shouldClearSessionForUnauthorized("tok-admin", "tok-student"),
  false,
  "stale Admin 401 must not wipe a newer Student session"
);

assert.equal(
  shouldClearSessionForUnauthorized("tok-student", "tok-parent"),
  false,
  "stale Student 401 must not wipe a newer Parent session"
);

assert.equal(
  shouldClearSessionForUnauthorized("tok-student", "tok-student"),
  true,
  "matching bearer 401 → clear current session"
);

assert.equal(
  shouldClearStudentSessionOn401("/devices/register", undefined),
  false,
  "Parent-only devices/register must not clear Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/student/auth/me", undefined),
  true,
  "Student /me 401 clears Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/learning/levels", "SESSION_REVOKED"),
  true,
  "SESSION_REVOKED clears Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/learning/progress/x", undefined),
  false,
  "Parent-only progress 401 must not clear Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/challenges/overview", undefined),
  false,
  "Parent-only challenges 401 must not clear Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/auth/me", undefined),
  false,
  "User /auth/me 401 must not clear Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/subscriptions/me", undefined),
  false,
  "Parent subscription 401 must not clear Student"
);
assert.equal(
  shouldClearStudentSessionOn401("/student/auth/login", "SESSION_REVOKED"),
  true,
  "SESSION_REVOKED on student auth path clears"
);

console.log("session.test.ts: ok");
