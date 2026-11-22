# LEARN WISE — Phase 7 Audit Report  
## Final device verification and release

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Mode** | **READ-ONLY AUDIT** |
| **Authority** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` → **Phase 7** (IDs **P7-01…P7-11** unchanged) |
| **This document** | Audit evidence only — **does not** modify the master tracker |
| **Supplemental IDs** | **SP7-01…SP7-12** (separate section below; does **not** replace **P7-01…P7-11**) |
| **Code / deploy / APK / DB / commit?** | **None** |

---

## Exact Phase 7 title

**Phase 7 — Final device verification and release**

---

## Exact Phase 7 points (preserved order, IDs, names)

| ID | Exact test case (from master tracker) |
|----|----------------------------------------|
| P7-01 | Approve + deploy **staging** backend (learning.routes) |
| P7-02 | Build QA APK (post-VC39; staging LAN API) |
| P7-03 | Install on Samsung S24 QA |
| P7-04 | Student Home statistics on device |
| P7-05 | Rewards + Challenge World on device |
| P7-06 | Lessons + Resume on device |
| P7-07 | Parent Email + Password on device |
| P7-08 | Parent PIN on device |
| P7-09 | Grade restrictions on device |
| P7-10 | Logs / stability check |
| P7-11 | Production/public APK distribution |

**Statuses used in this audit:** PREP READY · OPEN · BLOCKED · NOT VERIFIED · NOT EXECUTED  
COMPLETE is **not** used here unless device/deploy evidence exists in this pass (none does).

---

## Point-by-point audit

### P7-01 — Approve + deploy **staging** backend (learning.routes)

| Field | Detail |
|-------|--------|
| **Audit status** | **PREP READY** · **NOT EXECUTED** |
| **Master status (unchanged)** | PREP READY |
| **Local source readiness** | `progressOverviewAccess` present in `server/src/learning/learning.routes.ts`; Student own-child progress/daily-challenge allowed; foreign → 403; history/CW remain Parent-only |
| **Prep package** | Tracker staging section: isolation gate, backup path, `npm run dev` on `:4100`, smoke S0–S8 |
| **Local INT** | `student-learning-jwt.test.ts` **13/13 PASS** (this audit) covers progress daily IST + achievements + foreign 403 + history/CW 401 |
| **External dependency** | **Owner approval** to run staging restart against local `:4100` / LAN `192.168.1.230:4100` only |
| **Gap** | Deploy command **not run**; staging smoke S0–S8 **not run**; production VPS **out of scope** |

---

### P7-02 — Build QA APK (post-VC39; staging LAN API)

| Field | Detail |
|-------|--------|
| **Audit status** | **PREP READY** · **NOT BUILT** |
| **Master status (unchanged)** | PREP READY |
| **Prep package** | Tracker QA APK plan: versionCode **40**, LAN API `http://192.168.1.230:4100/api`, cleartext, local Gradle assembleRelease, export under `exports/android-staging-apk-level1-vc40-<date>/` |
| **Source readiness (mobile)** | Login-intent, session 401 policy, CW visibility, Home/Rewards Student progress fetch present in current worktree |
| **External dependency** | **Owner approval** to build; do **not** use EAS profile named `staging` (points at production API) |
| **Gap** | No VC40 APK artifact; no SHA-256; no bundle host verification this pass |

---

### P7-03 — Install on Samsung S24 QA

| Field | Detail |
|-------|--------|
| **Audit status** | **BLOCKED** |
| **Master status (unchanged)** | BLOCKED |
| **Dependency** | Requires completed **P7-02** APK + separate install approval |
| **Device target (documented)** | Samsung S24 `RZCX42381TM` / SM_S921B |
| **Gap** | No install attempted (restricted); prior baseline remains VC39 production-pointed APK |

---

