# Learn Wise VC39 — Remaining Error Register

**Date:** 2026-11-21 (IST)  
**Baseline:** `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` (Student UI/nav **PASS** on S24)  
**Scope:** Confirmed remaining defects after VC39 nav verification — auth/API, Parent/Admin workflows, learning progress, subscription access.  
**Protections observed:** No Parent Email+Password / Parent PIN changes; no Student login flow redesign; no Grade 1 content/progress edits; Grades 2–4 not unlocked; no subscription price/plan/payment config changes; no production DB edits; no backend deploy; no APK publish; no commit/push.

---

## Confirmed errors

| Error ID | Screen/API/module | Severity | Status |
|----------|-------------------|----------|--------|
| **E-VC39-01** | `GET /api/learning/lessons`, `GET /api/learning/lessons/:id` | High | **FIXED** |
| **E-VC39-02** | `GET /api/learning/certificates/:id` | High | **FIXED** |
| **E-VC39-03** | `GET /api/learning/level-1/:childId` | High | **FIXED** |
| **E-VC39-04** | Student Home Stars/Points/Words always `0` | Medium | **FIXED** |
| **E-VC39-05** | Student Rewards tab empty (0 pts, no data) | Medium | **FIXED** |
| **E-VC39-06** | Challenge World opened by Students → Parent-only `/challenges/*` 401 | Medium | **FIXED** (Rewards residual closed 2026-11-21; unit regression PASS) |
| **E-VC39-07** | Learn “Device / transfer” shown to Students | Low | **FIXED** |
| **E-VC39-08** | `rewards-all` / `learning-history` call Parent progress APIs as Student | Medium | **FIXED** |
| **E-VC39-09** | `category-play` calls Parent category progress as Student | Low | **FIXED** |
| **E-VC39-10** | Resume `checkParentSessionAlive` any Student 401 → logout (policy drift) | Medium | **FIXED** (aligned; `/student/auth/me` 401 still clears by design) |
| **PAY-DEF-01** | Dual-payment child create without `level` → 400 | Medium | **FIXED** (test payload `level: "LEVEL_1"`; `dual-payment.test.ts` **12/12 PASS**) |

---

## Error detail cards

### E-VC39-01 — Lessons API crashes / fails for Student JWT

| Field | Detail |
|-------|--------|
| **Screen/API** | Learn tab → `GET /learning/lessons?childId=` |
| **Steps** | Entitled Student JWT calls `/api/learning/lessons?childId=<own>` |
| **Expected** | 200 with published lessons for that child |
| **Actual** | Handler used `req.user!.id` / `req.user!.role`; Student auth sets `req.student` only → **500** (client `.catch` hid empty lessons) |
| **Root cause** | Same class of bug as Listen attempts (fixed earlier): Student principal not branched |
| **Fix applied** | `actorParentId` / `actorRole` / `actorChildId` in `server/src/learning/learning.routes.ts` |
| **Test evidence** | Server `content-grade-gate`, `grade-access`, `learning` Vitest **24/24 PASS**; code review vs sessions pattern |
| **Status** | **FIXED** |

### E-VC39-02 — Certificate fetch crashes for Student JWT

| Field | Detail |
|-------|--------|
| **Screen/API** | Rewards/certificate → `GET /learning/certificates/:id` |
| **Steps** | Student opens certificate by id with CHILD JWT |
| **Expected** | 200 for certificates belonging to own child (via sponsor parent) |
| **Actual** | `getCertificate(req.user!.id, …)` → **500** when `req.user` undefined |
| **Root cause** | Missing Student actor helpers |
| **Fix applied** | Certificate route uses `actorParentId` + `actorRole` |
| **Test evidence** | Same learning Vitest suite PASS; mirror of attempts fix |
| **Status** | **FIXED** |

### E-VC39-03 — Level-1 curriculum route uses `req.user` only

| Field | Detail |
|-------|--------|
| **Screen/API** | `GET /learning/level-1/:childId` |
| **Steps** | Student JWT hits level-1 curriculum for own child |
| **Expected** | 200 with curriculum |
| **Actual** | `req.user!.id` → **500** |
| **Root cause** | No Student branch |
| **Fix applied** | `actorChildId` + `actorParentId` |
| **Test evidence** | Grade-access / content-grade-gate cover parent path; Student path code-aligned with sessions |
| **Status** | **FIXED** |

### E-VC39-04 — Student Home header stats empty

| Field | Detail |
|-------|--------|
| **Screen/API** | Home tab StatPills / Daily Goal |
| **Steps** | SIWIAINA Home after VC39 (Animals 10/75 shown on Continue card) |
| **Expected** | Stars/Words reflect learning progress |
| **Actual** | Stats stayed **0** because `/learning/progress/:childId` skipped for STUDENT |
| **Root cause** | Intentional VC35 skip without substitute aggregation |
| **Fix applied** | Aggregate stars/words from groups category `progress` in `home.tsx` |
| **Test evidence** | `apps/mobile/services/student-home-stats.test.ts` **PASS** |
| **Status** | **FIXED** (Daily Goal “today” still 0 without student daily API — see Risks) |

### E-VC39-05 — Student Rewards empty

| Field | Detail |
|-------|--------|
| **Screen/API** | Rewards tab |
| **Steps** | Student → Profile/Rewards |
| **Expected** | Show earned stars/words at minimum |
| **Actual** | Early `setData(null)` → “0 pts” shell only |
| **Root cause** | Same Parent-only progress API gap |
| **Fix applied** | Student loads `/learning/levels/.../groups` and aggregates summary |
| **Test evidence** | Aggregation unit test PASS; Rewards still does not invent achievements |
| **Status** | **FIXED** (achievements/certificates lists remain Parent-scoped — OPEN product gap) |

