# Learn Wise — Next Verification Plan (Post–VC39 Source Fixes)

**Date:** 2026-11-21 (IST)  
**Baseline (do not re-run end-to-end unnecessarily):**  
`docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` — Student UI/nav **READY / PASS** on Samsung S24 (`RZCX42381TM`).  
**Source fix set:** `docs/LEARNWISE_VC39_ERROR_FIX_REPORT.md`  
**Error register:** `docs/LEARNWISE_VC39_REMAINING_ERROR_REGISTER.md`  
**PAY-DEF-01:** `docs/LEARNWISE_PAY_DEF_01_ROOT_CAUSE_REVIEW.md` (**OPEN**, investigation only)

---

## 1. Evidence review — 10 reported fixes

Legend: **CODE** = present in tree · **UNIT** = automated unit evidence · **INT** = Student-JWT integration test · **DEVICE** = on-device after next APK/API · **GAP** = incomplete or missing

| ID | Claim | CODE | UNIT | INT (Student JWT) | DEVICE | Verdict |
|----|-------|:----:|:----:|:-----------------:|:------:|---------|
| E-VC39-01 | Lessons use `actorParentId` / `actorChildId` | Yes | Parent learning Vitest PASS | **Missing** | Untested | **Partial** — code OK; needs Student JWT API test + deploy |
| E-VC39-02 | Certificates route Student-safe | Yes | Parent cert tests only | **Missing** | Untested | **Partial** |
| E-VC39-03 | Level-1 route Student-safe | Yes | Parent level-1 Vitest PASS | **Missing** | Untested | **Partial** |
| E-VC39-04 | Home Stars/Words from categories | Yes | `student-home-stats.test.ts` PASS | N/A (client) | Untested | **Partial** — unit OK; needs APK |
| E-VC39-05 | Rewards summary aggregation | Yes | Same aggregation unit | N/A | Untested | **Partial** |
| E-VC39-06 | Challenge World hidden for Student | **Incomplete** | — | — | Untested | **Incomplete** — Home/Games/challenge-world gated; **Rewards tab still links Challenge World** when Student summary loads |
| E-VC39-07 | Learn Device/transfer hidden | Yes | — | N/A | Untested | **Partial** — code OK; APK confirm |
| E-VC39-08 | rewards-all / learning-history guard | Yes | session policy UNIT expanded | N/A | Untested | **Partial** |
| E-VC39-09 | category-play skips Parent progress | Yes | — | N/A | Untested | **Partial** |
| E-VC39-10 | Resume uses Student 401 policy | Yes | `session.test.ts` PASS | No AppState harness | Untested | **Partial** — unit OK; device resume smoke needed |

**Already verified (baseline — do not repeat full board):** Login, Home shell, Profile, Subscription, Learn→Animals→Listen/Spell/Match It, Back/Home/Continue, Games/Rewards shells, session restore on VC39 APK.

**Re-confirmed this review (no deploy):**  
`node --import tsx apps/mobile/services/session.test.ts` → PASS  
`node --import tsx apps/mobile/services/student-home-stats.test.ts` → PASS  

---

## 2. Missing tests / incomplete fixes

### Incomplete fix (source)

| Gap | Detail | Proposed follow-up (needs approval to edit) |
|-----|--------|-----------------------------------------------|
| **E-VC39-06 residual** | `apps/mobile/app/(tabs)/rewards.tsx` still has a Pressable → `/challenge-world` inside the Student data block | Hide/disable that row when `user.role === "STUDENT"` (same pattern as Home/Games) |

### Missing automated tests

| Gap | Needed coverage |
|-----|-----------------|
| Student JWT → `GET /learning/lessons?childId=` | 200 for own child; 403 for foreign childId |
| Student JWT → `GET /learning/lessons/:id` | 200 / 404 as appropriate |
| Student JWT → `GET /learning/certificates/:id` | 200 for own; 404 for other parent’s cert |
| Student JWT → `GET /learning/level-1/:childId` | 200 own; 403 foreign |
| `checkParentSessionAlive` decision table | Mock 401 + `SESSION_REVOKED` vs plain 401 vs network 0 |
| Client Challenge World visibility | Unit/string or component assert Rewards does not expose CW for STUDENT (after residual fix) |