### P7-04 — Student Home statistics on device

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · device **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Linked defect** | E-VC39-04 (source FIXED; device delta pending) |
| **Local source** | `home.tsx` Student `/learning/progress/:id`; `DailyGoalCard`; aggregation mirrored in `student-home-stats.test.ts` |
| **Local tests** | `student-home-stats.test.ts` → **ok**; JWT progress daily + summary — **PASS** |
| **External dependency** | **P7-01** staging API + **P7-02/P7-03** QA APK on S24 |
| **Gap** | On-device Stars/Points/Words/daily goal against staging **not** observed |

---

### P7-05 — Rewards + Challenge World on device

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · device **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Linked defect** | E-VC39-06 (source FIXED incl. Rewards residual; device delta pending) |
| **Local source** | `rewards.tsx` / `rewards-all.tsx` achievements fetch; `canOpenChallengeWorld` hides CW for STUDENT on Home/Games/Rewards |
| **Local tests** | `challenge-world-visibility.test.ts` → **ok**; JWT challenges overview **401** — **PASS**; achievements array non-empty — **PASS** |
| **External dependency** | Staging + VC40 S24 |
| **Gap** | VC39 still showed CW pre-fix; VC40 hide + Rewards board **not** device-confirmed |

---

### P7-06 — Lessons + Resume on device

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · device **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Linked defects** | E-VC39-01 (lessons Student JWT — source FIXED); E-VC39-10 (resume 401 policy — source FIXED) |
| **Local source** | Learning actor helpers; Learn skips Parent `/devices/register` for STUDENT; `shouldClearStudentSessionOn401` |
| **Local tests** | JWT lessons own **200** / foreign **403** / invalid **401** — **PASS**; `session.test.ts` → **ok** |
| **External dependency** | Staging API deploy + VC40 install; resume AppState smoke on device |
| **Gap** | Live lessons path + resume after background **not** re-verified on S24 this cycle |

---

### P7-07 — Parent Email + Password on device

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · device **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Local source** | Parent login via `/auth/*`; AuthGate Parent path; login default Parent tab |
| **Local tests** | `auth.test.ts` **8/8 PASS** (register/login/me/children) — this audit |
| **External dependency** | VC40 (or current APK) S24 manual Parent login |
| **Gap** | Device Parent Email+Password smoke not run in this audit; hard gate: do not change Parent password flows without ask |

---

### P7-08 — Parent PIN on device

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · device **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Local source** | Parent gate PIN set/verify routes; mobile Parent gate UI (unchanged by Student JWT work) |
| **Local tests** | `parent-gate-pin.test.ts` **2/2 PASS** — create once, reject overwrite, wrong PIN, accept right PIN |
| **External dependency** | S24 device smoke; **do not change PIN** product rules |
| **Gap** | Device PIN create/reject/accept not re-run on phone this pass |

---

### P7-09 — Grade restrictions on device

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · device **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Local source** | Grade entitlement / content gates; Grades 2–4 locked without grant |
| **Local tests** | `grade-access.test.ts` **15/15 PASS** — this audit |
| **External dependency** | Entitled Grade-1 Student on S24; confirm Grade 2–4 blocked in UI |
| **Gap** | Device grade lock matrix not observed this pass; hard gate: no Grade 2–4 unlock |

---

### P7-10 — Logs / stability check

| Field | Detail |
|-------|--------|
| **Audit status** | **OPEN** · **NOT VERIFIED** |
| **Master status (unchanged)** | OPEN |
| **Local evidence** | No formal ANR/freeze scoring in this audit; overlaps master **P6-02** (also OPEN) |
| **External dependency** | During P7 device run: logcat / no-crash on core Student + Parent paths |
| **Gap** | Requires live S24 session after P7-03; not substitutable by unit tests |

---

### P7-11 — Production/public APK distribution

| Field | Detail |
|-------|--------|
| **Audit status** | **BLOCKED** |
| **Master status (unchanged)** | BLOCKED |
| **Dependency** | Explicit **second** owner approval after staging QA; separate from VC40 staging LAN build |
| **Gap** | No Play Console / public distribution actions; out of scope until gate opens |

