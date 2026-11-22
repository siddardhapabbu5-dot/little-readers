# Learn Wise VC39 — Error Fix Report

**Date:** 2026-11-21 (IST)  
**Baseline:** VC39 Student UI/nav **PASS** on Samsung S24  
**Register:** `docs/LEARNWISE_VC39_REMAINING_ERROR_REGISTER.md`  
**Readiness:** `docs/LEARNWISE_VC39_QA_DEPLOYMENT_READINESS.md`  
**Mode:** Source + automated tests only. No production deploy, no APK, no DB edits, no Parent Email+Password / PIN changes, no commit/push.

---

## Latest pass (remaining QA prep)

### E-VC39-06 — Rewards Challenge World residual — **FIXED**

- `rewards.tsx`: Challenge World Pressable only when `role !== "STUDENT"`.
- `ChallengePointsEarned.tsx`: Students see points copy; no navigate to `/challenge-world`.
- Helper `canOpenChallengeWorld` + `challenge-world-visibility.test.ts` asserts Home/Games/Rewards/CW gates for Student vs Parent.

### Student-JWT integration — **PASS 10/10**

New `server/tests/student-learning-jwt.test.ts` covers lessons, lesson-by-id, level-1, certificates, invalid token, Parent-only protection, Parent cert read.

### PAY-DEF-01 — **FIXED**

`dual-payment.test.ts` `mk` payload: added `level: "LEVEL_1"` only.  
`npx vitest run tests/dual-payment.test.ts` → **12/12 PASS**. No payment/seat/plan code changes.

---

## Prior source fixes (still pending deploy/APK)

See earlier sections in git history / register: learning.routes actor helpers; Home/Rewards aggregation; CW Home/Games; Device hide; deep-link guards; resume policy.

---

## Verification evidence (executed)

| Suite | Result |
|-------|--------|
| Mobile session / stats / CW visibility / avatar / self-pay routing / subscription-entry / auth-errors | **PASS** |
| `student-learning-jwt.test.ts` | **10/10 PASS** |
| `dual-payment.test.ts` | **12/12 PASS** |
| `parent-gate-pin.test.ts` | **2/2 PASS** |
| `grade-access` + `content-grade-gate` + student-jwt combined | **32/32 PASS** |
| `auth.test.ts` (Parent email+password login path) | **8/8 PASS** |

---

## Not claimed FIXED via device/production

On-device Home stats, Rewards CW hide, resume, live API lessons — require approved deploy + QA APK.