Existing Parent-path suites (`grade-access`, `content-grade-gate`, `learning`, `activities-certificates`) **must keep passing** after backend deploy (Grade restrictions regression).

---

## 3. Controlled backend deployment plan (approval required)

**Do not deploy until explicitly approved.**

### Scope to deploy

| Include | Exclude |
|---------|---------|
| `server/src/learning/learning.routes.ts` Student actor helpers (lessons, lesson-by-id, certificates-by-id, level-1) | Payment services, plans, prices, Cashfree/Razorpay/Play config |
| Only if already on the same release train: other already-approved Student auth patches | Parent Email+Password / Parent PIN handlers |
| | Production DB migrations that change Grade 1 content or unlock Grades 2–4 |
| | Mass password resets |

### Pre-deploy checklist

1. Owner approval recorded (who / when / ticket).  
2. Local: `npx vitest run tests/content-grade-gate.test.ts tests/grade-access.test.ts tests/learning.test.ts` → PASS.  
3. Add and pass **new** Student-JWT learning tests listed above (or approve deferral).  
4. Staging/API smoke with throwaway Student JWT (no production password resets): lessons / level-1 / certificate.  
5. Rollback plan: previous server artifact + health check URL.  
6. No production Prisma data edits as part of deploy.

### Post-deploy API smoke (production — read-only auth, no DB writes beyond normal session)

| # | Call | Pass criteria |
|---|------|---------------|
| B1 | Student login (existing entitled test student) | 200, `principal: CHILD` |
| B2 | `GET /learning/levels/{level}/groups?childId=` | 200, categories present |
| B3 | `GET /learning/lessons?childId=` | **200** (not 500) |
| B4 | `GET /learning/level-1/{childId}` | **200** own child |
| B5 | `GET /learning/level-1/{otherChildId}` | **403** |
| B6 | Certificate id for own child (if any) | **200**; foreign → 404 |
| B7 | Grade 2+ catalog still locked for Grade-1-only seat | 402/403 as today |

---

## 4. Android verification plan (approval required for APK)

**Do not build/install/distribute APK until explicitly approved.**

### Build inputs (when approved)

- Include mobile source fixes: Home/Rewards aggregation, Challenge World gates (**after Rewards residual fix**), Learn Device hide, deep-link guards, resume policy.  
- Production signing cert continuity with VC39 (`6D:28:3C:94:…`).  
- Record `versionCode`, SHA-256, install on `RZCX42381TM` only for QA.

### On-device matrix (delta vs VC39 baseline)

| ID | Focus | Steps | Pass |
|----|-------|-------|------|
| D1 | Student Home Stars & Words | Login SIWIAINA → Home | Stars/Words **> 0** when category progress exists (e.g. Animals 10/75); not stuck at 0 while Continue shows progress |
| D2 | Challenge World visibility | Home, Games, Rewards | **No** Challenge World / Weekly / Leaderboard entry for Student; deep link shows Parent-managed message, **no Login bounce** |
| D3 | Lessons list | Learn tab | No crash; lessons empty-or-list without session clear (after API deploy) |
| D4 | Session + resume | Force-stop restore; background 30s → foreground | Stay on Home as AINA; no false “Session expired” |
| D5 | Parent Email + Password | Parent tab → known Parent account | Login succeeds; PIN chart **unchanged**; no Student chrome bleed |
| D6 | Parent PIN | Parent gated screen (subscription/devices as designed) | PIN prompt/behaviour **unchanged** vs prior Parent build |
| D7 | Grade restrictions | Entitled Grade 1 Student | Grade 1 playable; Grades 2–4 remain locked; no unlock |