---

## Status table (audit view)

| ID | Exact name | Audit status | Local evidence | Staging | Device / release |
|----|------------|--------------|----------------|---------|------------------|
| P7-01 | Approve + deploy staging backend (learning.routes) | **PREP READY / NOT EXECUTED** | JWT 13/13; routes ready | **Owner approve** | — |
| P7-02 | Build QA APK (post-VC39; staging LAN API) | **PREP READY / NOT BUILT** | Source fixes in tree; plan in tracker | Needs P7-01 for honest LAN | — |
| P7-03 | Install on Samsung S24 QA | **BLOCKED** | — | — | After P7-02 |
| P7-04 | Student Home statistics on device | **OPEN** | home-stats + JWT daily **PASS** | Required | S24 NV |
| P7-05 | Rewards + Challenge World on device | **OPEN** | CW unit + JWT 401 **PASS** | Required | S24 NV |
| P7-06 | Lessons + Resume on device | **OPEN** | JWT lessons + session **PASS** | Required | S24 NV |
| P7-07 | Parent Email + Password on device | **OPEN** | auth 8/8 **PASS** | Optional | S24 NV |
| P7-08 | Parent PIN on device | **OPEN** | parent-gate-pin 2/2 **PASS** | Optional | S24 NV |
| P7-09 | Grade restrictions on device | **OPEN** | grade-access 15/15 **PASS** | Optional | S24 NV |
| P7-10 | Logs / stability check | **OPEN** | None formal | — | During P7 run |
| P7-11 | Production/public APK distribution | **BLOCKED** | — | — | Second approval |

### Totals (this audit)

| Status bucket | Count |
|---------------|------:|
| PREP READY (not executed/built) | **2** (P7-01, P7-02) |
| OPEN (device / run pending) | **7** (P7-04…P7-10) |
| BLOCKED | **2** (P7-03, P7-11) |
| COMPLETE (device/deploy proven) | **0** |

**Phase 7 overall:** still ~**5%** readiness; **blocked on owner approvals** — consistent with master tracker. No point marked COMPLETE without staging/device evidence.

---

## Phase 7 Supplemental Checkpoints

| Field | Value |
|-------|--------|
| **Section** | **Phase 7 Supplemental Checkpoints** |
| **IDs** | **SP7-01…SP7-12** |
| **Relationship to original** | Parallel documentation lane only — **does not** merge, rename, renumber, or change **P7-01…P7-11** |
| **Checklist source** | Exact Phase 7 master-tracker test-case names (SP7-01…SP7-11) + defect **DEF-03** as **SP7-12** |
| **Initial statuses** | SP7-01…SP7-11 as previously agreed; **SP7-12 OPEN** until S24 evidence. **No COMPLETE** without deploy/device evidence |

### Supplemental checklist (exact names & numbering)

| No. | ID | Exact checkpoint name | Initial status |
|----:|----|-----------------------|----------------|
| 1 | SP7-01 | Approve + deploy **staging** backend (learning.routes) | **PREP READY** · **NOT EXECUTED** |
| 2 | SP7-02 | Build QA APK (post-VC39; staging LAN API) | **PASS** (VC40 built 2026-11-22; bake `:4101`; SHA in build record) |
| 3 | SP7-03 | Install on Samsung S24 QA | **BLOCKED** (USB serial present; `adb devices` empty — authorize USB debugging) |
| 4 | SP7-04 | Student Home statistics on device | **OPEN** · **NOT VERIFIED** |
| 5 | SP7-05 | Rewards + Challenge World on device | **OPEN** · **NOT VERIFIED** |
| 6 | SP7-06 | Lessons + Resume on device | **OPEN** · **NOT VERIFIED** |
| 7 | SP7-07 | Parent Email + Password on device | **OPEN** · **NOT VERIFIED** |
| 8 | SP7-08 | Parent PIN on device | **OPEN** · **NOT VERIFIED** |
| 9 | SP7-09 | Grade restrictions on device | **OPEN** · **NOT VERIFIED** |
| 10 | SP7-10 | Logs / stability check | **OPEN** · **NOT VERIFIED** |
| 11 | SP7-11 | Production/public APK distribution | **BLOCKED** |
| 12 | SP7-12 | **DEF-03** — Student Home trophy causes unexpected login screen | **OPEN** · **NOT VERIFIED** (device) |

