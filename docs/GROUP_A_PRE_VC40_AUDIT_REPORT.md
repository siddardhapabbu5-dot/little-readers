# LEARN WISE — Group A Complete Local Audit  
## Pre–VC40 (read-only)

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Mode** | **READ-ONLY** — source, API contracts, automated tests |
| **Authority** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` (IDs preserved) |
| **Supplemental** | SP6-*, SP7-* kept separate; this report does **not** rewrite master tracker rows |
| **Code / deploy / APK / DB / commit?** | **None** |

**Status key:** COMPLETE · PARTIAL · PENDING · BLOCKED · NOT VERIFIED  
**Rule:** Never mark an entire point COMPLETE if staging or device verification is still required for that point’s acceptance.

---

## Executive summary

Group A local source + automated evidence is **strong** for Student progress/JWT, CW gates, login-intent, session 401 policy, grade access, scoring, and Child UI unit contracts. **No item that still needs staging API or S24/VC40 is marked COMPLETE.**  

| Bucket | Count (25 audited rows in §7) |
|--------|------:|
| COMPLETE | **2** (P6-05, P6-06) |
| PARTIAL | **21** |
| PENDING | **0** |
| BLOCKED | **0** |
| NOT VERIFIED | **2** (P6-02, P6-03) |

---

## 1. Phase 3 — Student App & Navigation (points 7–9)

Exact board wording from master tracker Phase 3 (10-point audit board):

| No. | Exact audit point | This audit status | Local evidence | Staging | Device |
|----:|-------------------|-------------------|----------------|---------|--------|
| 7 | Home daily-goal/statistics after latest fix | **PARTIAL** | Home STUDENT fetches `/learning/progress`; `kolkataDayBounds` IST; `student-home-stats` **ok**; JWT daily IST **PASS** | **Required** (`progressOverviewAccess`) | VC40 S24 (VC39 showed 0/5) |
| 8 | Rewards achievements after latest fix | **PARTIAL** | `rewards.tsx` / `rewards-all.tsx` Student overview; JWT achievements length > 0 **PASS** | **Required** | VC40 Rewards |
| 9 | Challenge World visibility on latest APK | **PARTIAL** | `canOpenChallengeWorld`; Home/Games/Rewards gates; CW soft-stop; JWT challenges **401**; visibility unit **ok** | Optional | **VC40 required** (VC39 Games still showed CW) |

**Role guards / APIs inspected**

| Area | Path | Guard / call |
|------|------|----------------|
| Home stats + daily | `apps/mobile/app/(tabs)/home.tsx` | STUDENT: progress + daily-challenge; skip `/challenges/overview` |
| Progress middleware | `server/src/learning/learning.routes.ts` | `progressOverviewAccess` own-child; history stays `progressReadRoles` |
| Rewards | `rewards.tsx`, `rewards-all.tsx` | `/learning/progress/:id`; CW gated |
| CW visibility | `challenge-world-visibility.ts`, `challenge-world.tsx` | STUDENT false; soft-stop without Parent APIs |
| CW backend | `challenges.routes.ts` | `requireAuth` → Student **401** |

**Coverage note:** Local INT/unit cover API + client mapping/gates. They do **not** replace S24 screenshots against staging API.

---

## 2. Phase 4 — Child UI (T-UI-01…T-UI-04)

| ID | Exact name | This audit status | Local tests | Hardware still required |
|----|------------|-------------------|-------------|-------------------------|
| T-UI-01 | Four-grade UI implementation | **PARTIAL** | `grade-home.test.ts` **ok**; `grade-access` **15/15**; `content-grade-gate` **5/5** | Four-grade entitled device walkthrough / screenshots |
| T-UI-02 | Accessibility | **PARTIAL** | `accessibility-ui.test.ts` **ok** (role/label/`maxFontSizeMultiplier`) | TalkBack + formal contrast on device |
| T-UI-03 | Android phone/tablet layouts | **PARTIAL** | `layout.test.ts` **ok** (`contentMaxWidth`, breakpoints) | Physical tablet portrait/landscape |
| T-UI-04 | Android TV mode | **PARTIAL** | `tv-grade-theme.test.ts` **ok**; `tv-pairing.test.ts` **9/9** | Android TV / emulator theme confirm |

**Implementation inspected:** `grade-theme.ts`, Home `gradeTheme` + label; `components/ui.tsx` / `kids.tsx` a11y; `layout.ts` + tab `contentMaxWidth`; TV `/tv/me` + `TvRoot` theme path.

**Not in Group A device scope this pass:** T-SEC-07 (server scoring) — still re-run locally as supporting evidence (**PASS**).

---

## 3. Phase 5 — P5-04, P5-05, P5-06

| ID | Exact test case (master) | This audit status | Backend / contract | Local tests | Staging-only |
|----|--------------------------|-------------------|--------------------|-------------|--------------|
| P5-04 | Home statistics aggregation (client) | **PARTIAL** | Client maps overview `summary` + category fallback | `student-home-stats` **ok** | Device after APK |
| P5-05 | Daily-goal “today” for Students | **PARTIAL** | `GET /learning/progress/:childId` → `summary.daily` `Asia/Kolkata`; `progressOverviewAccess` | JWT progress daily **PASS** | Staging deploy of `learning.routes` **not executed** |
| P5-06 | Achievements / full Rewards API for Students | **PARTIAL** | Same overview `achievements` catalog; foreign **403**; history/CW still Parent-only | JWT achievements + foreign 403 + history/CW 401 **PASS** | Same staging + device Rewards |

**Authorization / errors (local INT)**

| Call | Own Student | Foreign | Parent-only sibling |
|------|-------------|---------|---------------------|
| Progress overview | **200** | **403** | — |
| Daily-challenge | **200** | (own only path) | — |
| History | — | — | **401** |
| Challenges overview | — | — | **401** |
| Invalid bearer | **401** | | |

---

## 4. Phase 6 — P6-02…P6-08 + SP6 remaining PARTIALs

### 4a. Master P6-02…P6-08

| ID | Exact name | This audit status | Local verification possible? | Evidence |
|----|------------|-------------------|------------------------------|----------|
| P6-02 | ANR / freeze on core path | **NOT VERIFIED** | No formal ANR harness | Observe Phase 7 / S24 |
| P6-03 | Network interruption recovery | **NOT VERIFIED** | Historically waived (AD-30); no Clumsy run | Optional approved network fault test |
| P6-04 | Secure session / Student 401 policy | **PARTIAL** | Yes (unit) | `session.test.ts` **ok**; device resume still open |
| P6-05 | Student data separation | **COMPLETE** | Yes (INT) | JWT foreign 403/404 **PASS** this audit |
| P6-06 | Secrets not in reports/logs | **COMPLETE** | Yes (doc/policy inspect) | VC39/Group A docs omit secrets; this report scrubbed |
| P6-07 | Permissions / external links (essential) | **PARTIAL** | Source inspect only | `app.json` declares broad Android permissions (incl. contacts/location/mic); **no** device permission UX audit this pass; `Linking.openURL` on agreements/legal |
| P6-08 | Child privacy essentials | **PARTIAL** | Isolation INT + privacy screens exist | Foreign isolation **PASS**; full essentials checklist / export-deletion program **not** device-closed |

### 4b. Supplemental SP6-06, 07, 11, 12, 13

| ID | Exact name | Status | Local | Staging | Device |
|----|------------|--------|-------|---------|--------|
| SP6-06 | Daily-goal “today” for Students | **PARTIAL** | JWT + home-stats **PASS** | Required | VC40 |
| SP6-07 | Achievements / Rewards for Students | **PARTIAL** | JWT achievements **PASS** | Required | VC40 |
| SP6-11 | Login tab remains Student after password change | **PARTIAL** | `login-intent.test.ts` **ok**; `saveLoginIntent` in change-password | — | **VC40** |
| SP6-12 | Student 401 session clear policy | **PARTIAL** | `session.test.ts` **ok**; Learn skips `/devices/register` | — | Resume / P6-04 device |
| SP6-13 | Challenge World Student gating | **PARTIAL** | Visibility unit + JWT 401 **PASS** | — | **VC40** |

*(SP6-01…05, 08–10 not re-opened; prior supplemental COMPLETE local stands — see `PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md`.)*

---

## 5. Defect regression — DEF-01 / DEF-02 / DEF-03

| Defect | Maps to | Status | Local verification | Remaining |
|--------|---------|--------|--------------------|-----------|
| **DEF-01** Student password persistence | SP6-10 / Phase2 Point 6 | **PARTIAL** | `changeStudentPassword` post-write hash verify; `phase2-auth-session-pending` Point 6: change **200**, old **401**, new **200** — **PASS** | Staging/prod API smoke + VC40 login |
| **DEF-02** Login tab preservation | SP6-11 | **PARTIAL** | `login-intent` / `login-href`; student-change-password saves intent before `clearSession` — unit **ok** | VC40: after password change, Student tab + ID prefill |
| **DEF-03** Rewards trophy nav + session | SP7-12 | **PARTIAL** | See checklist below | VC40 S24 Home 🏆 |

### DEF-03 verification matrix (local)

| Check | Result | Evidence |
|-------|--------|----------|
| Student trophy opens `/(tabs)/rewards` | **PASS** (source + unit) | `home.tsx` STUDENT branch; `student-rewards-session.test.ts` |
| Parent/Admin trophy retains Challenge World | **PASS** (source + unit) | `label="Challenge World"` → `/challenge-world`; test asserts |
| Rewards does not trigger logout on progress/challenges 401 | **PASS** (unit policy) | `shouldClearStudentSessionOn401("/learning/progress/…") === false`; challenges false |
| Student session remains valid (policy) | **PASS** (unit) | Same + CW soft-stop; Rewards no `/challenges/` on load |
| HTTP 401 behaviour correct | **PASS** (unit + INT) | Parent-only history/CW **401**; invalid bearer **401**; Student clear only `/student/auth/*` or `SESSION_REVOKED` |
| Device logout regression closed | **NOT VERIFIED** | Needs VC40 S24 |

---

## 6. Tests executed (exact)

### 6.1 Mobile unit (`node --import tsx`, repo root) — **13/13 ok · 0 failed**

| File | Result |
|------|--------|
| `apps/mobile/services/student-home-stats.test.ts` | **ok** |
| `apps/mobile/services/challenge-world-visibility.test.ts` | **ok** |
| `apps/mobile/services/session.test.ts` | **ok** |
| `apps/mobile/services/login-intent.test.ts` | **ok** |
| `apps/mobile/services/student-rewards-session.test.ts` | **ok** |
| `apps/mobile/services/accessibility-ui.test.ts` | **ok** |
| `apps/mobile/services/tv-grade-theme.test.ts` | **ok** |
| `apps/mobile/services/grade-home.test.ts` | **ok** |
| `apps/mobile/services/layout.test.ts` | **ok** |
| `apps/mobile/services/avatar-auth.test.ts` | **PASS** |
| `apps/mobile/services/auth-errors.test.ts` | **OK** |
| `apps/mobile/services/speech-tts-policy.test.ts` | **ok** |
| `apps/mobile/services/word-audio.test.ts` | **ok** |

### 6.2 Backend Vitest (`server/`) — **80 unique tests PASS · 0 failed**

**Batch A — 9 files · 74 tests PASS**

| Suite | Tests | Result |
|-------|------:|--------|
| `phase2-auth-session-pending.test.ts` | 8 | **PASS** (incl. DEF-01 password change) |
| `student-learning-jwt.test.ts` | 13 | **PASS** (progress/daily/achievements/foreign/CW) |
| `grade-access.test.ts` | 15 | **PASS** |
| `content-grade-gate.test.ts` | 5 | **PASS** |
| `parent-gate-pin.test.ts` | 2 | **PASS** |
| `auth.test.ts` | 8 | **PASS** |
| `server-side-scoring.test.ts` | 9 | **PASS** |
| `tv-pairing.test.ts` | 9 | **PASS** |
| `attempt-scoring.test.ts` | 5 | **PASS** |

**Batch B — supporting**

| Suite | Tests | Result |
|-------|------:|--------|
| `learning-play.test.ts` | 6 | **PASS** |
| `attempt-scoring.test.ts` | 5 | **PASS** (re-run; duplicate confirm) |

**Combined unique backend:** **80 PASS** (74 − duplicate recount + `learning-play` 6).  
**Mobile + backend unique this audit:** **93 PASS · 0 FAIL**.

### 6.3 Not executed (restricted / not Group A)

- Staging API restart / smoke S0–S8  
- Production `api.siwiapp.shop` mutation  
- VC40 APK build/install / S24 UI  
- Payment live / Play Console  
- Network fault injection (P6-03)  
- TalkBack / tablet / TV hardware  

### 6.4 Coverage honesty

| Requirement | Covered by automation? | Gap |
|-------------|------------------------|-----|
| Daily goal IST + Student progress auth | Yes (JWT + home-stats) | Staging+device |
| Achievements board for Student | Yes (JWT) | Staging+device |
| CW hidden for Student | Yes (unit + JWT 401) | Device APK |
| Four-grade themes / a11y labels / layout math / TV pair | Yes (units + tv-pairing) | Hardware UX |
| Password persistence | Yes (phase2 INT) | Live deploy smoke |
| Login tab intent | Yes (unit href) | Device after change |
| Trophy → Rewards / no logout on 401 | Yes (student-rewards-session + session) | S24 DEF-03 |
| ANR / network recovery | **No** | P6-02 / P6-03 |
| Permission UX essentials | Inspect only | P6-07 device |

---

## 7. Point-by-point status table (Group A audited set)

| Area | ID | Status |
|------|-----|--------|
| Phase 3 | Point 7 Home daily-goal/statistics | **PARTIAL** |
| Phase 3 | Point 8 Rewards achievements | **PARTIAL** |
| Phase 3 | Point 9 Challenge World visibility | **PARTIAL** |
| Phase 4 | T-UI-01 | **PARTIAL** |
| Phase 4 | T-UI-02 | **PARTIAL** |
| Phase 4 | T-UI-03 | **PARTIAL** |
| Phase 4 | T-UI-04 | **PARTIAL** |
| Phase 5 | P5-04 | **PARTIAL** |
| Phase 5 | P5-05 | **PARTIAL** |
| Phase 5 | P5-06 | **PARTIAL** |
| Phase 6 | P6-02 | **NOT VERIFIED** |
| Phase 6 | P6-03 | **NOT VERIFIED** |
| Phase 6 | P6-04 | **PARTIAL** |
| Phase 6 | P6-05 | **COMPLETE** |
| Phase 6 | P6-06 | **COMPLETE** |
| Phase 6 | P6-07 | **PARTIAL** |
| Phase 6 | P6-08 | **PARTIAL** |
| SP6 | SP6-06 | **PARTIAL** |
| SP6 | SP6-07 | **PARTIAL** |
| SP6 | SP6-11 | **PARTIAL** |
| SP6 | SP6-12 | **PARTIAL** |
| SP6 | SP6-13 | **PARTIAL** |
| Defect | DEF-01 | **PARTIAL** |
| Defect | DEF-02 | **PARTIAL** |
| Defect | DEF-03 | **PARTIAL** |

### Totals (25 audited rows)

| Status | Count |
|--------|------:|
| COMPLETE | **2** |
| PARTIAL | **21** |
| NOT VERIFIED | **2** |
| PENDING | **0** |
| BLOCKED | **0** |

Prior SP6-01…05 / 08–10 COMPLETE local statuses are unchanged in `PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md` (not re-counted above).

---

## 8. Evidence paths

| Area | Paths |
|------|--------|
| Home / daily / trophy | `apps/mobile/app/(tabs)/home.tsx` |
| Rewards | `apps/mobile/app/(tabs)/rewards.tsx`, `rewards-all.tsx` |
| CW | `challenge-world-visibility.ts`, `challenge-world.tsx`, `games.tsx` |
| Session / API | `session.ts`, `api.ts`, `AuthGate.tsx` |
| Login intent / password | `login-intent.ts`, `login-href.ts`, `student-change-password.tsx`, `student-auth.service.ts` |
| Learning routes | `server/src/learning/learning.routes.ts` |
| Grade / layout / a11y / TV | `grade-theme.ts`, `layout.ts`, `components/ui.tsx`, `kids.tsx`, TV app routes |
| Prior audits | `PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md`, `PHASE_7_AUDIT_REPORT.md`, `PHASE_5_*_AUDIT.md` |
| Master | `LEARNWISE_7_PHASE_MASTER_TRACKER.md` (**unchanged**) |

---

## 9. Remaining staging and device dependencies

1. **Staging API** restart with `learning.routes` (`progressOverviewAccess`) — unlocks honest Phase 3 pts 7–8, P5-05/06, SP6-06/07.  
2. **VC40 APK** (login-intent, session policy, CW hide, Student trophy→Rewards) on S24.  
3. Device matrix: daily goal, achievements, CW absent, password change → Student tab, resume 401, DEF-03 trophy, T-UI TalkBack/tablet/TV.  
4. P6-02 ANR observation; P6-03 optional network fault; P6-07 permission UX spot-check.  
5. Production API deploy remains a **separate** later gate (not Group A execute).

---

## 10. Confirmation

- No application source modifications in this audit pass.  
- No staging/production deploy or API restart.  
- No database changes, migrations, or seeds.  
- No APK/AAB build or install.  
- No payment or Play Console actions.  
- No commit or push.  
- No credentials, OTPs, tokens, or secrets exposed.  
- Original Phase 1–7 IDs/descriptions preserved; master tracker **not** edited.  
- Supplemental IDs kept separate.  
- Created: `docs/GROUP_A_PRE_VC40_AUDIT_REPORT.md`.

**STOP** — do not build VC40 until owner approval.