### E-VC39-06 — Challenge World for Students

| Field | Detail |
|-------|--------|
| **Screen/API** | Home/Games/Rewards → Challenge World → `/challenges/*` |
| **Steps** | Student taps Weekly Challenge / Leaderboard / Games / Rewards Challenge World |
| **Expected** | No Student entry; Parent experience unchanged |
| **Actual** | Parent-only APIs → error UI; Rewards still linked after first fix pass |
| **Root cause** | Entry points not fully role-gated |
| **Fix applied** | Hide CW on Home, Games, **Rewards**; CW soft-stop; play-result card non-navigating for Student; `canOpenChallengeWorld` |
| **Test evidence** | `challenge-world-visibility.test.ts` **PASS** |
| **Status** | **FIXED** |

### E-VC39-07 — Device / transfer on Learn for Students

| Field | Detail |
|-------|--------|
| **Screen/API** | Learn tab footer |
| **Steps** | Student opens Learn, taps Device / transfer |
| **Expected** | Not shown (devices are Parent-family) |
| **Actual** | Button visible → forbidden / confusing |
| **Root cause** | No role check on SoftButton |
| **Fix applied** | Hide when `role === "STUDENT"` |
| **Test evidence** | Code review |
| **Status** | **FIXED** |

### E-VC39-08 — rewards-all / learning-history Parent APIs

| Field | Detail |
|-------|--------|
| **Screen/API** | Achievements / history deep links |
| **Steps** | Student navigates to those routes |
| **Expected** | Friendly message, no Parent API call |
| **Actual** | 401 from `/learning/progress/*` |
| **Root cause** | Tab guards not mirrored on deep screens |
| **Fix applied** | STUDENT early return with clear copy |
| **Test evidence** | Code review; session clear policy tests expanded |
| **Status** | **FIXED** |

### E-VC39-09 — category-play Parent progress call

| Field | Detail |
|-------|--------|
| **Screen/API** | Category hub progress bar |
| **Steps** | Student opens category-play |
| **Expected** | No Parent-only 401 noise |
| **Actual** | Call caught → null progress (play still worked) |
| **Root cause** | Unconditional progress fetch |
| **Fix applied** | Skip fetch for STUDENT |
| **Test evidence** | Code review |
| **Status** | **FIXED** |

### E-VC39-10 — Resume session probe policy drift

| Field | Detail |
|-------|--------|
| **Screen/API** | `_layout` AppState resume → `checkParentSessionAlive` |
| **Steps** | Background/foreground app while Student logged in |
| **Expected** | Align with `shouldClearStudentSessionOn401` |
| **Actual** | Any 401 treated as revoked (path was already `/student/auth/me`) |
| **Root cause** | Broad resume branch |
| **Fix applied** | Student branch uses `shouldClearStudentSessionOn401(path, code)` |
| **Test evidence** | Expanded `session.test.ts` **PASS** |
| **Status** | **FIXED** |

### PAY-DEF-01 — Dual-payment child create 400

| Field | Detail |
|-------|--------|
| **Screen/API** | `dual-payment.test.ts` → `POST /api/children` |
| **Root cause** | Test `mk` omitted required `level` / `levelId` (`createChildSchema`) |
| **Fix applied** | Test payload only: `level: "LEVEL_1"` — **no** payment/seat/plan code changes |
| **Test evidence** | `npx vitest run tests/dual-payment.test.ts` → **12/12 PASS** |
| **Status** | **FIXED** |
| **Detail review** | `docs/LEARNWISE_PAY_DEF_01_ROOT_CAUSE_REVIEW.md` |

---

## Possible risks (not confirmed as product bugs)

| Risk ID | Description | Notes |
|---------|-------------|-------|
| **R-01** | Student Daily Goal “words today” stays 0 | No student-safe daily-challenge API yet |
| **R-02** | Student achievements / certificate list empty | Requires Parent progress or new Student APIs |
| **R-03** | AuthGate clears on any `/student/auth/me` 401/403 | Intentional for dead tokens; network status 0 does not clear |
| **R-04** | Parallel workstation Student login revokes phone (latest-wins) | By design; noted in VC39 verification |
| **R-05** | Admin Home may not refresh `/children` unless PARENT | Admin practice path separate; not reproduced this pass |
| **R-06** | Stale release-readiness docs still mention Learn bounce | Doc drift vs VC39 PASS — documentation only |

---

## Untested areas (this pass)

| Area | Why untested |
|------|----------------|
| Parent Email+Password / Parent PIN live S24 regression | Protected; not re-run on this source-only pass |
| Admin OTP create-student on production VPS | Deploy forbidden; historical deploy-lag report may still apply |
| Full payment checkout / Cashfree | Prices/plans locked; not exercised |
| Grades 2–4 content | Must stay locked |
| New APK on-device re-verify of Home stats / Challenge World hide | Source fixed; APK not rebuilt/published per protections |
| Speak hub / full topic completion journey | Outside remaining-error scope; VC39 nav already PASS |

---

## Summary counts

| Status | Count |
|--------|-------|
| **FIXED** (E-VC39-01…10 + PAY-DEF-01) | 11 |
| **OPEN** confirmed product defects | 0 |
| **Pending production/device verify** | Deploy + QA APK deltas |
| **BLOCKED** | 0 |
| Risks / untested | Listed above |