### Supplemental status notes

| ID | Maps to (unchanged) | Why this initial status | Evidence required before COMPLETE |
|----|---------------------|-------------------------|-----------------------------------|
| SP7-01 | P7-01 | Staging package prepared; command not run | Owner-approved staging restart + smoke S0–S8 |
| SP7-02 | P7-02 | QA APK plan prepared; APK not built | Owner-approved VC40 LAN build + SHA |
| SP7-03 | P7-03 | Blocked until SP7-02 / P7-02 artifact exists | Separate install approval on S24 `RZCX42381TM` |
| SP7-04 | P7-04 | Local unit/INT only; device open | Staging + VC40 Home stats (E-VC39-04 delta) |
| SP7-05 | P7-05 | Local CW/achievements tests only; device open | Staging + VC40 Rewards/CW hide (E-VC39-06 delta) |
| SP7-06 | P7-06 | Local lessons/session tests only; device open | Staging + VC40 lessons + resume (E-VC39-01 / E-VC39-10) |
| SP7-07 | P7-07 | Local `auth.test` only; device open | S24 Parent Email + Password smoke |
| SP7-08 | P7-08 | Local `parent-gate-pin` only; device open | S24 Parent PIN smoke (PIN chart unchanged) |
| SP7-09 | P7-09 | Local `grade-access` only; device open | S24 Grade 1 OK / Grades 2–4 locked |
| SP7-10 | P7-10 | No formal stability score this pass | Logcat / no-ANR during P7 device run |
| SP7-11 | P7-11 | Separate second approval gate | Explicit production/public distribution approval |
| SP7-12 | — (DEF-03) | Register updated; local mitigated; S24 open | VC40 D-DEF-03: Home 🏆 → Rewards; no login |

### SP7-12 / DEF-03 — Student Home trophy causes unexpected login screen

| Field | Detail |
|-------|--------|
| **Defect ID** | **DEF-03** |
| **Supplemental ID** | **SP7-12** |
| **Register** | `docs/LEARNWISE_DEFECT_REGISTER_DEF01_DEF02_DEF03.md` |
| **Status** | **OPEN** (keep open until Samsung S24 verified) — **not COMPLETE** |
| **Expected** | Trophy → Student Rewards; remain authenticated; no credential prompt; Parent/Admin unchanged |
| **Actual (reported)** | Trophy tap → Student login screen / credentials prompt |
| **Investigation (local, no assume-only)** | See root-cause notes below |
| **Local mitigation (source)** | Student Home header 🏆 now navigates to `/(tabs)/rewards` (not Challenge World). Parent/Admin header 🏆 still Challenge World |
| **Regression test** | `apps/mobile/services/student-rewards-session.test.ts` → **ok** (this pass) |
| **Device** | **NOT VERIFIED** — requires VC40 on S24 |

#### Root cause analysis (evidence-ranked)

