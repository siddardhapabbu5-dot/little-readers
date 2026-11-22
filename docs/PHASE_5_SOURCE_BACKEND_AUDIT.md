# LEARN WISE — Phase 5 Source-Code and Backend Audit  
## Pre–QA APK VC40 verification (read-only)

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Authoritative tracker** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` |
| **Prior Phase 5 audit** | `docs/PHASE_5_BACKEND_API_DATA_AUDIT.md` |
| **Mode** | **READ-ONLY** — source, schema inspect, local automated tests only |
| **Out of scope** | Staging deploy (P5-11), production deploy (P5-12), APK VC40, payments live, DB writes/migrations/seeds |
| **Application source modified?** | **No** |
| **Master tracker** | Evidence footnote only (P5 IDs/statuses preserved) |

---

## 1. Executive summary

Phase 5 (**Backend, APIs and data**, P5-01…P5-12) was re-audited against the master tracker before any VC40 build.

**Local source + automated evidence is strong for P5-01…P5-03 and P5-07…P5-10.**  
**P5-04…P5-06 remain PARTIAL** because device/staging confirmation of Home daily goal, achievements and stats still depends on staging API + QA APK.  
**P5-11 and P5-12 remain BLOCKED** (owner approval; not attempted).

**62/62** Phase 5 core Vitest cases + **8/8** `batch10-payments` + **7** mobile unit scripts **PASS** this session. **0 FAIL.**

**Grade 1 / Level 1:** Entitlement, content grade gate, and G2–4 isolation verified by automated tests. Production content was **not** modified. Images (750) and TTS policy are evidenced in prior Phase 1 / Level-1 docs; full phone category walkthrough and Android Play UI flows remain **NOT VERIFIED** for VC40.

**Closeable before VC40 (source/local only):** P5-01, P5-02, P5-03, P5-07, P5-08, P5-09, P5-10 (as local COMPLETE).  
**Require staging:** P5-11 (and device confirm of P5-04…06 via that API).  
**Require VC40 / device:** Supplemental phone content, images/audio category sweep, Android payment UX, duplicate-payment on device; device legs of P5-04…06.  
**Require owner approval:** P5-11 staging command; P5-12 production; VC40 APK build/install.

---

## 2. Exact P5-01…P5-12 wording (master tracker)

| ID | Exact test case wording |
|----|-------------------------|
| P5-01 | Student JWT lessons APIs |
| P5-02 | Student JWT certificates APIs |
| P5-03 | Student JWT level-1 APIs |
| P5-04 | Home statistics aggregation (client) |
| P5-05 | Daily-goal “today” for Students |
| P5-06 | Achievements / full Rewards API for Students |
| P5-07 | Progress sync (groups payload) |
| P5-08 | API error handling (401/403 not 500 on Student) |
| P5-09 | Parent vs Student authorization |
| P5-10 | Dual-payment seat create regression |
| P5-11 | Staging API has Student actor helpers + progress overview |
| P5-12 | Production API (`api.siwiapp.shop`) same helpers |

---

## 3. Status classification (this audit)

| Status | Meaning |
|--------|---------|
| **COMPLETE** | Implementation + required local automated evidence verified |
| **PARTIAL** | Source implementation exists; some required evidence missing (usually staging/device) |
| **PENDING** | Work or verification still open |
| **BLOCKED** | Cannot proceed without dependency/approval |
| **NOT VERIFIED** | Insufficient evidence |

Source presence alone does **not** yield COMPLETE.

---

## 4. Original P5-01…P5-12 — point-by-point findings

### P5-01 — Student JWT lessons APIs → **COMPLETE**

| Layer | Evidence |
|-------|----------|
| **Routes** | `GET /api/learning/lessons`, `GET /api/learning/lessons/:id` — `server/src/learning/learning.routes.ts` |
| **Auth** | `requireUserOrStudentAuth`; `actorChildId` / `actorParentId` (no `req.user!` 500) |
| **Entitlement** | Grade grant still required (402 without seat/grade — not JWT crash) |
| **Schema** | Lessons / child ownership via existing Prisma models; migrations inspected only (e.g. lesson + grade-subscription) — **not executed** |
| **Tests** | `student-learning-jwt`: own **200**, foreign **403**, detail never **500** — **PASS** |
| **Source vs env** | Source+local INT **COMPLETE**. Staging/prod deploy → P5-11/12 |

---

### P5-02 — Student JWT certificates APIs → **COMPLETE**

| Layer | Evidence |
|-------|----------|
| **Routes** | `GET /api/learning/certificates/:id` (Student own via sponsor parent); list `/progress/:childId/certificates` remains Parent-family (`progressReadRoles`) |
| **Service** | `server/src/learning/certificates.ts` |
| **Tests** | Own cert **200**; foreign **404**; Parent still **200** — **PASS** |
| **Gap** | Staging/prod + device open/share after VC40 |

---

### P5-03 — Student JWT level-1 APIs → **COMPLETE**

| Layer | Evidence |
|-------|----------|
| **Route** | `GET /api/learning/level-1/:childId` → `getLevel1Curriculum` |
| **Grade 1 priority** | Level-1 curriculum path; content gated by entitlement + grade |
| **Tests** | Own **200**, foreign **403** — **PASS** |
| **Content** | No production content change in this audit |

---

### P5-04 — Home statistics aggregation (client) → **PARTIAL**

| Layer | Evidence |
|-------|----------|
| **Client** | `apps/mobile/app/(tabs)/home.tsx` aggregates groups + `/learning/progress/:id` summary |
| **Unit** | `apps/mobile/services/student-home-stats.test.ts` — **PASS** |
| **Missing** | Device Home stats against API with `progressOverviewAccess` (staging + VC40) |
| **Defect link** | E-VC39-04 |

---

### P5-05 — Daily-goal “today” for Students → **PARTIAL**

| Layer | Evidence |
|-------|----------|
| **Middleware** | `progressOverviewAccess` on overview + daily-challenge |
| **IST** | `kolkataDayBounds()` / `Asia/Kolkata` in `progress-rewards.ts` / `learning.service.ts` |
| **INT** | Daily timezone, target 5, wordsLearnedToday ≥ 1 — **PASS** (R-01 closed in source) |
| **Missing** | Staging smoke + S24 Daily Goal card |

---

### P5-06 — Achievements / full Rewards API for Students → **PARTIAL**

| Layer | Evidence |
|-------|----------|
| **API** | Overview returns `ACHIEVEMENT_CATALOG` board; foreign **403** |
| **Client** | `rewards.tsx`, `rewards-all.tsx` fetch overview for Students |
| **INT** | Achievements array + foreign 403 — **PASS** (R-02 closed in source) |
| **Missing** | Staging + device Rewards / See-all |

---

### P5-07 — Progress sync (groups payload) → **COMPLETE**

| Layer | Evidence |
|-------|----------|
| **API** | `GET /learning/levels/:level/groups?childId=` category `progress` |
| **Device (prior)** | VC39 Animals **10/75 · 13%** — `LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` |
| **Regression** | `grade-access` + `content-grade-gate` — **PASS** this session |

---

### P5-08 — API error handling (401/403 not 500 on Student) → **COMPLETE**

| Layer | Evidence |
|-------|----------|
| **INT** | Invalid bearer **401**; foreign **403**; history/CW **401/403** not **500** — **PASS** |

---

### P5-09 — Parent vs Student authorization → **COMPLETE**

| Surface | Student | Parent |
|---------|---------|--------|
| Progress overview / daily-challenge | Own child | Roles allowed |
| History / weak-words / category progress / cert list | Blocked | Allowed |
| Challenge World API (`requireAuth`) | **401** | Allowed |
| CW mobile UI | Hidden (`challenge-world-visibility`) | Shown |

**Tests:** JWT suite + `challenge-world-visibility.test.ts` + `session.test.ts` + `auth` + `parent-gate-pin` — **PASS**.

---

### P5-10 — Dual-payment seat create regression → **COMPLETE**

| Layer | Evidence |
|-------|----------|
| **Suite** | `dual-payment.test.ts` **12/12 PASS** (idempotent GP verify, seats, privacy, RTDN, Razorpay paths) |
| **Related** | `grade-purchase` **4/4**; `student-self-pay` **3/3**; `batch10-payments` **8/8** |
| **Defect** | PAY-DEF-01 closed per tracker |
| **Not run** | Live Play Store charges |

---

### P5-11 — Staging API has Student actor helpers + progress overview → **BLOCKED**

| Layer | Evidence |
|-------|----------|
| **Prep** | Tracker staging package for `learning.routes.ts` — **PREP READY / not executed** |
| **This audit** | **Did not** restart staging, deploy, or smoke `:4100` as a deploy action |
| **Dependency** | Owner approval of staging command |

---

### P5-12 — Production API (`api.siwiapp.shop`) same helpers → **BLOCKED**

| Layer | Evidence |
|-------|----------|
| **Policy** | Staging ≠ production; separate explicit approval |
| **This audit** | Production **not** probed or modified |

---

### P5 status totals (original 12)

| Status | Count | IDs |
|--------|------:|-----|
| **COMPLETE** | **7** | P5-01, P5-02, P5-03, P5-07, P5-08, P5-09, P5-10 |
| **PARTIAL** | **3** | P5-04, P5-05, P5-06 |
| **PENDING** | **0** | — |
| **BLOCKED** | **2** | P5-11, P5-12 |
| **NOT VERIFIED** | **0** | — |

---

## 5. Supplemental nine-point checklist

*(Separate from P5 numbering — do not renumber Phase 5.)*

| No. | Checklist item | Status | Evidence / gap |
|----:|----------------|--------|----------------|
| 1 | Grade access automated tests | **COMPLETE** | `grade-access.test.ts` **15/15 PASS** |
| 2 | Content grade-gate tests | **COMPLETE** | `content-grade-gate.test.ts` **5/5 PASS** |
| 3 | Existing grade restrictions | **COMPLETE** (source+INT) | `grade-access.ts` `getChildGradeAccess` / `assertSameGrade`; G1≠G2 isolation tests; **device G2–4 lock smoke → NOT VERIFIED for VC40** |
| 4 | Dual-payment regression tests | **COMPLETE** | `dual-payment` **12/12 PASS** |
| 5 | Full Grade 1 content review on phone | **NOT VERIFIED** | Needs VC40/device; VC39 partial journey only |
| 6 | Images and audio across all categories | **PARTIAL** | Images: 750/750 restore + Phase 1 image PASS; Audio: D-L1-001 **ACCEPTED** TTS; recorded MP3 inventory still awaiting assets; **per-category device sweep incomplete** |
| 7 | Subscription entitlement end-to-end | **PARTIAL** | Source+INT: `grade-purchase`, `grade-access`, `student-self-pay`, dual-payment seats — **PASS**; **device E2E checkout → NOT VERIFIED** |
| 8 | Android payment success/failure/cancel flows | **PARTIAL** | Server: GP idempotent verify, cancel/fail in `batch10` **PASS**; client cancel notice in `GooglePlaySubscribe.tsx`; **device Play Billing UI → NOT VERIFIED** |
| 9 | Duplicate-payment safeguard on device | **PARTIAL** | Server: duplicate token / webhook / RTDN duplicate — **PASS**; **device double-tap/restore → NOT VERIFIED** · **TEST MISSING** (no mobile UI automation for duplicate purchase) |

### Supplemental totals

| Status | Count |
|--------|------:|
| COMPLETE | **4** (items 1–4) |
| PARTIAL | **4** (items 6–9) |
| NOT VERIFIED | **1** (item 5) |
| BLOCKED / PENDING | **0** |

---

## 6. Grade 1 / Level 1 findings

| Topic | Finding | Status |
|-------|---------|--------|
| Access / entitlement | Grade-scoped `Subscription` + `getChildGradeAccess`; admin `grade-grant`; missing entitlement → 402 | **COMPLETE** (local INT) |
| Content availability | `level-1` + groups/categories; published/active gates in content stack | **COMPLETE** (local INT) |
| Payment / subscription mapping | Plans matched to level; `grade-purchase` one child / one grade; Student self-pay Grade 1 path tested | **COMPLETE** (local INT) |
| Production content protection | Audit made **no** DB/content writes; Grade 1 750 words / 10 categories preserved by policy | **COMPLETE** (process) |
| Images | Prior restore **750/750**; VC39 Listen images PASS | **COMPLETE** (prior evidence) |
| Audio | Official path Android TTS (D-L1-001 **ACCEPTED**); recorded URLs mostly awaiting assets | **PARTIAL** / ACCEPTED product decision |
| Full phone review all categories | Not done this audit | **NOT VERIFIED** |

**Grade 1 audit status (rollup): PARTIAL** — backend/local COMPLETE; full phone category review NOT VERIFIED.

---

## 7. Grade 2–4 restriction regression

| Check | Result |
|-------|--------|
| G1 entitlement cannot unlock G2 | **PASS** (`grade-access`) |
| G2 entitlement cannot unlock G1 | **PASS** |
| Cross-grade content 403 | **PASS** (`content-grade-gate`) |
| Expired entitlement blocks sessions | **PASS** |
| G2 changes leave G1 content untouched | **PASS** |
| Production unlock of G2–4 | **Not performed** (forbidden) |
| Device smoke locked grades on VC40 | **NOT VERIFIED** |

**Rollup: COMPLETE** for automated/source regression; device reconfirm pending VC40.

---

## 8. Test commands and actual results

### Backend Vitest (working directory: `server/`)

```text
node ../node_modules/vitest/vitest.mjs run ^
  tests/grade-access.test.ts ^
  tests/content-grade-gate.test.ts ^
  tests/dual-payment.test.ts ^
  tests/student-learning-jwt.test.ts ^
  tests/auth.test.ts ^
  tests/parent-gate-pin.test.ts ^
  tests/grade-purchase.test.ts ^
  tests/student-self-pay.test.ts
