# LEARN WISE — Phase 6 Supplemental 13-Point Audit  
## Student JWT, auth separation, privacy & password/login-tab

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Mode** | **READ-ONLY AUDIT** |
| **Authoritative Phase 6 (unchanged)** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` → **P6-01…P6-08** only |
| **This document** | Supplemental checklist **SP6-01…SP6-13** (does **not** renumber or replace P6-*) |
| **Checklist source** | Task brief verification themes for this audit (no prior numbered SP6 file in tracker; numbering fixed here for traceability) |
| **Code / tracker / deploy / APK / DB?** | **No modifications** |

---

## Checklist (exact names & numbering)

| No. | ID | Exact point name |
|----:|----|------------------|
| 1 | SP6-01 | Student JWT integration |
| 2 | SP6-02 | Student / Parent role separation |
| 3 | SP6-03 | Invalid Student token handling |
| 4 | SP6-04 | Foreign-child access protection (403) |
| 5 | SP6-05 | Parent-only API protection |
| 6 | SP6-06 | Daily-goal “today” for Students |
| 7 | SP6-07 | Achievements / Rewards for Students |
| 8 | SP6-08 | Secure token storage |
| 9 | SP6-09 | Child data privacy / isolation |
| 10 | SP6-10 | Student password change persistence |
| 11 | SP6-11 | Login tab remains Student after password change |
| 12 | SP6-12 | Student 401 session clear policy |
| 13 | SP6-13 | Challenge World Student gating |

**Statuses used:** COMPLETE · PARTIAL · PENDING · BLOCKED · NOT VERIFIED  
COMPLETE requires supporting local evidence in this audit (device/staging called out separately).

---

## Point-by-point findings

### SP6-01 — Student JWT integration

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local INT) |
| **Source** | `requireUserOrStudentAuth`; `actorChildId` / `actorParentId` in `server/src/learning/learning.routes.ts`; `POST /student/auth/login`, `GET /student/auth/me` |
| **APIs** | Lessons, certificates/:id, level-1, progress overview |
| **Tests** | `server/tests/student-learning-jwt.test.ts` — lessons/level-1/certs **200** for own child — **13/13 suite PASS** this audit (with phase2 = 21) |
| **Staging / live / device** | Staging/prod deploy of routes still gated (master **P5-11/P5-12**); device on VC40 **NOT VERIFIED** |
| **Gap** | Live API may lag local source |

---

### SP6-02 — Student / Parent role separation

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local source + INT) |
| **Source** | `AuthGate.tsx`: STUDENT → `/student/auth/me`; Parent/Admin → `/auth/me`. Login modes Student/Parent/Admin on `login.tsx` |
| **Tests** | JWT suite: Parent can read same certificate; Student JWT on `/auth/me` historically 401 (design). `phase2-auth-session-pending` Admin/Student non-interference — **PASS** |
| **Device** | VC39 Student vs Parent chrome **PASS** (prior); post–login-intent APK **NOT VERIFIED** |

---

### SP6-03 — Invalid Student token handling

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local INT) |
| **Source** | Invalid bearer → **401** on learning routes; `api.ts` `handleAuthFailure` |
| **Tests** | `student-learning-jwt`: “rejects invalid Student bearer with 401” — **PASS** |
| **Device** | Wrong-password UI copy verified VC39; dead-token bounce **NOT VERIFIED** on VC40 |

---

### SP6-04 — Foreign-child access protection (403)

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local INT) |
| **Source** | `actorChildId` + `progressOverviewAccess` foreign check |
| **Tests** | Lessons / level-1 / progress foreign child → **403** — **PASS** |
| **Device** | Optional smoke **NOT VERIFIED** |

---

### SP6-05 — Parent-only API protection

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local INT) |
| **Source** | `progressReadRoles` on history/weak-words/category progress/cert list; `challenges.routes.ts` `requireAuth` (User JWT) |
| **Tests** | Student history → **401/403**; challenges overview → **401** — **PASS** in `student-learning-jwt` |
| **Device** | CW hide + history message — source ready; VC40 **NOT VERIFIED** |

---

### SP6-06 — Daily-goal “today” for Students

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Source** | `progressOverviewAccess`; `kolkataDayBounds` / `Asia/Kolkata`; Home fetches `/learning/progress/:id` for STUDENT (`home.tsx`) |
| **Tests** | Progress overview daily timezone/target/wordsLearnedToday — **PASS** local INT; `student-home-stats.test.ts` → **ok** |
| **Staging / device** | **Requires staging API** with this `learning.routes` + **VC40** device confirm (VC39 showed 0/5 pre-fix) |
| **Defect** | R-01 closed in source; open on undeployed envs |

---

### SP6-07 — Achievements / Rewards for Students

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Source** | Same overview returns `ACHIEVEMENT_CATALOG` board; `rewards.tsx` / `rewards-all.tsx` Student fetch |
| **Tests** | Achievements array length > 0 — **PASS** local INT |
| **Staging / device** | Staging deploy + VC40 Rewards/See-all **NOT VERIFIED** |
| **Defect** | R-02 closed in source |

---

### SP6-08 — Secure token storage

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (source inspect) |
| **Source** | `apps/mobile/services/secure.ts` — `expo-secure-store` for `lr_access_token`, refresh, user JSON; web falls back to memory/localStorage |
| **Tests** | No dedicated SecureStore instrumented test — **TEST MISSING** (platform). Policy evidenced by code path + session unit tests. |
| **Device** | Keystore behavior on S24 **NOT VERIFIED** this pass |
| **Gap** | Optional instrumented SecureStore smoke on device |

---

### SP6-09 — Child data privacy / isolation

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local INT) · essentials only |
| **Source** | Own-child only for Student; foreign 403/404; Parent PIN gate on adult screens; privacy request Parent path |
| **Tests** | Foreign child 403; cert foreign 404; overlaps P6-05 / master P6-05 |
| **Device** | Full P6-08 essentials checklist still open on master Phase 6 |
| **Gap** | Broader privacy export/deletion = separate program |

---

### SP6-10 — Student password change persistence

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** (local INT) |
| **Source** | `changeStudentPassword` in `student-auth.service.ts` — hash update + post-write verify; `POST /student/auth/change-password` |
| **Tests** | `phase2-auth-session-pending` Point 6 — change **200**, old temp **401**, new **200** — **PASS** (full suite 8/8 this audit) |
| **Live / device** | Phone/prod may lag until **API deploy** + **VC40**; operator reports still possible on old APK |
| **Gap** | Staging/prod smoke after deploy |

---

### SP6-11 — Login tab remains Student after password change

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Source** | `saveLoginIntent` / `login-intent.ts` / `login-href.ts`; `student-change-password.tsx`; AuthGate/`_layout` unauthorized → `mode=student` |
| **Tests** | `apps/mobile/services/login-intent.test.ts` → **ok** |
| **Device** | Requires **VC40** (fix not in VC39) — **NOT VERIFIED** |
| **Gap** | Device proof after APK install |

---

### SP6-12 — Student 401 session clear policy

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Source** | `shouldClearStudentSessionOn401` — clear only on `SESSION_REVOKED` or `/student/auth/*`; Learn skips Parent `/devices/register` |
| **Tests** | `session.test.ts` → **ok** |
| **Device** | Resume / Parent-only 401 smoke = master **P6-04** — **NOT VERIFIED** on VC40 |
| **Defect** | E-VC39-10 fixed in source |

---

### SP6-13 — Challenge World Student gating

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Source** | `canOpenChallengeWorld` — STUDENT hidden; API `requireAuth` → Student **401** |
| **Tests** | `challenge-world-visibility.test.ts` → **ok**; JWT challenges **401** — **PASS** |
| **Device** | VC39 still showed CW (pre-fix); VC40 **NOT VERIFIED** |
| **Defect** | E-VC39-06 source fixed |

---

## Tests executed this audit (actual)

### Mobile (repo root)

```text
node --import tsx apps/mobile/services/session.test.ts
→ session.test.ts: ok

node --import tsx apps/mobile/services/student-home-stats.test.ts
→ student-home-stats.test.ts: ok

node --import tsx apps/mobile/services/challenge-world-visibility.test.ts
→ challenge-world-visibility.test.ts: ok

node --import tsx apps/mobile/services/login-intent.test.ts
→ login-intent.test.ts: ok
```

### Backend (server/)

```text
node ../node_modules/vitest/vitest.mjs run ^
  tests/student-learning-jwt.test.ts ^
  tests/phase2-auth-session-pending.test.ts
```

**Result:** Test Files **2 passed** · Tests **21 passed** · **0 failed**  
(Includes Student JWT lessons/certs/level-1/progress/daily/achievements/foreign 403/invalid 401/Parent-only history+CW; Phase 2 password change + Admin student lifecycle.)

### Not executed (by design)

- Staging API restart / smoke  
- Production `api.siwiapp.shop` probe  
- VC40 / S24 device matrices  

---

## Evidence paths (local)

| Area | Paths |
|------|--------|
| Learning Student actors | `server/src/learning/learning.routes.ts` |
| Student auth / password | `server/src/student-auth/student-auth.service.ts`, `student-auth.routes.ts` |
| Session policy | `apps/mobile/services/session.ts`, `api.ts` |
| AuthGate | `apps/mobile/components/AuthGate.tsx` |
| Secure storage | `apps/mobile/services/secure.ts` |
| Login intent / tab | `login-intent.ts`, `login-href.ts`, `student-change-password.tsx`, `login.tsx` |
| CW visibility | `apps/mobile/services/challenge-world-visibility.ts` |
| Home / Rewards | `apps/mobile/app/(tabs)/home.tsx`, `rewards.tsx`, `rewards-all.tsx` |
| INT tests | `server/tests/student-learning-jwt.test.ts`, `phase2-auth-session-pending.test.ts` |
| Unit tests | `session.test.ts`, `student-home-stats.test.ts`, `challenge-world-visibility.test.ts`, `login-intent.test.ts` |

---

## 13-point status table

| No. | ID | Point name | Status | Local evidence | Staging | Device |
|----:|----|------------|--------|----------------|---------|--------|
| 1 | SP6-01 | Student JWT integration | **COMPLETE** | JWT 13/13 | Pending deploy | NOT VERIFIED |
| 2 | SP6-02 | Student / Parent role separation | **COMPLETE** | AuthGate + INT | — | Prior VC39; VC40 NV |
| 3 | SP6-03 | Invalid Student token handling | **COMPLETE** | Invalid bearer 401 | — | NOT VERIFIED |
| 4 | SP6-04 | Foreign-child access (403) | **COMPLETE** | Foreign 403 PASS | — | NOT VERIFIED |
| 5 | SP6-05 | Parent-only API protection | **COMPLETE** | History/CW 401 PASS | — | NOT VERIFIED |
| 6 | SP6-06 | Daily-goal for Students | **PARTIAL** | INT + unit PASS | **Required** | VC40 required |
| 7 | SP6-07 | Achievements / Rewards | **PARTIAL** | INT PASS | **Required** | VC40 required |
| 8 | SP6-08 | Secure token storage | **COMPLETE** | SecureStore code | — | Keystore NV |
| 9 | SP6-09 | Child data privacy / isolation | **COMPLETE** | Isolation INT | — | Essentials via P6-08 |
| 10 | SP6-10 | Student password persistence | **COMPLETE** | Phase2 Point 6 PASS | Deploy smoke | VC40 NV |
| 11 | SP6-11 | Login tab after password change | **PARTIAL** | login-intent unit PASS | — | **VC40 required** |
| 12 | SP6-12 | Student 401 session policy | **PARTIAL** | session.test PASS | — | **VC40 / P6-04** |
| 13 | SP6-13 | Challenge World Student gating | **PARTIAL** | Unit + JWT 401 | — | **VC40 required** |

### Totals

| Status | Count |
|--------|------:|
| COMPLETE | **8** |
| PARTIAL | **5** |
| PENDING | **0** |
| BLOCKED | **0** |
| NOT VERIFIED | **0** (as sole status; device legs noted inside PARTIAL/COMPLETE rows) |

---

## Unresolved gaps

1. **Staging API** not restarted with Student `progressOverviewAccess` → SP6-06 / SP6-07 device truth blocked.  
2. **VC40 APK** not built/installed → SP6-11, SP6-12, SP6-13, and device legs of SP6-06/07 open.  
3. **Production API** may still lack Student progress helpers (P5-12).  
4. **SecureStore** device keystore smoke not run.  
5. Master **P6-01…P6-08** remains separate; this supplemental audit does not close them.

---

## Next recommended action

1. Owner approve **staging** deploy of `learning.routes` (progress overview) — unlocks honest SP6-06/07 confirm.  
2. Owner approve **VC40** APK (include login-intent + session policy) — unlocks SP6-11…13 device close.  
3. Device smoke checklist: daily goal, achievements, Student tab after password change, CW hidden, session resume.  
4. Keep master Phase 6 completion plan for P6-02/03/04/07/08 as separate track.

---

## Confirmation

- No application source changes.  
- No change to master tracker P6-01…P6-08.  
- No deploy, DB, APK, payment, commit, or secrets exposed.  
- Created: `docs/PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md`.

---

## Recheck — remaining PARTIAL points (2026-11-22, local only)

**Mode:** READ-ONLY source + safe automated tests. **No status promotions to COMPLETE** (staging/device still required).

### SP6-06 — Daily-goal “today” for Students

| Layer | Evidence |
|-------|----------|
| **Backend source** | `progressOverviewAccess` in `learning.routes.ts` (Student own-child only); overview returns `summary.daily` via `kolkataDayBounds` / `Asia/Kolkata` |
| **Mobile source** | `home.tsx` fetches `/learning/progress/${active.id}` for STUDENT; `DailyGoalCard` bound to overview daily fields |
| **Local tests (this recheck)** | `student-learning-jwt` → `GET /learning/progress/:childId returns daily goal (IST) + achievements…` **PASS**; `daily-challenge allowed` **PASS**; `student-home-stats.test.ts` → **ok** |
| **Staging** | Deploy of `learning.routes` **not executed** — still **Required** |
| **Device** | VC40 Home daily goal **NOT VERIFIED** |
| **Status after recheck** | **PARTIAL** (unchanged) |

### SP6-07 — Achievements / Rewards for Students

| Layer | Evidence |
|-------|----------|
| **Backend source** | Same progress overview returns `achievements` catalog board |
| **Mobile source** | `rewards.tsx` / `rewards-all.tsx` Student progress overview fetch |
| **Local tests (this recheck)** | Same JWT test asserts `achievements.length > 0` — **PASS** |
| **Staging / device** | Staging + VC40 Rewards **NOT VERIFIED** |
| **Status after recheck** | **PARTIAL** (unchanged) |

### SP6-11 — Login tab remains Student after password change

| Layer | Evidence |
|-------|----------|
| **Mobile source** | `student-change-password.tsx` `saveLoginIntent({ mode: "student" })` before `clearSession`; `login-href.ts` / `login-intent.ts`; AuthGate/`_layout`/`index` resolve Student href |
| **Local tests (this recheck)** | `login-intent.test.ts` → **ok** (`mode=student`, `passwordUpdated=1`, `studentLoginId` query) |
| **Device** | VC40 required — fix not in VC39 — **NOT VERIFIED** |
| **Status after recheck** | **PARTIAL** (unchanged) |

### SP6-12 — Student 401 session clear policy

| Layer | Evidence |
|-------|----------|
| **Mobile source** | `shouldClearStudentSessionOn401` — clear only on `SESSION_REVOKED` or `/student/auth/*`; Learn skips Parent `/devices/register` for STUDENT |
| **Local tests (this recheck)** | `session.test.ts` → **ok** (devices/register false; student/auth true; progress/challenges/auth/me false) |
| **Device** | Resume / Parent-only 401 smoke = master **P6-04** / **P7-06** — **NOT VERIFIED** |
| **Status after recheck** | **PARTIAL** (unchanged) |

### SP6-13 — Challenge World Student gating

| Layer | Evidence |
|-------|----------|
| **Mobile source** | `canOpenChallengeWorld` → STUDENT false; gated in Home / Games / Rewards |
| **Backend source** | `challenges.routes` `requireAuth` → Student JWT **401** |
| **Local tests (this recheck)** | `challenge-world-visibility.test.ts` → **ok**; JWT `challenges/overview` **401** — **PASS** |
| **Device** | VC39 still showed CW pre-fix; VC40 **NOT VERIFIED** |
| **Status after recheck** | **PARTIAL** (unchanged) |

### Recheck totals (supplemental SP6)

| Status | Count | Change |
|--------|------:|--------|
| COMPLETE | **8** | none |
| PARTIAL | **5** | none (local evidence reinforced; staging/device still open) |

### Recheck commands & results

```text
# Mobile (repo root)
node --import tsx apps/mobile/services/session.test.ts → ok
node --import tsx apps/mobile/services/student-home-stats.test.ts → ok
node --import tsx apps/mobile/services/challenge-world-visibility.test.ts → ok
node --import tsx apps/mobile/services/login-intent.test.ts → ok

# Backend (server/)
node ../node_modules/vitest/vitest.mjs run tests/student-learning-jwt.test.ts
→ Test Files 1 passed · Tests 13 passed · 0 failed
```

**STOP** — awaiting owner review.