| # | Finding | Evidence | Logout? |
|---|---------|----------|---------|
| 1 | **Navigation wiring (confirmed in source)** — Home top-right `IconButton` emoji `🏆` was labeled Challenge World and `router.push("/challenge-world")`, **not** Rewards | `home.tsx` KidsHeader `right` | On builds that still showed CW to Students, tap opened Parent-only screen |
| 2 | **Parent-only Challenge World APIs** — `/challenges/*` uses User JWT `requireAuth` → Student JWT **401** | `student-learning-jwt` challenges **401**; `challenge-world.tsx` soft-stop for STUDENT | Current `shouldClearStudentSessionOn401("/challenges/…")` = **false** → interceptor alone should **not** logout |
| 3 | **Rewards load path** — Rewards tab calls `GET /learning/progress/:childId` only (no `/challenges/` on load) | `rewards.tsx`; JWT progress own-child **200** locally with `progressOverviewAccess` | Progress **401** on undeployed/live Parent-only middleware: current interceptor **must not** clear Student (`session` + new regression test) |
| 4 | **Confirmed logout path (AuthGate)** — `AuthGate` clears session on `/student/auth/me` **401/403** (tabs layout + challenge-world + rewards-all) | `AuthGate.tsx` catch → `clearSession` + Redirect login | Explains Login screen if `/me` fails on remount when opening a gated screen |
| 5 | **Token expiry** | Not reproduced locally this pass | **NOT ESTABLISHED** as DEF-03 cause |
| 6 | **Role separation** | `canOpenChallengeWorld("STUDENT") === false`; Student progress overview allowed in local routes | Role mix-up **not** evidenced locally |

**Working conclusion (local):** Primary product bug for Expected behaviour was **wrong trophy destination** (Challenge World vs Rewards). Session-clear on plain progress/challenges **401** is **guarded** in current client policy. Device logout to Login is **not fully proven** without S24 + VC40; remain **OPEN**. Overlaps SP7-05 / P7-05 device matrix.

#### Affected files

| File | Change / relevance |
|------|-------------------|
| `apps/mobile/app/(tabs)/home.tsx` | Student header 🏆 → `/(tabs)/rewards` |
| `apps/mobile/app/(tabs)/rewards.tsx` | Progress overview fetch (unchanged this pass) |
| `apps/mobile/services/session.ts` / `api.ts` | Student 401 clear policy |
| `apps/mobile/components/AuthGate.tsx` | `/student/auth/me` 401/403 → login |
| `apps/mobile/services/student-rewards-session.test.ts` | **New** DEF-03 regression |
| `server/src/learning/learning.routes.ts` | `progressOverviewAccess` (staging deploy still pending) |

#### S24 verification required (before COMPLETE)

1. Install APK with header fix (VC40+).  
2. Student login → Home → tap **top** 🏆 → land on **Rewards** (not Login, not Challenge World).  
3. Confirm session still active (Profile / Learn still Student).  
4. Bottom-nav Rewards 🏆 same: no Login bounce.  
5. Optional logcat: no unexpected `/challenges/*` or `/auth/me` (User) calls for Student.

### Supplemental totals

| Status bucket | Count |
|---------------|------:|
| PREP READY (not executed/built) | **2** (SP7-01, SP7-02) |
| OPEN / NOT VERIFIED | **8** (SP7-04…SP7-10, **SP7-12**) |
| BLOCKED | **2** (SP7-03, SP7-11) |
| COMPLETE | **0** |

**Original Phase 7 checklist (P7-01…P7-11):** unchanged in IDs, names, descriptions, and statuses above.

---

## Tests executed this audit (actual)

### Mobile (repo root)

```text
node --import tsx apps/mobile/services/student-rewards-session.test.ts
→ student-rewards-session.test.ts: ok   # DEF-03 / SP7-12 regression

node --import tsx apps/mobile/services/session.test.ts
→ session.test.ts: ok

node --import tsx apps/mobile/services/student-home-stats.test.ts
→ student-home-stats.test.ts: ok

node --import tsx apps/mobile/services/challenge-world-visibility.test.ts
→ challenge-world-visibility.test.ts: ok

node --import tsx apps/mobile/services/login-intent.test.ts
→ login-intent.test.ts: ok   # prior audit; not re-run in DEF-03 pass
```

**DEF-03 pass (2026-11-22):** `student-rewards-session` + `session` + `challenge-world-visibility` + `student-home-stats` → **4/4 ok**

### Backend (server/)

```text
node ../node_modules/vitest/vitest.mjs run tests/student-learning-jwt.test.ts
→ 1 file · 13 tests PASS

node ../node_modules/vitest/vitest.mjs run ^
  tests/auth.test.ts ^
  tests/parent-gate-pin.test.ts ^
  tests/grade-access.test.ts
→ 3 files · 25 tests PASS
```