```

**Result:** Test Files **8 passed** · Tests **62 passed** · **0 failed**

| Suite | Count | Result |
|-------|------:|--------|
| `dual-payment.test.ts` | 12 | PASS |
| `grade-purchase.test.ts` | 4 | PASS |
| `student-learning-jwt.test.ts` | 13 | PASS |
| `grade-access.test.ts` | 15 | PASS |
| `student-self-pay.test.ts` | 3 | PASS |
| `content-grade-gate.test.ts` | 5 | PASS |
| `parent-gate-pin.test.ts` | 2 | PASS |
| `auth.test.ts` | 8 | PASS |

```text
node ../node_modules/vitest/vitest.mjs run tests/batch10-payments.test.ts
```

**Result:** **8/8 PASS** (includes cancel/fail without activation, duplicate webhook, idempotent verify).

### Mobile unit (repo root)

```text
node --import tsx apps/mobile/services/student-home-stats.test.ts
node --import tsx apps/mobile/services/challenge-world-visibility.test.ts
node --import tsx apps/mobile/services/session.test.ts
node --import tsx apps/mobile/services/subscription-entry.test.ts
node --import tsx apps/mobile/services/student-self-pay-routing.test.ts
node --import tsx apps/mobile/services/word-audio.test.ts
node --import tsx apps/mobile/services/speech-tts-policy.test.ts
```

**Result:** all **PASS** / `ok`.

### Failed tests

**None** in the suites above.

### TEST MISSING

| Area | Gap |
|------|-----|
| Android device duplicate Play purchase UI | No automated device test |
| Full Grade 1 10-category phone content matrix | No automated suite; manual only |
| Per-category image+audio device checklist post-VC40 | Manual; TTS accepted but category sweep incomplete |
| Staging/prod Student progress smoke | Blocked on P5-11/12 (not a missing unit test) |

---

## 9. Source-only vs staging / device / production

| Evidence class | What it covers |
|----------------|----------------|
| **Source + local INT** | P5-01…03, 07…10; supplemental 1–4; G1 entitlement; G2–4 API isolation; payment idempotency server-side |
| **Prior device (VC39 etc.)** | P5-07 groups progress %; partial G1 journey; Listen images; TTS owner accept |
| **Staging** | P5-11 — **not executed** |
| **Production** | P5-12 — **blocked / not probed** |
| **VC40 device** | P5-04…06 confirm; supplemental 5, 8–9 device legs; G2–4 lock UI |

---

## 10. Schema / migrations (inspect only)

Relevant existing migrations (not executed this audit):

- `20261104095547_level1_vocabulary`
- `20261104200000_child_learning_seats`
- `20261105030000_payment_checkout`
- `20261109180000_dual_payment_provider_fields`
- `20261111140000_child_grade_subscription`
- `20261119120000_child_student_credentials`

Models in use for Phase 5 paths: `Child`, `ChildStudentCredential`, `Subscription`, `Payment`, `VocabularyWord`, `LearningSession`, `Certificate`, `Achievement` / progress tables — `server/prisma/schema.prisma`.

R-01/R-02 / Student actor helpers: **route/auth only** — no new migration required per tracker.

---

## 11. Remaining blockers and dependencies

1. **Owner approval** — staging deploy/restart (P5-11).  
2. **Owner approval** — QA APK VC40 build/install.  
3. **Owner approval** — production API later (P5-12).  
4. Do **not** use EAS profile named `staging` for isolated staging (points at production API).  
5. Exclude unrelated `payment.service.ts` worktree diffs from R-01/R-02 staging package unless separately approved.

---

## 12. Closure guide (before / after VC40)

### Can be treated closed for **source/local** before VC40

P5-01, P5-02, P5-03, P5-07, P5-08, P5-09, P5-10 · Supplemental 1, 2, 3 (API), 4

### Require **staging**

P5-11 · Staging smoke for progress overview (unblocks honest device confirm of P5-04…06)

### Require **VC40 / Android device**

P5-04, P5-05, P5-06 (device legs) · Supplemental 5, 6 (category sweep), 7–9 (device legs) · G2–4 UI lock smoke

### Require **explicit owner approval**

P5-11 staging command · P5-12 production · VC40 APK build/install · any live payment test

---

## 13. Confirmation — no unsafe actions

- No application source-code modifications.  
- No staging/production deployment or API restart.  
- No database writes, migrations, or seeds.  
- No payment transactions or plan/price changes.  
- No APK build/install or Play upload.  
- No commit/push.  
- No secrets exposed in this report.  
- Created/updated: `docs/PHASE_5_SOURCE_BACKEND_AUDIT.md`; master tracker evidence footnote only.

**STOP** — awaiting owner review.
