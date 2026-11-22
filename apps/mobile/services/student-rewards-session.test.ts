/**
 * DEF-03 / SP7-12 — Opening Rewards must not log out a Student.
 * Pure + source-contract regression (no live API, no device).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { shouldClearStudentSessionOn401 } from "./session";
import { canOpenChallengeWorld } from "./challenge-world-visibility";

const root = join(import.meta.dirname ?? __dirname, "..");
const home = readFileSync(join(root, "app/(tabs)/home.tsx"), "utf8");
const rewards = readFileSync(join(root, "app/(tabs)/rewards.tsx"), "utf8");
const tabBar = readFileSync(join(root, "components/AppTabBar.tsx"), "utf8");

// --- Session interceptor: Rewards progress 401 must not clear Student ---
assert.equal(
  shouldClearStudentSessionOn401("/learning/progress/child-1", undefined),
  false,
  "Rewards overview 401 must not clear Student session"
);
assert.equal(
  shouldClearStudentSessionOn401(
    "/learning/progress/child-1/daily-challenge",
    undefined
  ),
  false,
  "daily-challenge 401 must not clear Student session"
);
assert.equal(
  shouldClearStudentSessionOn401("/challenges/overview", undefined),
  false,
  "Parent-only Challenge World 401 must not clear Student session"
);
assert.equal(
  shouldClearStudentSessionOn401("/student/auth/me", undefined),
  true,
  "Dead Student /me 401 still clears (AuthGate path)"
);

// --- Role separation: Students never open Challenge World ---
assert.equal(canOpenChallengeWorld("STUDENT"), false);

// --- Home trophy for Student → Rewards (DEF-03 expected), not Challenge World ---
assert.match(
  home,
  /user\?\.role === "STUDENT"[\s\S]*?label="Rewards"[\s\S]*?router\.push\("\/\(tabs\)\/rewards"\)/,
  "Student Home trophy shortcut must open Rewards tab"
);
assert.match(
  home,
  /label="Challenge World"[\s\S]*?router\.push\("\/challenge-world"\)/,
  "Parent/Admin header trophy may still open Challenge World"
);
// Student branch must not push challenge-world from the Rewards trophy handler.
const studentTrophyBlock = home.match(
  /user\?\.role === "STUDENT"\s*\?[\s\S]*?:\s*undefined/
)?.[0];
assert.ok(studentTrophyBlock, "Student header trophy branch present");
assert.doesNotMatch(
  studentTrophyBlock,
  /challenge-world/,
  "Student trophy handler must not navigate to Challenge World"
);

// --- Feature tiles that open Rewards ---
assert.match(
  home,
  /title="My Rewards"[\s\S]*?router\.push\("\/\(tabs\)\/rewards"\)/,
  "My Rewards tile opens Rewards"
);
assert.match(
  home,
  /title="Certificates"[\s\S]*?router\.push\("\/\(tabs\)\/rewards"\)/,
  "Certificates tile opens Rewards"
);

// --- Rewards tab: Student-safe progress fetch only (no challenges API) ---
assert.match(
  rewards,
  /\/learning\/progress\/\$\{child\.id\}/,
  "Rewards loads progress overview"
);
assert.doesNotMatch(
  rewards,
  /apiRequest[^;]*\/challenges\//,
  "Rewards must not call Parent-only /challenges/* on load"
);

// --- Bottom nav trophy icon is the Rewards tab ---
assert.match(tabBar, /rewards:\s*"🏆"/, "Tab bar Rewards icon is trophy");

console.log("student-rewards-session.test.ts: ok");