**Combined this pass:** mobile **4/4 ok** · Vitest **38/38 PASS** · **0 failed**

### Not executed (by design / restricted)

- Staging API restart or smoke S0–S8  
- Production `api.siwiapp.shop` changes  
- VC40 Gradle build / ADB install  
- Play Console / payment / live Parent PIN changes on device  
- Master tracker edits  

---

## Evidence paths

| Area | Paths |
|------|--------|
| Master Phase 7 | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` (Phase 7 section + staging/APK packages) |
| Learning Student progress | `server/src/learning/learning.routes.ts` (`progressOverviewAccess`) |
| Home / Rewards / CW | `apps/mobile/app/(tabs)/home.tsx`, `rewards.tsx`, `games.tsx`, `challenge-world-visibility.ts` |
| Session / resume policy | `apps/mobile/services/session.ts`, `api.ts`, `learn.tsx` (skip devices/register) |
| Login intent | `login-intent.ts`, `login-href.ts`, `student-change-password.tsx` |
| INT | `server/tests/student-learning-jwt.test.ts`, `auth.test.ts`, `parent-gate-pin.test.ts`, `grade-access.test.ts` |
| Units | `session.test.ts`, `student-home-stats.test.ts`, `challenge-world-visibility.test.ts`, `login-intent.test.ts` |
| Prior VC39 baseline | `docs/LEARNWISE_VC39_*` (UI/nav, error register, fix, regression, readiness) |
| Related SP6 | `docs/PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md` |

---

## Remaining staging and device dependencies

1. **Owner-approved staging deploy** of `learning.routes` (P7-01) — unlocks honest Home stats / Rewards / lessons against LAN API.  
2. **Owner-approved VC40 APK build** pointed at LAN staging (P7-02) — not EAS `staging`/production profiles.  
3. **Install on S24** (P7-03) then device matrix P7-04…P7-10.  
4. **P7-11** remains a separate production/public distribution gate after staging QA.  
5. Master **P6-02 / P6-04 / P6-07** stability/privacy items still overlap Phase 7 device run — do not close via this audit alone.

---

## Unresolved gaps

- Zero Phase 7 points have post-deploy or post-install device proof in this pass.  
- Local INT/unit readiness for P7-04…P7-09 is strong but **insufficient** for COMPLETE.  
- P7-10 has no automated substitute.  
- Unrelated worktree payment.service diff noted in tracker staging package — keep out of staging approval unless separately reviewed.

---

## Next recommended action (approval only)

1. Owner review this report + staging package → approve **P7-01** command if ready.  
2. After staging smoke S0–S8 PASS → approve **P7-02** VC40 build.  
3. Approve **P7-03** install on S24 → execute P7-04…P7-10 checklist.  
4. Hold **P7-11** until explicit second approval.

---

## Confirmation

- No application source changes.  
- No modification of `LEARNWISE_7_PHASE_MASTER_TRACKER.md` Phase 1–7 rows.  
- No staging/production deploy, API restart, DB migrate/seed, APK build/install, Play Console, payment, commit, or push.  
- No credentials, tokens, OTPs, or secrets exposed.  
- Created: `docs/PHASE_7_AUDIT_REPORT.md`.  
- Documentation-only update also applied to `docs/PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md` (PARTIAL recheck; statuses unchanged).  
- **2026-11-22 doc update:** added **Phase 7 Supplemental Checkpoints** (**SP7-01…SP7-11**). Original **P7-01…P7-11** section left unchanged.  
- **2026-11-22 DEF-03:** added **SP7-12** (**OPEN**); local Home trophy→Rewards mitigation + `student-rewards-session.test.ts`. No deploy/APK/commit. Master **P7-*** unchanged.

**STOP** — wait for approval before staging deploy or VC40 build/install (required to close SP7-12 on S24).