**Skip (already PASS on VC39):** Full Listen/Spell/Match It path, Profile/Subscription chrome, bottom-nav destinations — spot-check only if a delta test fails.

### Device evidence to capture

- Screenshots: Home stats, Rewards (no CW), Learn (no Device button), Parent login tab, Grade lock.  
- `dumpsys` versionCode + APK SHA.  
- Short note if any Login bounce occurs (fail).

---

## 5. Required test inventory (this cycle)

### A. Student Home Stars and Words
- Unit: `student-home-stats.test.ts` (done)  
- Device D1 (pending APK)

### B. Student Challenge World visibility
- Code: Home/Games/challenge-world (done); **Rewards residual gap**  
- Device D2 (pending APK + residual fix)

### C. Student lessons and certificates
- Integration tests with Student JWT (**missing — add before/with deploy**)  
- API smoke B3/B6 after deploy  
- Device D3 after APK

### D. Student level-1 APIs
- Integration B4/B5 (**missing — add**)  
- Parent regression Vitest keep green

### E. Student session and resume
- `session.test.ts` expanded (done)  
- Device D4 resume smoke  
- Optional: unit-test wrapper around `checkParentSessionAlive` branches

### F. Parent Email + Password
- Device D5 only (no code change; do not redesign)

### G. Parent PIN
- Device D6 only (no code change; chart unchanged)

### H. Grade restrictions
- Vitest grade-access / content-grade-gate (keep)  
- Device D7  
- API B7

---

## 6. Approvals required before proceeding

| Gate | Needed for | Status |
|------|------------|--------|
| **A1** Approve residual E-VC39-06 Rewards Challenge World hide (source edit) | Complete Challenge World Student gate | **Awaiting approval** |
| **A2** Approve Student-JWT learning integration tests (add + run) | Close INT gaps for E-VC39-01/02/03 | **Awaiting approval** |
| **A3** Approve controlled **backend deploy** of learning.routes Student actor helpers | Make lessons/certs/level-1 live | **Awaiting approval** |
| **A4** Approve **APK build + S24 install** (QA only, not student distribution) | Device D1–D7 | **Awaiting approval** |
| **A5** PAY-DEF-01 disposition: fix test payload / waive / defer | Close or waive P2 | **Awaiting decision** (see PAY-DEF-01 review) |
| **A6** Commit / push | Persist source + docs | **Awaiting approval** (none done) |

---

## 7. What is verified vs untested (exact)

### Verified now
- VC39 Student UI/nav baseline on S24 (**PASS**).  
- Source presence of actor helpers and most Student UI gates.  
- Mobile session + home-stats unit tests **PASS**.  
- Parent learning Vitest suites **PASS** (pre-deploy regression).  
- PAY-DEF-01 root cause documented (test missing `level`; not a payment config bug).

### Untested / incomplete
- Student JWT integration tests for lessons / certificates / level-1.  
- Production/staging API behaviour of those routes post-fix (not deployed).  
- On-device Home Stars/Words after aggregation.  
- On-device Challenge World hide (and Rewards residual link).  
- On-device resume after `checkParentSessionAlive` change.  
- Parent Email+Password and Parent PIN smoke on the **next** APK.  
- PAY-DEF-01 still **OPEN** (no test file edit yet).

### Must not claim
- Do **not** claim the 10 fixes are fully production-verified.  
- Do **not** claim PAY-DEF-01 FIXED.  
- Do **not** claim a new APK or backend is live.

---

## 8. Suggested order of work (after approvals)

1. A1 — close Rewards Challenge World gap (tiny UI gate).  
2. A2 — add Student JWT learning API tests; run locally.  
3. A3 — controlled backend deploy + API smoke B1–B7.  
4. A4 — QA APK → S24 delta matrix D1–D7.  
5. A5 — PAY-DEF-01 test-only fix or formal waiver.  
6. A6 — commit/push only if requested.  

**Stop conditions:** Any Login bounce for entitled Student; Parent PIN/Email behaviour change; Grade 2–4 unlock; payment/price drift → halt and report.
