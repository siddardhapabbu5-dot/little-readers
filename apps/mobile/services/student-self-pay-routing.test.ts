/**
 * Source-level checks for Student self-pay routing (no RN runtime).
 * Run: node services/student-self-pay-routing.test.ts  (from apps/mobile)
 */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.join(__dirname, "..");
const login = fs.readFileSync(path.join(root, "app", "login.tsx"), "utf8");
const studentLogin = fs.readFileSync(path.join(root, "app", "student-login.tsx"), "utf8");
const sub = fs.readFileSync(path.join(root, "app", "subscription.tsx"), "utf8");
const agree = fs.readFileSync(path.join(root, "app", "agreements.tsx"), "utf8");
const receipt = fs.readFileSync(path.join(root, "app", "receipt", "[id].tsx"), "utf8");

assert.match(login, /hasLearningSeat/);
assert.match(login, /\/subscription/);
assert.match(studentLogin, /hasLearningSeat/);
assert.match(studentLogin, /\/subscription/);

assert.match(sub, /\/student\/payments\/access/);
assert.match(sub, /\/student\/payments\/plans/);
assert.doesNotMatch(
  sub.slice(sub.indexOf("function StudentSubscriptionSafeView")),
  /Ask your parent to manage your subscription/
);

assert.match(agree, /isStudent/);
assert.match(agree, /\/student\/payments\/agreements/);
assert.match(agree, /paymentsBase.*\/student\/payments|"\/student\/payments"/);
assert.match(agree, /\$\{paymentsBase\}\/orders/);
assert.match(agree, /RequireParentGate/);

assert.match(receipt, /\/student\/payments\/\$\{id\}\/receipt/);
assert.match(receipt, /Go to Home/);

console.log("student-self-pay-routing.test.ts: PASS");
