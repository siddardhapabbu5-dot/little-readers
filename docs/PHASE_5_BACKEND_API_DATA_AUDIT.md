# LEARN WISE — Phase 5 Complete Audit  
## Backend, APIs and data

| Field | Value |
|-------|--------|
| **Authoritative tracker** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` |
| **Phase** | Phase 5 — Backend, APIs and data |
| **Audit date** | 2026-11-22 |
| **Mode** | **READ-ONLY** |
| **Scope** | Native Android + supporting backend (local source, local tests) |
| **Tracker modified?** | **No** |
| **Code / DB / deploy / APK / commit?** | **None — no changes made** |

---

## 1. Exact Phase 5 wording (from master tracker)

Copied verbatim from `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` (Phase 5 table):

| ID | Test case (exact wording) | Tracker status (as recorded) | Tracker evidence | Tracker defect | Tracker next action |
|----|---------------------------|------------------------------|------------------|----------------|---------------------|
| P5-01 | Student JWT lessons APIs | **PASS** (local INT) | `student-learning-jwt` | E-VC39-01 | **Deploy** learning.routes |
| P5-02 | Student JWT certificates APIs | **PASS** (local INT) | same | E-VC39-02 | Deploy |
| P5-03 | Student JWT level-1 APIs | **PASS** (local INT) | same | E-VC39-03 | Deploy |
| P5-04 | Home statistics aggregation (client) | **PASS** (unit) | `student-home-stats` | E-VC39-04 | Device after APK |
| P5-05 | Daily-goal “today” for Students | **PASS** (local INT) | `student-learning-jwt` progress overview; IST `Asia/Kolkata` day bounds | **R-01** closed (source) | Deploy + device confirm |
| P5-06 | Achievements / full Rewards API for Students | **PASS** (local INT) | Same overview returns catalog board (earned + locked); foreign child 403 | **R-02** closed (source) | Deploy + device confirm |
| P5-07 | Progress sync (groups payload) | **PASS** | VC39 Animals progress % | — | — |
| P5-08 | API error handling (401/403 not 500 on Student) | **PASS** | student-learning-jwt | — | — |
| P5-09 | Parent vs Student authorization | **PASS** | JWT suite + CW/progress guards | — | — |
| P5-10 | Dual-payment seat create regression | **PASS** | dual-payment 12/12 | PAY-DEF-01 closed | — |
| P5-11 | Staging API has Student actor helpers + progress overview | **PREP READY** / not executed | Staging deploy package prepared below | E-VC39-01…03, R-01/R-02 | Owner approve **staging** command |
| P5-12 | Production API (`api.siwiapp.shop`) same helpers | **BLOCKED** | Separate from staging; not interchangeable | — | Explicit **production** approval later |

Tracker summary line: **Phase 5 %: ~80% · Not COMPLETE**. Staging deploy prep done; execution + prod still gated.

**Note:** An older roadmap used “Phase 5” for Parent/Admin T-PAR/T-ADM items. That list is **not** this audit. This report follows the master tracker only.

---

## 2. Status rules used in this audit

| Status | Meaning |
|--------|---------|
| **COMPLETE** | Source + local automated evidence sufficient for the test case as stated |
| **PARTIAL** | Core behaviour verified locally; staging/device or residual gap remains |
| **FAIL** | Broken against the stated requirement |
| **BLOCKED** | Cannot proceed without external approval / environment |
| **NOT VERIFIED** | No sufficient evidence in this pass (e.g. staging/prod not probed) |

Staging/device outstanding items are called out explicitly and **do not** upgrade a local COMPLETE to device COMPLETE.

---

## 3. Point-by-point audit

### P5-01 — Student JWT lessons APIs

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** (local source + INT) |
| **Staging/device** | Outstanding → covered by P5-11 / Phase 7 |

**Implementation**

- Routes: `GET /api/learning/lessons`, `GET /api/learning/lessons/:id` in `server/src/learning/learning.routes.ts`.
- Student JWT uses `requireUserOrStudentAuth`; `actorChildId` / `actorParentId` avoid `req.user!` crash (historical E-VC39-01).
- Ownership: Student may only query own `childId` (403 foreign).

**Models / auth**

- Student principal via `ChildStudentCredential` / Student JWT middleware; Grade entitlement still required (402 without grant — not a JWT crash).

**Tests (this audit)**

- `server/tests/student-learning-jwt.test.ts`: lessons own-child **200**, foreign **403**, lesson detail **200/404 never 500** — **PASS**.

**Missing evidence**

- Staging/production API smoke that the deployed `learning.routes` includes Student actor helpers (P5-11 / P5-12).
- Device confirm of Lessons UI after QA APK (Phase 7).

**Defects**

- E-VC39-01 closed in **source**; remains open on undeployed environments until P5-11/12.

---

### P5-02 — Student JWT certificates APIs

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** (local source + INT) |
| **Staging/device** | Outstanding (P5-11 / Phase 7) |

**Implementation**

- `GET /api/learning/certificates/:id` uses `actorParentId` / `actorRole` (Student sponsor parent ownership).
- List `GET /api/learning/progress/:childId/certificates` remains **Parent-family** (`progressReadRoles`) — by design.

**Service**

- `server/src/learning/certificates.ts` — `getCertificate`, `listChildCertificates`.

**Tests (this audit)**

- Own certificate **200**; foreign family certificate **404**; Parent still **200** — **PASS** in `student-learning-jwt.test.ts`.

**Missing evidence**

- Staging/prod deploy confirmation; device certificate open/share after APK.

---

### P5-03 — Student JWT level-1 APIs

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** (local source + INT) |
| **Staging/device** | Outstanding (P5-11 / Phase 7) |

**Implementation**

- `GET /api/learning/level-1/:childId` → `getLevel1Curriculum` with `actorChildId` / `actorParentId`.

**Tests (this audit)**

- Own child **200**; foreign **403**; never **500** — **PASS**.

**Missing evidence**

- Staging/prod + device Learn Level-1 tree after deploy.

**Content protection (audit observation only)**

- No migrations/seeds run; Grade 1 content inventory not altered in this audit.

---

### P5-04 — Home statistics aggregation (client)

| Field | Detail |
|-------|--------|
| **Audit status** | **PARTIAL** |
| **Reason** | Unit helper **COMPLETE**; Student Home device stats after progress-overview deploy + APK **NOT VERIFIED** |

**Implementation**

- Unit mirror: `apps/mobile/services/student-home-stats.test.ts` (`aggregateFromCategories`, `mapHomeStats`).
- Home wiring: `apps/mobile/app/(tabs)/home.tsx` fetches `/learning/progress/:id` for `STUDENT` and maps `summary` (stars/points/words/daily).

**Tests (this audit)**

- `node --import tsx apps/mobile/services/student-home-stats.test.ts` → **ok**.

**Missing evidence**

- Samsung S24 Home stats with Student JWT against an API that includes `progressOverviewAccess` (post-staging + QA APK). VC39 showed Home layout PASS but daily-goal/achievements defects (R-01/R-02) were pre-fix relative to progress overview for Students.

**Defect**

- E-VC39-04 — device confirm after APK.

---

### P5-05 — Daily-goal “today” for Students

| Field | Detail |
|-------|--------|
| **Audit status** | **PARTIAL** |
| **Reason** | Source + local INT **COMPLETE** (R-01 closed in source); staging/device confirm outstanding |

**Implementation**

- Middleware: `progressOverviewAccess` on `GET /progress/:childId` and `GET /progress/:childId/daily-challenge` (`learning.routes.ts`).
- Day bounds: `kolkataDayBounds()` / `Asia/Kolkata` in `progress-rewards.ts` and `learning.service.ts`.
- Mobile: Home fetches progress overview + daily-challenge for Students.

**Root cause (tracker, confirmed in source)**

- Not a timezone bug; Parent-only `progressReadRoles` previously blocked Student overview → UI forced 0/5.

**Tests (this audit)**

- Progress overview returns `summary.daily.timezone === "Asia/Kolkata"`, `target === 5`, `wordsLearnedToday >= 1` — **PASS**.
- Daily-challenge own child **200** — **PASS**.

**Missing evidence**

- Staging API restart with this `learning.routes.ts`; S24 Daily Goal card non-zero after learning.

---

### P5-06 — Achievements / full Rewards API for Students

| Field | Detail |
|-------|--------|
| **Audit status** | **PARTIAL** |
| **Reason** | Source + local INT **COMPLETE** (R-02 closed in source); staging/device confirm outstanding |

**Implementation**

- Same overview endpoint returns `achievements` board from `ACHIEVEMENT_CATALOG` (`progress-rewards.ts`).
- Mobile: `apps/mobile/app/(tabs)/rewards.tsx`, `apps/mobile/app/rewards-all.tsx` fetch `/learning/progress/:id` for Students.
- Foreign child **403**.

**Tests (this audit)**

- Achievements array non-empty with unlocked/locked shape — **PASS**.
- Foreign progress **403** — **PASS**.

**Missing evidence**

- Staging + device Rewards / See-all after deploy (Phase 3 residual / Phase 7 also track CW visibility separately).

---

### P5-07 — Progress sync (groups payload)

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** |
| **Evidence class** | Source groups API + VC39 device progress % |

**Implementation**

- Student Home/Learn load `GET /learning/levels/:level/groups?childId=` with per-category `progress` (`wordsLearned`, `stars`, `completed`).
- Grade access still gates wrong-grade content (`grade-access` suite).

**Device evidence (existing)**

- `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md`: Animals **10/75 · 13%**, Continue Learning, category cards — **PASS**.

**Tests (this audit)**

- `grade-access.test.ts` **15/15 PASS** (sessions/progress scoped by grade).
- `content-grade-gate.test.ts` **PASS** (groups/level-1/lessons entitlement behaviour).

**Missing evidence**

- Optional re-smoke after next API deploy/APK (not required to invalidate VC39 groups progress evidence).

---

### P5-08 — API error handling (401/403 not 500 on Student)

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** (local INT) |

**Implementation**

- Student actor helpers eliminate `req.user!` 500s on lessons / certificates / level-1 / progress.
- Invalid bearer → **401**; foreign child → **403**; missing lesson → **404**.

**Tests (this audit)**

- Invalid Student bearer **401**; foreign lessons/level-1/progress **403**; history/challenges **401/403 not 500** — **PASS**.

**Missing evidence**

- None material for local API contract; staging/prod parity still P5-11/12.

---

### P5-09 — Parent vs Student authorization

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** (local INT + unit) |

**Implementation**

| Surface | Student JWT | Parent / User JWT |
|---------|-------------|-------------------|
| Progress overview + daily-challenge | Own child allowed | Allowed (roles) |
| History / weak-words / category progress / cert list | Blocked (`progressReadRoles`) | Allowed |
| Challenge World (`challenges.routes` `requireAuth`) | **401** | Allowed |
| Mobile CW UI | `canOpenChallengeWorld` hides for STUDENT | Visible for Parent/Admin |

**Files**

- `learning.routes.ts`, `challenges.routes.ts`, `apps/mobile/services/challenge-world-visibility.ts`.

**Tests (this audit)**

- JWT suite Parent-only protections — **PASS**.
- `challenge-world-visibility.test.ts` — **ok**.
- `session.test.ts` (Student 401 policy) — **ok**.
- `auth.test.ts` **8/8 PASS**; `parent-gate-pin.test.ts` **2/2 PASS** (Parent auth/PIN regression).

**Missing evidence**

- Device CW absence on Student APK ≥ vc40 (Phase 3 item; not re-opened here as P5 fail).

---

### P5-10 — Dual-payment seat create regression

| Field | Detail |
|-------|--------|
| **Audit status** | **COMPLETE** (local INT) |

**Implementation**

- Dual Google Play / Razorpay paths, seat assignment, privacy of payments — `server/src/payments/*`, subscription services.
- Tracker defect PAY-DEF-01 closed (test payload); not re-opened in this audit.

**Tests (this audit)**

- `server/tests/dual-payment.test.ts` — **PASS** (included in Phase 5 batch; with `content-grade-gate` = **17** tests across 2 files; dual-payment suite itself **PASS** as in tracker 12/12 expectation).

**Missing evidence**

- Live payment provider E2E (out of scope; no payment/pricing changes).

**Safety**

- No payment settings or credentials modified.

---

### P5-11 — Staging API has Student actor helpers + progress overview

| Field | Detail |
|-------|--------|
| **Audit status** | **BLOCKED** |
| **Reason** | Staging deploy package is **PREP READY** but **not executed**; this audit did not restart or smoke staging |

**Prep evidence (tracker, read-only confirmation)**

- Package scoped to `server/src/learning/learning.routes.ts` (`progressOverviewAccess`, actor helpers).
- Target: local isolated staging `http://127.0.0.1:4100/api` / LAN `192.168.1.230:4100` — **not** production.
- EAS profile named `staging` points at **production** API — must not be used for isolated staging.
- Unrelated worktree diff on `payment.service.ts` flagged for exclusion from R-01/R-02 package.
- DB migrations: **none** required for R-01/R-02.

**Missing evidence**

- Owner-approved staging restart.
- Post-restart smoke: Student JWT → lessons / level-1 / certificates / progress overview / daily-challenge; foreign 403; history/CW still blocked.

**Release blocker**

- Yes — blocks device verification of R-01/R-02 and E-VC39-01…03 on staging-pointed APK.

---

### P5-12 — Production API (`api.siwiapp.shop`) same helpers

| Field | Detail |
|-------|--------|
| **Audit status** | **BLOCKED** |
| **Reason** | Explicit production approval required; staging ≠ production; not interchangeable |

**Missing evidence**

- Production deploy of Student actor helpers + `progressOverviewAccess`.
- Production smoke against `https://api.siwiapp.shop/api` with Student JWT.

**Release blocker**

- Yes — production Student Home daily goal / achievements / lessons stability depend on this after staging sign-off.

**Safety**

- This audit did **not** probe or modify production.

---

## 4. Tests executed this audit (actual results)

### Backend (Vitest, local `DATABASE_URL` only)

| Suite | Result |
|-------|--------|
| `server/tests/student-learning-jwt.test.ts` | **13/13 PASS** |
| `server/tests/grade-access.test.ts` | **15/15 PASS** |
| `server/tests/auth.test.ts` | **8/8 PASS** |
| `server/tests/parent-gate-pin.test.ts` | **2/2 PASS** |
| `server/tests/dual-payment.test.ts` + `content-grade-gate.test.ts` | **2 files / 17 PASS** (combined run) |
| Combined Phase 5 batch (jwt + dual-payment + grade-access + content-grade + auth + parent-gate) | **6 files / 55 PASS** |

**Failures:** none in suites above.

### Mobile (tsx unit)

| Suite | Result |
|-------|--------|
| `apps/mobile/services/student-home-stats.test.ts` | **PASS** (`ok`) |
| `apps/mobile/services/challenge-world-visibility.test.ts` | **PASS** (`ok`) |
| `apps/mobile/services/session.test.ts` | **PASS** (`ok`) |

### Not executed (by design / safety)

- Staging API restart or smoke against `:4100` as a deploy action.
- Production API verification against `api.siwiapp.shop`.
- Migrations, seeds, APK build/install.
- Payment live charges.

---

## 5. Source files inspected (read-only)

| Area | Paths |
|------|--------|
| Learning routes / actors | `server/src/learning/learning.routes.ts` |
| Progress / achievements / IST | `server/src/learning/progress-rewards.ts`, `learning.service.ts` (`kolkataDayBounds`) |
| Certificates | `server/src/learning/certificates.ts` |
| Challenges auth | `server/src/challenges/challenges.routes.ts` |
| Mobile Home / Rewards | `apps/mobile/app/(tabs)/home.tsx`, `rewards.tsx`, `rewards-all.tsx` |
| Client helpers / tests | `student-home-stats.test.ts`, `challenge-world-visibility.ts` (+ test), `session.test.ts` |
| INT tests | `student-learning-jwt.test.ts`, `dual-payment.test.ts`, `grade-access.test.ts`, `content-grade-gate.test.ts`, `auth.test.ts`, `parent-gate-pin.test.ts` |
| Tracker / VC39 evidence | `LEARNWISE_7_PHASE_MASTER_TRACKER.md`, `LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` |

Schema/migrations: reviewed only as needed for auth/progress behaviour; **no migration or seed executed**.

---

## 6. Defects and release blockers

### Defects (source vs environment)

| ID | Topic | Source | Staging | Production | Device |
|----|-------|--------|---------|------------|--------|
| E-VC39-01 | Student lessons JWT | Fixed locally | Pending deploy | Pending | Pending APK |
| E-VC39-02 | Student certificates JWT | Fixed locally | Pending | Pending | Pending |
| E-VC39-03 | Student level-1 JWT | Fixed locally | Pending | Pending | Pending |
| E-VC39-04 | Home stats | Unit + Home wiring | Pending | Pending | Pending APK |
| R-01 | Daily goal Students | Closed (source+INT) | Pending confirm | Pending | Pending |
| R-02 | Achievements Students | Closed (source+INT) | Pending confirm | Pending | Pending |
| PAY-DEF-01 | Dual-payment test | Closed | N/A | N/A | N/A |

### Release blockers (Phase 5)

1. **P5-11** — Staging API not yet updated / smoke-tested with Student actor helpers + progress overview.  
2. **P5-12** — Production API not approved for the same helpers.  
3. **Device confirm chain** — QA APK against staging (then later production) required for P5-04/05/06 device closure (Phase 7), blocked until P5-11.

No **FAIL** statuses on P5-01…P5-10 local contracts in this audit.

---

## 7. Overall status totals

| Status | Count | Points |
|--------|------:|--------|
| **COMPLETE** | **7** | P5-01, P5-02, P5-03, P5-07, P5-08, P5-09, P5-10 |
| **PARTIAL** | **3** | P5-04, P5-05, P5-06 |
| **FAIL** | **0** | — |
| **BLOCKED** | **2** | P5-11, P5-12 |
| **NOT VERIFIED** | **0** | — |

| Metric | Value |
|--------|--------|
| Points audited | **12 / 12** |
| Phase 5 overall | **PARTIAL / not closed** — local backend+INT strong; staging+prod gated |
| Aligned with tracker ~80%? | **Yes** — local PASS dense; P5-11/12 block closure |

### Summary table (audit verdict)

| ID | Exact test case | Audit status |
|----|-----------------|--------------|
| P5-01 | Student JWT lessons APIs | **COMPLETE** |
| P5-02 | Student JWT certificates APIs | **COMPLETE** |
| P5-03 | Student JWT level-1 APIs | **COMPLETE** |
| P5-04 | Home statistics aggregation (client) | **PARTIAL** |
| P5-05 | Daily-goal “today” for Students | **PARTIAL** |
| P5-06 | Achievements / full Rewards API for Students | **PARTIAL** |
| P5-07 | Progress sync (groups payload) | **COMPLETE** |
| P5-08 | API error handling (401/403 not 500 on Student) | **COMPLETE** |
| P5-09 | Parent vs Student authorization | **COMPLETE** |
| P5-10 | Dual-payment seat create regression | **COMPLETE** |
| P5-11 | Staging API has Student actor helpers + progress overview | **BLOCKED** |
| P5-12 | Production API (`api.siwiapp.shop`) same helpers | **BLOCKED** |

---

## 8. Dependencies (no work started)

1. Owner approval to run **staging** deploy/restart command from the master tracker package.  
2. Post-staging smoke (Student JWT lessons, level-1, certificates, progress overview, daily-challenge).  
3. Owner approval for **QA APK** (Phase 7) pointed at staging LAN API.  
4. Separate later approval for **production** (`api.siwiapp.shop`) — P5-12.  
5. Do not use EAS profile `staging` for isolated staging (points at production API).

---

## 9. Confirmation — no changes made

This audit:

- Did **not** modify application source, tests, or the master tracker.  
- Did **not** deploy, restart production/staging services, or change env/payment config.  
- Did **not** run migrations or seeds.  
- Did **not** create/alter production data or Grade 1 content.  
- Did **not** build or install APKs.  
- Did **not** commit or push.  
- Ran **local** Vitest/tsx only against the developer local database configuration.  
- Created **only** this report file: `docs/PHASE_5_BACKEND_API_DATA_AUDIT.md`.

**STOP** — awaiting owner review. No fixes implemented.
