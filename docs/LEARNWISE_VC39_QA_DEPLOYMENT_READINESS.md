# Learn Wise VC39 — QA / Deployment Readiness

**Date:** 2026-11-21 (IST)  
**Baseline device report:** `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` (Student UI/nav **PASS** on S24)  
**Stop line:** Source fixes + automated tests + documentation only. **No** backend deploy, APK build/install, commit, or push without explicit approval.

---

## 1. Fixes completed (this pass)

| ID | Fix | Status |
|----|-----|--------|
| **E-VC39-06** | Rewards Challenge World row hidden for `STUDENT`; play-result CW link non-navigating for Student; visibility helper + regression test | **FIXED** (source + unit) |
| Prior E-VC39-01…05, 07…10 | Actor helpers, Home/Rewards stats, CW gates on Home/Games, Device hide, deep-link guards, resume policy | **FIXED** in source (prior pass); Student JWT **INT now PASS** for 01–03 |
| **PAY-DEF-01** | Dual-payment `mk` payload adds `level: "LEVEL_1"` (test only) | **FIXED** (suite evidence) |

---

## 2. Tests executed and exact results

### Mobile unit

| Suite | Result |
|-------|--------|
| `session.test.ts` | **PASS** |
| `student-home-stats.test.ts` | **PASS** |
| `challenge-world-visibility.test.ts` | **PASS** |
| `avatar-auth.test.ts` | **PASS** |
| `student-self-pay-routing.test.ts` | **PASS** |
| `subscription-entry.test.ts` | **PASS** |
| `auth-errors.test.ts` | **PASS** |

### Server integration / Vitest

| Suite | Result |
|-------|--------|
| `student-learning-jwt.test.ts` | **10/10 PASS** |
| `dual-payment.test.ts` | **12/12 PASS** (incl. former PAY-DEF-01 case) |
| `parent-gate-pin.test.ts` | **2/2 PASS** |
| `content-grade-gate.test.ts` | **PASS** (all cases in run) |
| `grade-access.test.ts` | **PASS** (all cases in run) |
| `auth.test.ts` | **8/8 PASS** (includes Parent email+password login) |
| Combined pin+grade+student-jwt run | **32/32 PASS** |
| Combined dual-payment+auth+… earlier batch | **52/52 PASS** |

### Student-JWT integration (detail)

| Check | Result |
|-------|--------|
| Lessons own child | **200** (not 500) |
| Lessons foreign child | **403** |
| Lesson by id | **404/200** (not 500) |
| Level-1 own | **200** |
| Level-1 foreign | **403** |
| Certificate own | **200** |
| Certificate foreign | **404** |
| Invalid bearer | **401** |
| Parent-only progress / challenges | **401** |
| Parent still reads cert | **200** |

---

## 3. Tests not executed

| Area | Why |
|------|-----|
| Full S24 re-walk of VC39 board | Baseline already PASS; delta only after next APK |
| On-device Home Stars/Words after aggregation | Needs QA APK |
| On-device Rewards without Challenge World | Needs QA APK |
| On-device resume after `checkParentSessionAlive` change | Needs QA APK |
| Live production API Student lessons/certs | **Backend not deployed** |
| Live Parent Email+Password / PIN on phone | Needs QA APK; PIN suite automated only |
| Cashfree live / production payment keys | Forbidden / not required |
| Full `server` Vitest entire repo | Targeted suites only (see executed list) |

---

## 4. Remaining defects / risks

| Item | Status |
|------|--------|
| Production/device verification of source fixes | **OPEN** until deploy + APK |
| Daily Goal “words today” for Students | Risk — no student daily API (R-01) |
| Student achievements list | Risk — Parent progress API still required for full badges |
| Latest-login-wins session revoke | By design |

**No OPEN PAY-DEF-01** after test fix.

---

## 5. Files changed (this pass + prior VC39 fix set)

### This pass
- `apps/mobile/app/(tabs)/rewards.tsx`
- `apps/mobile/components/ChallengePointsEarned.tsx`
- `apps/mobile/services/challenge-world-visibility.ts`
- `apps/mobile/services/challenge-world-visibility.test.ts`
- `server/tests/dual-payment.test.ts` (payload only)
- `server/tests/student-learning-jwt.test.ts` (new)
- Docs listed below

### Prior source fix set (still pending deploy/APK)
- `server/src/learning/learning.routes.ts`
- `apps/mobile/app/(tabs)/home.tsx`, `learn.tsx`, `games.tsx`, `rewards.tsx`
- `apps/mobile/app/challenge-world.tsx`, `rewards-all.tsx`, `learning-history.tsx`, `category-play.tsx`
- `apps/mobile/services/api.ts`, `session.test.ts`, `student-home-stats.test.ts`

---

## 6. Backend deployment requirements (awaiting approval)

**Ready for approval: YES** (automated Student JWT learning tests green).

Deploy package should include at minimum:
- `server/src/learning/learning.routes.ts` (Student actor helpers)

Pre-deploy:
1. Explicit owner approval  
2. Re-run `npx vitest run tests/student-learning-jwt.test.ts tests/content-grade-gate.test.ts tests/grade-access.test.ts`  
3. Staging smoke B1–B7 from `LEARNWISE_NEXT_VERIFICATION_PLAN.md`  
4. Rollback artifact ready  

Do **not** deploy payment config, plan prices, or Grade unlock changes.

---

## 7. Android QA APK requirements (awaiting approval)

**Ready for approval: YES** (source + unit gates for CW/stats complete).

When approved:
1. Build production-signed APK with mobile fix set (increment `versionCode` past 39).  
2. Record SHA-256 + signing cert continuity.  
3. Install on Samsung S24 `RZCX42381TM` for QA only — **not** student distribution.  
4. Run delta matrix D1–D7 (Home stats, CW visibility, Learn device hide, resume, Parent Email+Password, Parent PIN, Grade locks).  
5. Do **not** re-run full VC39 Listen/Spell/Match It board unless a delta fails.

---

## 8. Samsung S24 verification steps (delta)

1. Confirm installed `versionCode` / SHA.  
2. Student login SIWIAINA → Home: Stars/Words reflect category progress.  
3. Home / Games / Rewards: **no** Challenge World entry; CW deep link shows Parent-managed message.  
4. Learn: no Device/transfer; lessons do not 500 (API must be deployed).  
5. Background → foreground / force-stop: session restores.  
6. Parent Email+Password login smoke.  
7. Parent PIN set/verify smoke (unchanged chart).  
8. Grade 1 OK; Grades 2–4 still locked.

---

## 9. Approvals still required

| Gate | Ready to request? |
|------|-------------------|
| Backend deploy of learning.routes Student actors | **Yes** |
| QA APK build + S24 install | **Yes** |
| Commit / push | **No** until owner asks |
| Student distribution / Play upload | **No** |
| Production DB / password resets | **No** |

---

## 10. Blockers

None for **requesting** deploy/APK approval.  
Blockers for claiming production-complete: deploy not done; APK not built; on-device delta not run.
