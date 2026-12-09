# Learn Wise — 7-Phase Master Tracker

**Created:** 2026-11-21 (IST)  
**Purpose:** Single project tracker for development, defect closure, verification, and release readiness.  
**Baseline device:** VC39 Samsung S24 Student UI/nav — `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md`  
**Supporting evidence (do not duplicate):**  
`LEARNWISE_VC39_REMAINING_ERROR_REGISTER.md`, `LEARNWISE_VC39_ERROR_FIX_REPORT.md`, `LEARNWISE_VC39_REGRESSION_TEST_REPORT.md`, `LEARNWISE_VC39_QA_DEPLOYMENT_READINESS.md`, `LEARNWISE_PAY_DEF_01_ROOT_CAUSE_REVIEW.md`

**Status key:** PASS · FAIL · OPEN · BLOCKED · N/A  
**Phase COMPLETE rule:** All applicable required tests PASS with evidence. Source-only fixes ≠ device/production verification.

**Protections:** No Parent Email+Password / PIN changes; no Student login break; no Grade 1 content/progress edits; no Grades 2–4 unlock; no live plan/price changes; no deploy/APK/commit/push without approval.

---

## Roll-up

| Phase | Name | Completion | Phase status |
|------:|------|------------:|--------------|
| 1 | Login / install & app configuration | **100% (7/7 install board)** | **COMPLETED AND CLOSED** (7-point final audit 2026-11-21) |
| 2 | Student app and navigation + Auth/Session board | ~90% | **Auth/Session 9/9 COMPLETE** (2026-11-21); nav device deltas still open |
| 3 | Student app & navigation (10-pt board) + learning | ~70% | **OPEN** — audit board **7 COMPLETE / 3 PENDING** (APK+deploy for 7–9) |
| 4 | Grades, content and access | ~80% | **OPEN** (device grade smoke on next APK) |
| 5 | Backend, APIs and data | ~95% | **P5-12 PASS/COMPLETE** (2026-11-22 prod smoke 10/10); dictionary migrate still separate |
| 6 | Android stability, security, child safety | ~55% | **OPEN** — P6-02/04 PASS; P6-03 PASS_LIGHT; P6-07/08 pending |
| 7 | Final device verification and release | ~90% | **OPEN** — P7-01…10 staging PASS; **P7-11 PARTIAL** (vc42 signed + S24 prod smoke PASS; Play Internal upload BLOCKED) |

**Overall (weighted rough):** ~62% toward release-ready verification.

---

## Phase 1 — Login and account management

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P1-01 | Student ID + Password login (S24) | **PASS** | VC39 S24 verification | — | Do not re-run unless APK/API changes auth |
| P1-02 | Student session restore after force-stop | **PASS** | VC39 S24 | — | Re-smoke on next QA APK only |
| P1-03 | Student logout (Profile) | **PASS** | VC39 / prior Student journey | — | Spot-check next APK |
| P1-04 | Student password change (API/DB) | **PASS** | Password persistence audit + admin-otp student tests | — | No real password resets |
| P1-05 | Student password reset (forgot flow) | **OPEN** | Not in VC39 board | — | Verify when scheduled; no real resets |
| P1-06 | Parent Email + Password (automated) | **PASS** | `auth.test.ts` 8/8 | — | Device smoke on next QA APK |
| P1-07 | Parent Email + Password (S24) | **PASS** | VC41 S24 → Parent PIN gate → Parent home (`exports/final100-s24-stage1/g-03.png`, `parent-home-00.png`) | — | Prod RC re-smoke (P7-11) |
| P1-08 | Parent PIN create/reject/accept | **PASS** | `parent-gate-pin.test.ts` 2/2 | — | Device smoke Phase 7 D6; **do not change PIN** |
| P1-09 | Admin Email + Password | **PASS** | Used in Vitest admin logins / prior Admin reports | — | Spot-check if Admin APK path changes |
| P1-10 | Role separation (Student vs Parent vs Admin) | **PASS** | VC39 Student tab; avatar/JWT rejects; CW gates | — | Keep in regression |

**Phase 1 login %:** ~90% · **Not COMPLETE** (P1-05 forgot-flow still OPEN). P1-07 closed on VC41 S24 staging.

---

### Phase 1 – Installation and App Configuration

#### Phase 1 Final Audit — 7 points (2026-11-21, read-only)

**Mode:** Android app + supporting backend only. No code/DB/deploy/APK/commit. Statuses: COMPLETE · PENDING · BLOCKED · ACCEPTED.

| No. | Original Phase 1 Audit Point | Status |
|----:|------------------------------|--------|
| 1 | Android APK installation | **COMPLETE** |
| 2 | App launches successfully | **COMPLETE** |
| 3 | Package ID `com.littlereaders.app` | **COMPLETE** |
| 4 | Android API connectivity after latest backend changes | **COMPLETE** |
| 5 | App permissions verification | **COMPLETE** |
| 6 | App update and upgrade verification | **COMPLETE** |
| 7 | Image and audio loading verification | **COMPLETE** (+ D-L1-001 **ACCEPTED**) |

**Totals:** Completed **7** · Pending **0** · Blocked **0**

**PHASE 1 – Installation and App Configuration: COMPLETED AND CLOSED.**

---

### Phase 1 – Installation and App Configuration (supporting detail)

**Audit date:** 2026-11-21 (IST) · Final 7-point board closed same day. Historical PASS evidence preserved.

#### A. Completed Items

- Points **1–7** of the Installation and App Configuration board — **COMPLETE** (see Final Audit table above).
- VC39 install on Samsung S24 (`adb install -r`) — preserved **COMPLETE**
- Package ID `com.littlereaders.app` · installed versionCode **39** / versionName `1.0.0` — **COMPLETE**
- Student login / launch / Listen / session restore — VC39 report **COMPLETE**
- D-L1-001 Android TTS — **ACCEPTED**; owner S24 TTS clear/good
- Parent login chrome / PIN automated tests — preserved (out of 7-point board but not regressed)

#### B. Pending Items

None for the **seven** Installation and App Configuration audit points.

(Separate login-matrix items P1-05 / P1-07 remain outside this closed 7-point board if scheduled later.)

#### B2. Prior intermediate notes (superseded by final 7-point board)

| # | Former working label | Final board mapping |
|---|----------------------|---------------------|
| — | API / permissions / upgrade / image-audio deep-dives | Mapped to Points **4–7** above — all **COMPLETE** |

##### Point 4 deep-dive — Image and Audio / D-L1-001 ACCEPTED (Android TTS)

**Owner decision (2026-11-21):** Continue **existing Android TTS** (`expo-speech`). Do **not** integrate paid AI voices or generate MP3 recordings. Keep recorded-`audioUrl` architecture for a possible future phase.

**A. Completed Items**

- Images: prior evidence retained — Grade 1 **750/750** URLs; prod sample **64/64**; staging **750/750**; `VocabVisual` fallback; VC39/VC37 Listen pictures **PASS**.
- Audio design: **D-L1-001 ACCEPTED** — on-device TTS is the official Grade 1 voice (`docs/LEVEL1_DEFECT_REGISTER.md`, `LEVEL1_TTS_DISCLOSURE.md`).
- Implementation preserved: `speech.ts` (KID rate **0.78**, pitch **1.35**, `en-US`, stop-before-speak); `play.tsx` Listen/Spell use `playWordSound` → TTS when no usable `audioUrl`; letters use `speakWord`; UI/nav unchanged; no mandatory downloads.
- Recorded-audio fallback path retained in `word-audio*` for future use (legacy placeholders skipped).
- Inventory: all **750** words non-empty, ASCII English tokens; **10×75** categories; samples from every category reviewed for TTS suitability.
- Automated: `word-audio.test.ts` **PASS**; `speech-tts-policy.test.ts` **PASS**.
- Device TTS: prior VC37/VC39 Listen Play **PASS**; owner personal S24 check 2026-11-21 — voice **clear and good** → Point 4 audio **PASS**.

**B. Pending Items**

| Item | Status |
|------|--------|
| Fresh Samsung S24 TTS pronunciation | **PASS** — owner personal check 2026-11-21: voice **clear and good** (VC39 on SM-S921B) |
| Optional future recorded MP3 library | Out of scope / deferred (architecture retained) |
| Automated ADB Listen navigation this session | Incomplete (login automation flake); **superseded by owner device confirm** |

**C. Open Defects**

No confirmed **open** product defects for Point 4 audio after acceptance.  
**D-L1-001** = **ACCEPTED** (not OPEN).  
No confirmed open image defects.

**D. Evidence**

| Source | Result |
|--------|--------|
| `speech.ts` / `play.tsx` / `word-audio.ts` | TTS primary path; overlap stop; future audioUrl retained |
| Inventory 750 words | 0 empty / 0 non-ASCII; 10 categories |
| `speech-tts-policy.test.ts` | **ok** |
| `word-audio.test.ts` | **ok** (TTS fallback when no/legacy URL) |
| VC37 §4 / VC39 Listen | Prior on-device TTS Play **PASS** |
| Owner S24 check 2026-11-21 | TTS voice **clear and good** |
| `LEVEL1_DEFECT_REGISTER.md` | D-L1-001 **ACCEPTED** |

**E. Phase Status**

Point 4 **PASS**. Phase 1 Installation/App Configuration Point 4 closed for image + approved Android TTS. Do not start Phase 2 until owner asks.

**F. Next Action**

Optional: publish parent/store TTS disclosure copy from `LEVEL1_TTS_DISCLOSURE.md`. Proceed only when owner starts the next phase/task.

#### C. Open Defects

| ID | Defect | Severity | Status |
|----|--------|----------|--------|
| — | No open Point 4 audio defects | — | D-L1-001 **ACCEPTED** |

No new connectivity/permissions/upgrade defects from this TTS task.

#### D. Phase Status

Point 4 **PASS**. Broader Phase 1 still has earlier open items (e.g. P1-05 password-reset flow, P1-07 Parent Email+Password on device) if those remain in scope — separate from Point 4.

#### E. Evidence

| Source | What it showed |
|--------|----------------|
| Owner decision 2026-11-21 | Android TTS approved; no paid AI MP3s |
| Defect register / TTS disclosure | D-L1-001 ACCEPTED |
| Unit tests | speech-tts-policy + word-audio PASS |
| Owner S24 personal TTS check | Clear and good |

#### F. Next Action

Point 4 TTS work complete. Await owner direction for next task (do not auto-start Phase 2).

---

## Phase 2 — Student app and navigation

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P2-01 | Student Home shell | **PASS** | VC39 S24 | — | — |
| P2-02 | Profile (AINA / SIWIAINA / STUDENT) | **PASS** | VC39 S24 | — | — |
| P2-03 | Subscription (active, no Parent PIN) | **PASS** | VC39 S24 | — | — |
| P2-04 | Games tab | **PASS** | VC39 S24 | — | — |
| P2-05 | Rewards tab shell | **PASS** | VC39 S24 | — | Re-check stats/CW on next APK |
| P2-06 | Back / Home / Continue | **PASS** | VC39 S24 | — | — |
| P2-07 | No unexpected Login redirect (Learn) | **PASS** | VC39 S24 (VC37 bounce fixed) | E-VC39 Learn bounce | Preserve on next APK |
| P2-08 | Challenge World hidden (Home/Games/Rewards) | **PASS** (source+unit) | `challenge-world-visibility.test.ts` | E-VC39-06 | **Device confirm** next QA APK |
| P2-09 | Home Stars/Words aggregation | **PASS** (unit) | `student-home-stats.test.ts` | E-VC39-04 | **Device confirm** next QA APK |
| P2-10 | Session restore after source resume policy | **PASS** | Unit + VC40 S24 D-S24-07 force-stop restore | E-VC39-10 | Re-smoke on production RC (P7-11) |

**Phase 2 nav %:** ~85% · **Not COMPLETE** (device deltas for post-VC39 source fixes).

### Phase 2 – Authentication & Session (9-point board)

**Audit date:** 2026-11-21 (IST) · Local API verification + prior device evidence for points 1–5.  
**Mode:** Complete pending points **6–9** only. Points **1–5** preserved **COMPLETE** (not reopened). No production DB/password resets, no deploy, no APK, no commit/push.

| No. | Original Phase 2 Audit Point | Status |
|----:|------------------------------|--------|
| 1 | Student ID + Password login | **COMPLETE** (preserved — VC39 S24) |
| 2 | Parent Email + Password login | **COMPLETE** (preserved — `auth.test.ts` 8/8) |
| 3 | Session restore / persistence | **COMPLETE** (preserved — VC39 force-stop restore) |
| 4 | Role separation (Student / Parent / Admin JWT) | **COMPLETE** (preserved — VC39 + JWT rejects) |
| 5 | Parent PIN / Parent-only gate preserved | **COMPLETE** (preserved — `parent-gate-pin.test.ts` 2/2) |
| 6 | Password change and reset lifecycle | **COMPLETE** |
| 7 | Admin login verification | **COMPLETE** |
| 8 | Admin-created student login end-to-end | **COMPLETE** |
| 9 | Logout and re-login regression | **COMPLETE** |

**Totals:** Completed **9** · Pending **0** · Blocked **0**

#### Points 6–9 work log (2026-11-21)

**Existing implementation (no invent):** Parent/Admin change + forgot/reset; Student change-password; Admin/Parent student credential reset; Admin OTP Grade 1 create; Parent `/parent/auth/logout`; session revocation on password events.

**Defect fixed:** Student logout was client-only (`clearSession`) while `ChildStudentSession` stayed ACTIVE — prior JWT could still call `/student/auth/me`. Added `POST /student/auth/logout` + mobile `logoutAndClearSession` (Student + Parent best-effort server revoke; Admin client-only by design).

**Tests executed (local):**  
- `phase2-auth-session-pending.test.ts` — **8/8 PASS**  
- Regression: `admin-otp-student-provisioning` + `change-password` + `password-reset` + `session-revocation` + phase2 suite — **25/25 PASS**  
- Broader earlier auth batch same day: **63/63 PASS** (change/reset/admin-reset/session/auth/admin-otp/permission/children-authz/login-fixes)

**Note:** Student self-service email forgot-password is **not** a product path; applicable Student reset = Admin/Parent `credential/reset` + forced change. Mobile server-logout wiring ships with next QA APK; API verified locally.

---

## Phase 3 — Student App & Navigation (10-point audit board)

**Audit date:** 2026-11-21 (IST)  
**Device this session:** **None connected** (`adb devices` empty). Fresh on-device re-run **not possible**.  
**Installed baseline APK (prior):** VC39 `com.littlereaders.app` versionCode **39** — Samsung S24 `SM_S921B` / `RZCX42381TM`  
**Evidence reused:** `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` + `exports/vc39-s24-ui-nav/*` (screenshots re-inspected this audit)  
**Safety:** No production deploy, no prod DB edits, no password resets, no APK build/install (not approved), no commit/push. Phase 1 & Phase 2 statuses unchanged.

| No. | Original Audit Point | Final Status | What was tested | Test result | Evidence | Files changed | Remaining limitation |
|----:|----------------------|--------------|-----------------|-------------|----------|---------------|----------------------|
| 1 | Student Home screen | **COMPLETE** | Student login → Home; layout; no Parent/Admin chrome | **PASS** | VC39 rows 7–9; `03-after-login`, `11-home`, `14-home` — `Hi, AINA!`, Grade 1, bottom nav Home active | None | Live re-smoke needs device |
| 2 | Student Profile screen | **COMPLETE** | Profile open, details, Log out, no Parent PIN | **PASS** | VC39 row 11; `12-profile` — AINA / SIWIAINA / STUDENT; Log out; parent-tools copy | None (logout server wiring is Phase 2 source; APK still VC39 client clear) | Device re-smoke after next APK for server logout |
| 3 | Subscription screen navigation | **COMPLETE** | Open Subscription, load, Back / Back to home | **PASS** | VC39 row 12; `13-subscription` — active access; no Parent PIN; no plan/price changes | None | — |
| 4 | Learn screen navigation | **COMPLETE** | Learn hub, Grade 1, categories, Animals topic | **PASS** | VC39 rows 13–17; `06-learn`, `07-animals`, `15-all-topics` — Animals unlocked; others locked; no Login bounce | None | No curriculum edits |
| 5 | Games and Rewards navigation | **COMPLETE** | Games + Rewards tabs open; loading/empty | **PASS** | VC39 rows 24–25; `16-games`, `17-rewards` — Game Zone + My Rewards load | None | CW tile still on VC39 Games (see point 9) |
| 6 | Back, Home and Continue navigation | **COMPLETE** | Android/in-app Back, Home 🏠, Continue Learning | **PASS** | VC39 rows 21–23; `09-animals-back`, `11-home`, `18-continue` — no unexpected logout | None | — |
| 7 | Home daily-goal/statistics after latest fix | **COMPLETE** | VC40 S24 Home daily + Stars/Words against `:4101` | **PASS** | D-S24-01 / P7-04; `exports/vc40-s24-pending-points/e05-new-c.png` | None this pass | Production API helpers still P5-12 |
| 8 | Rewards achievements after latest fix | **COMPLETE** | VC40 S24 My Rewards board | **PASS** | D-S24-02 / P7-05; `d06` / rewards screens | None this pass | Production API helpers still P5-12 |
| 9 | Challenge World visibility on latest APK | **COMPLETE** | VC40 S24 Student Games — CW absent | **PASS** | D-S24-03; `d10-games.png` | None this pass | Parent/Admin CW unchanged by design |
| 10 | All screens, dialogs and popups visual review | **COMPLETE** | Home/Profile/Sub/Learn/Games/Rewards/Listen/wrong-pw | **PASS** | VC39 rows 27–32, 57–58; screenshots above + `23-wrong-password` | None | No redesign; large empty regions on Profile/Sub noted, not defects |

**Phase 3 Student App & Navigation board:** **10 COMPLETE · 0 PENDING · 0 BLOCKED · 0 NOT VERIFIED** · **Phase 3 board CLOSED (staging S24 VC40)** — production API parity still under **P5-12**.

**This-session tests:** `student-learning-jwt.test.ts` **13/13 PASS**; `challenge-world-visibility.test.ts` **ok**; `student-home-stats.test.ts` **ok**. No production API/DB writes.

### Phase 3 — Learning functionality (7-phase matrix; preserved)

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P3-01 | Learn categories / topics (Grade 1 Animals) | **PASS** | VC39 S24 | — | — |
| P3-02 | Listen + audio/TTS play | **PASS** | VC39 S24 Listen | — | TTS = on-device speech, not ASR |
| P3-03 | Spell | **PASS** | VC39 S24 | — | — |
| P3-04 | Match It | **PASS** | VC39 S24 | — | — |
| P3-05 | Speak interaction | **OPEN** | VC39 note: Animals hub has Listen/Spell/Match It; no separate Speak label verified | — | Verify Speak path if present in content; **manual “I said it!” ≠ ASR** |
| P3-06 | Games play from Game Zone | **PASS** | VC39 Games landing; Match It via Learn | — | Deeper game modes as needed |
| P3-07 | Learning completion (full topic) | **OPEN** | Partial journey only | — | Complete one topic end-to-end when scheduled |
| P3-08 | Resume learning (Continue Learning) | **PASS** | VC39 Continue → Listen | — | Re-smoke after API deploy |
| P3-09 | Progress persistence across reopen | **PASS** | VC39 restore + Animals 10/75 | — | Confirm after new APK |
| P3-10 | Rewards/points update after play | **PASS** (source+INT) / **OPEN** (device) | Student progress overview returns achievements board; Rewards calls same API | R-02 closed (source) | Device confirm next QA APK |

**Learning matrix %:** ~70% · **Not COMPLETE** (unchanged scope; Speak + full topic still open).

---

## Phase 4 — Grades, content and access

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P4-01 | Grade 1 entitlement unlocks learning | **PASS** | VC39 SIWIAINA entitled Home/Learn | — | — |
| P4-02 | Grades 2–4 remain locked | **PASS** (automated) | `grade-access` + `content-grade-gate` | — | Device smoke next APK; **do not unlock** |
| P4-03 | Category/vocabulary access for Grade 1 | **PASS** | VC39 Animals content | — | — |
| P4-04 | Images visible in Listen | **PASS** | VC39 Listen screenshots | — | — |
| P4-05 | Audio/TTS available | **PASS** | VC39 + owner S24 confirm TTS clear/good; D-L1-001 **ACCEPTED** | D-L1-001 ACCEPTED | — |
| P4-06 | Student access enforcement (JWT) | **PASS** | `student-learning-jwt` 10/10 | — | Deploy to production API |
| P4-07 | Cross-grade isolation | **PASS** | grade-access Vitest | — | Keep in post-deploy regression |

**Phase 4 %:** ~80% · **Not COMPLETE** (device grade smoke + optional TTS product decision).

---

## Phase 5 — Backend, APIs and data

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P5-01 | Student JWT lessons APIs | **PASS** (local INT) | `student-learning-jwt` | E-VC39-01 | **Deploy** learning.routes |
| P5-02 | Student JWT certificates APIs | **PASS** (local INT) | same | E-VC39-02 | Deploy |
| P5-03 | Student JWT level-1 APIs | **PASS** (local INT) | same | E-VC39-03 | Deploy |
| P5-04 | Home statistics aggregation (client) | **PASS** (unit) | `student-home-stats` | E-VC39-04 | Device after APK |
| P5-05 | Daily-goal “today” for Students | **PASS** (local INT + staging S2) | JWT + isolated `:4101` S2 `Asia/Kolkata` target=5 | **R-01** closed (source) | VC40 device confirm |
| P5-06 | Achievements / full Rewards API for Students | **PASS** (local INT + staging S2/S3) | JWT + staging S2 ach=8; S3 foreign 403 | **R-02** closed (source) | VC40 device confirm |
| P5-07 | Progress sync (groups payload) | **PASS** | VC39 Animals progress % | — | — |
| P5-08 | API error handling (401/403 not 500 on Student) | **PASS** | student-learning-jwt | — | — |
| P5-09 | Parent vs Student authorization | **PASS** | JWT suite + CW/progress guards | — | — |
| P5-10 | Dual-payment seat create regression | **PASS** | dual-payment 12/12 | PAY-DEF-01 closed | — |
| P5-11 | Staging API has Student actor helpers + progress overview | **PASS** (isolated `:4101`) | Option A isolated worktree + S0–S8 PASS; `:4100` untouched | E-VC39-01…03, R-01/R-02 | Keep `:4101` for VC40 bake; prod still separate |
| P5-12 | Production API (`api.siwiapp.shop`) same helpers | **PASS / COMPLETE** | 2026-11-22 deploy `learning.routes.ts` `progressOverviewAccess`; backup `/root/backups/p5-12-progress-helpers-20261122T051328Z`; smoke 10/10 — `exports/p5-12-prod-exec/P5-12_SMOKE_RESULTS.json` | — | Keep pending central_dictionary migrate **out** until separate approval |

**Phase 5 %:** ~95% · **P5-12 COMPLETE** with production smoke evidence (`exports/p5-12-prod-exec/`). Isolated staging Option A earlier; dictionary migrate remains separately gated.

### Phase 5 — R-01 / R-02 closure (2026-11-21)

| Item | Detail |
|------|--------|
| **R-01 root cause** | Not a timezone/date-write bug. `GET /learning/progress/:childId` was Parent-role gated (`progressReadRoles`). Mobile Home skipped the call for `STUDENT` and forced daily to empty → UI always 0/5. Activity was already stored with correct `questionAttempt.createdAt`; dashboard already uses `kolkataDayBounds()` (`Asia/Kolkata`). |
| **R-02 root cause** | Same gate + Rewards Student branch fabricated summary with `achievements: []` instead of calling progress overview. Persistence/`ACHIEVEMENT_CATALOG` board were fine for Parent JWT. |
| **Fix (smallest)** | Allow Student JWT **own-child only** on progress overview + daily-challenge via `progressOverviewAccess`; keep history/weak-words/category progress + Challenge World Parent-only. Wire Home/Rewards to fetch overview for Students. |
| **Source files** | `server/src/learning/learning.routes.ts`; `apps/mobile/app/(tabs)/home.tsx`; `apps/mobile/app/(tabs)/rewards.tsx`; `server/tests/student-learning-jwt.test.ts` |
| **Tests executed** | See evidence table below — all listed suites **PASS** with execution. |
| **Remaining** | Owner-approved **staging** API restart + smoke; then QA APK vc40; later separate **production** deploy; history/CW Parent-only by design. |
| **Not changed** | Student/Parent auth, Parent PIN, Grades 2–4, Grade 1 progress, payment plans, prod DB, deploy/APK/commit/push (this prep only). |

---

## Phase 6 — Android stability, security, child safety

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P6-01 | No crash on core Student journey | **PASS** | VC39 S24 journey completed | — | Watch logcat on next APK |
| P6-02 | ANR / freeze on core path | **PASS** | VC40 S24 D-ANR-01 — no `am_anr` in logcat excerpt | — | Watch on production RC |
| P6-03 | Network interruption recovery | **PASS_LIGHT** | VC40 S24 D-NET-01 airplane toggle recover | — | Optional deeper mid-load scenarios |
| P6-04 | Secure session / Student 401 policy | **PASS** | Unit + VC40 S24 D-S24-07 | E-VC39-10 | Prod RC re-smoke |
| P6-05 | Student data separation | **PASS** | JWT foreign child 403/404 | — | — |
| P6-06 | Secrets not in reports/logs | **PASS** | VC39 docs omit secrets | — | Keep scrubbing |
| P6-07 | Permissions / external links (essential) | **OPEN** | Not re-audited this cycle | — | Light check Phase 7 |
| P6-08 | Child privacy essentials | **OPEN** | Not expanded to compliance project | — | Essential spot-check only |

**Phase 6 %:** ~20% · **Not COMPLETE**.

---

## Phase 7 — Final device verification and release

| ID | Test case | Status | Evidence | Defect | Next action |
|----|-----------|--------|----------|--------|-------------|
| P7-01 | Approve + deploy **staging** backend (learning.routes) | **PASS** (isolated `:4101`) | Isolated Option A + S0–S8; primary `:4100` untouched | — | VC40 should target `http://192.168.1.20:4101/api` |
| P7-02 | Build QA APK (post-VC39; staging LAN API) | **PASS** | VC40 APK built 2026-11-22 → `:4101`; SHA `B8991485…9256D2`; vc **40** | — | Install pending ADB |
| P7-03 | Install on Samsung S24 QA | **PASS** | VC40 vc40 installed on `RZCX42381TM` | — | — |
| P7-04 | Student Home statistics on device | **PASS** | Home daily 0/5 + Stars/Words (`e05-new-c.png`) | E-VC39-04 | — |
| P7-05 | Rewards + Challenge World on device | **PASS** | My Rewards + CW absent on Games | E-VC39-06 | — |
| P7-06 | Lessons + Resume on device | **PASS** | Learn Grade 1; resume/force-stop restore | E-VC39-01 | — |
| P7-07 | Parent Email + Password on device | **PASS** | VC41 S24 full Parent login → PIN gate → home | — | Prod RC re-smoke |
| P7-08 | Parent PIN on device | **PASS** | VC41 S24 Enter Parent PIN unlock → Parent home with children | — | Wrong-PIN reject reconfirm; prod RC |
| P7-09 | Grade restrictions on device | **PASS** | Grade 1 Home/Learn after grant; Grades 2–4 not unlocked | — | — |
| P7-10 | Logs / stability check | **PASS** | No `am_anr` in logcat excerpt | — | — |
| P7-11 | Production/public APK distribution | **PARTIAL** (**not COMPLETE**) | vc42 signed AAB/APK (`release.jks` `6d283c94…`); bake `api.siwiapp.shop` **4101=0**; S24 Parent+PIN+Student+Learn+Rewards **PASS** — `exports/p7-11-prod-aab/s24/S24_RESULTS.json`; Play Internal **BLOCKED** (EAS needs Google SA key interactive) — `docs/FINAL_PRODUCTION_EXECUTION_REPORT.md` | — | Configure Play SA / Console upload → Internal Testing → public rollout only after separate auth |

**Phase 7 %:** ~90% · **Not COMPLETE** — **P7-11** production binary + S24 smoke **PASS**; Play Internal / public distribution still **open**.

---

## Outstanding items (actionable)

| Priority | Item | Type | Notes |
|----------|------|------|-------|
| 1 | **Approve staging deploy command** (local `:4100`) | Approval gate | Package ready below — **not executed** |
| 2 | **Approve QA APK build** (vc40 staging LAN) | Approval gate | Plan ready — **not built** |
| 3 | Production VPS deploy (`api.siwiapp.shop`) | Separate gate | **Not** this staging package |
| 4 | P3-05 Speak path / P3-07 full topic | OPEN | After staging device delta |
| — | **R-01 / R-02** | Source+INT **FIXED** | Staging/device verify pending |
| — | Confirmed OPEN product defects (source) | **0** | |

---

## Phase 5 test evidence (R-01 / R-02 cycle)

| Suite | Result | Notes |
|-------|--------|-------|
| `server/tests/student-learning-jwt.test.ts` | **13/13 PASS** | Progress overview daily IST + achievements; foreign 403; history/CW still 401 |
| `server/tests/dual-payment.test.ts` | **12/12 PASS** | Payment regression unchanged |
| `server/tests/auth.test.ts` | **8/8 PASS** | Parent Email+Password |
| `server/tests/parent-gate-pin.test.ts` | **2/2 PASS** | Parent PIN unchanged |
| `server/tests/grade-access.test.ts` | **15/15 PASS** | Grades 2–4 stay locked |
| `server/tests/content-grade-gate.test.ts` | **5/5 PASS** | Content gate regression |
| `apps/mobile/services/student-home-stats.test.ts` | **PASS** (`tsx`) | Aggregation helper |
| `apps/mobile/services/challenge-world-visibility.test.ts` | **PASS** (`tsx`) | CW Student gates |
| `apps/mobile/services/session.test.ts` | **PASS** (`tsx`) | Student 401 session policy |

**2026-11-22 source/backend re-audit (pre-VC40):** Local suites re-run **PASS** (62 core + `batch10-payments` 8/8 + mobile units). Full write-up: `docs/PHASE_5_SOURCE_BACKEND_AUDIT.md` and `docs/PHASE_5_BACKEND_API_DATA_AUDIT.md`. **P5-01…P5-12 IDs and row statuses above unchanged** — P5-11 still not executed; P5-12 still blocked; P5-04…06 still need staging+device confirm.

---

## Staging deployment preparation (2026-11-21) — NOT EXECUTED

### Readiness verification (`learning.routes.ts`)

| Check | Result |
|-------|--------|
| Student own-child progress overview | `progressOverviewAccess` + `actorChildId` → **allowed** |
| Student daily-challenge | Same middleware on `GET …/daily-challenge` → **allowed** |
| Student foreign child | `403` (middleware + `actorChildId`) — INT covered |
| History / weak-words / category progress / certificates list | Still `progressReadRoles` (Parent family) |
| Challenge World | `challenges.routes.ts` uses `requireAuth` (User JWT) — Student JWT **401** — INT covered |
| Parent auth / PIN / payment plans / Grades 2–4 | **Unchanged** by this package |
| Deploy package scope | **`server/src/learning/learning.routes.ts` only** for this staging API restart intent |
| Unrelated local diff | `server/src/payments/payment.service.ts` (+`hasLearningSeat` on grade grant) exists in worktree — **exclude from this approval** (do not treat as part of R-01/R-02 package; staging restart of whole worktree would load it unless reverted first) |
| DB migrations | **None** required for R-01/R-02 (route/auth only; no Prisma schema change) |

### Target environment (staging — not production)

| Item | Value |
|------|--------|
| **Target name** | **Local isolated staging API** |
| **API URL** | `http://127.0.0.1:4100/api` (host) · phone LAN: `http://192.168.1.230:4100/api` |
| **Process** | This worktree: `tsx watch src/index.ts` under `server/` (PID observed listening on **4100**) |
| **DB** | Docker `little-readers-db` → `localhost:5437` only |
| **Redis** | `siwi-staging-redis` → `localhost:6379` |
| **Production** | `https://api.siwiapp.shop/api` — **out of scope**; do not use for this command |
| **EAS profile named `staging`** | Points at **production** API — **do not use** for isolated staging |

### Environment variables (staging)

| Variable | Required staging value |
|----------|------------------------|
| `DATABASE_URL` | Must match `localhost:5437` / `127.0.0.1:5437` (abort if `siwiapp` / cloud hosts) |
| `REDIS_URL` | `redis://localhost:6379` |
| `PORT` | `4100` |
| `NODE_ENV` | `development` |
| `JWT_SECRET` | Local non-prod secret (≥32) |
| `ALLOW_DEMO` | `1` (local only) |
| Payments | If enabled: **`rzp_test_` only** — never live keys |

### Exact deployment command (awaiting approval — DO NOT RUN YET)

```powershell
# 0) Isolation gate (mandatory)
$u = $env:DATABASE_URL
if (-not $u) { $u = (Get-Content "C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\.env" | Where-Object { $_ -match '^DATABASE_URL=' }) -replace '^DATABASE_URL=','' }
if ($u -notmatch 'localhost:5437|127\.0\.0\.1:5437') { throw "STOP: DATABASE_URL not local :5437" }
if ($u -match 'siwiapp|amazonaws|neon\.tech|supabase') { throw "STOP: prod-like DATABASE_URL" }

# 1) Backup route file (rollback artifact)
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$bak = "C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\exports\_backup_learning_routes_$ts"
New-Item -ItemType Directory -Force -Path $bak | Out-Null
Copy-Item "C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\server\src\learning\learning.routes.ts" "$bak\learning.routes.ts"

# 2) Optional DB snapshot (staging only)
# docker exec little-readers-db pg_dump -U little_readers little_readers > "$bak\staging_db.sql"

# 3) Restart staging API from this worktree (stops listener on 4100, then starts)
cd "C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\server"
# Prefer: stop existing tsx watch PID owning :4100, then:
npm run dev
# Health: Invoke-WebRequest http://127.0.0.1:4100/api/health -UseBasicParsing
```

**Not approved / not to run:** any `scp`/`rsync`/`pm2` against `/var/www/siwi` or Hostinger; any migrate against production.

### Backup and rollback

| Step | Action |
|------|--------|
| Backup | Copy of `learning.routes.ts` under `exports/_backup_learning_routes_<ts>/` (+ optional local `pg_dump`) |
| Rollback API | Restore that file over `server/src/learning/learning.routes.ts` → restart `npm run dev` on `:4100` |
| Rollback device (after staging APK) | `adb install -r` prior prod-pointed VC39 APK: `exports/android-production-apk-level1-vc39-2026-11-21/LearnWise-1.0.0-vc39-student-nav-fix-production-https.apk` (SHA-256 `C9037DDB…`) |
| Production | Untouched — no rollback needed if staging-only |

### Post-staging-deploy smoke (local throwaway Student JWT; no prod password resets)

| # | Call | Pass |
|---|------|------|
| S0 | `GET /api/health` | 200 |
| S1 | Student login (staging fixture) | 200, `principal: CHILD` |
| S2 | `GET /learning/progress/{ownChildId}` | 200; `summary.daily.timezone=Asia/Kolkata`; achievements array non-empty catalog |
| S3 | `GET /learning/progress/{foreignChildId}` | **403** |
| S4 | `GET /learning/progress/{own}/daily-challenge` | 200 |
| S5 | `GET /learning/progress/{own}/history` | **401/403** |
| S6 | `GET /challenges/overview?childId=` | **401/403** |
| S7 | Parent login + Parent PIN verify (staging) | Unchanged behaviour |
| S8 | Grade 2+ still locked for Grade-1-only | 402/403 as today |

---

## QA APK preparation (plan only — NOT BUILT)

| Item | Planned value |
|------|----------------|
| Package ID | `com.littlereaders.app` (unchanged) |
| versionName | `1.0.0` |
| **versionCode** | **40** (increment past installed VC39 = 39; source `app.json` currently 28 — bump for build only) |
| Signing | Existing upload keystore via Gradle `-PLW_UPLOAD_STORE_FILE` / `KEY_ALIAS` / passwords (same cert family as VC39: `6d283c94…32e2707a`) |
| **Backend API baked in** | **`http://192.168.1.230:4100/api`** (current host LAN; re-check IP on build day) |
| Cleartext | `LR_ALLOW_CLEARTEXT=1` required for HTTP LAN |
| Do **not** use | EAS profile `staging` / `preview` / `production` as-is (all bake `https://api.siwiapp.shop/api`) |
| Build method | Local `expo prebuild` (if needed) + `gradlew.bat assembleRelease` with `-PLW_UPLOAD_*` |
| Gradle output | `apps/mobile/android/app/build/outputs/apk/release/app-release.apk` |
| Export path | `exports/android-staging-apk-level1-vc40-<date>/LearnWise-1.0.0-vc40-r01-r02-staging-lan.apk` |
| Checksums | Write SHA-256 to `SHA256.txt`; verify bundle contains LAN host; document residual prod fallback string in `api.ts` if present |
| Install | Samsung S24 `RZCX42381TM` only after **separate** install approval; **no** Play upload / student distribution |
| Device rollback | Reinstall VC39 production-pointed APK (path above) |

**Planned build env (when approved):**

```bat
set EXPO_PUBLIC_API_URL=http://192.168.1.230:4100/api
set EXPO_PUBLIC_ENABLE_DEMO=0
set LR_ALLOW_CLEARTEXT=1
set EXPO_NO_METRO_WORKSPACE_ROOT=1
REM bump android.versionCode to 40 for this build
cd apps\mobile\android
gradlew.bat assembleRelease -PLW_UPLOAD_STORE_FILE=... -PLW_UPLOAD_KEY_ALIAS=... -PLW_UPLOAD_STORE_PASSWORD=... -PLW_UPLOAD_KEY_PASSWORD=...
```

---

## Phase 4 — Child UI & scoring (T-UI-01…04, T-SEC-07) — local implementation 2026-11-21

| No. | Audit point | Local impl | Tests | Device |
|----:|-------------|------------|-------|--------|
| 1 | T-UI-01 Grade 4 home / four-grade walkthrough | Home uses `gradeTheme` + selected grade label; Grade 1 legacy; access gates unchanged | `grade-home` + `grade-access` **PASS** | Four-grade entitled screenshots **NOT VERIFIED** |
| 2 | T-UI-02 Accessibility | Shared buttons/Field a11y role/label/state + `maxFontSizeMultiplier` 1.35 | `accessibility-ui` **PASS** | TalkBack + formal contrast **NOT VERIFIED** (release blocker until device) |
| 3 | T-UI-03 Tablet / phone layout | `layout.ts` breakpoints; Home/Learn/Games/Rewards `contentMaxWidth` | `layout` **PASS** | Android tablet portrait/landscape **NOT VERIFIED** |
| 4 | T-UI-04 TV mode | `/tv/me` `levelCode`/`gradeLabel`; TvRoot `gradeTheme` → TvBackground | `tv-grade-theme` + `tv-pairing` **PASS** | Android TV/emulator theme **NOT VERIFIED** |
| 5 | T-SEC-07 Server-side scoring | Server computes `isCorrect`/`pointsAwarded`; ignores client forgeries | attempt-scoring + server-side-scoring + learning-play **PASS** | N/A (backend) → **COMPLETE** local |

**No APK / deploy / commit** in this pass. Phase 3 points 7–9 still reserved for VC40 S24.

---

## VC43 release roadmap (2026-11-27)

| VC43 phase | Name | Automated / staging | Physical Android | Status |
|------------|------|---------------------|------------------|--------|
| 1 | Project audit | Inspection complete | N/A | **COMPLETE** (audit-only) |
| 2 | Student local verification | **24/24 PASS** (`exports/vc43-phase2-student/RESULTS.json`) | **PENDING** (no device) | **COMPLETE pending physical** |
| 3 | Parent complete journey | **30/30 PASS** (`exports/vc43-phase3-parent/RESULTS.json`) + `parent-gate-pin.test.ts` **2/2** | **PENDING** (Expo web PARTIAL; no device) | **COMPLETE pending physical** |
| 4 | Admin complete journey | **36/36 PASS** (`exports/vc43-phase4-admin/RESULTS.json`) | **PENDING** (Expo web PARTIAL; no device) | **COMPLETE pending physical** |
| 5 | Navigation / icons / full regression | Audit preserved; rectification **31 PASS · 0 FAIL · 1 PENDING** (`RECTIFICATION_RESULTS.json`); D-P5-02/03 **PASS** | **PENDING** (Expo web PARTIAL; no device) | **COMPLETE pending physical** (defects D-P5-02/03 rectified) |
| 6 | Production compatibility + backend deploy | Audit/recon preserved; **prod deploy EXECUTED** — unauth `register-device` now **401** | **PENDING** | **COMPLETE (deploy)** — auth QA smoke / Phase 7 / AAB still separate |
| 7 | (next) | — | — | **NOT STARTED** — await owner approval |

**VC43 Phase 3 Parent summary (2026-11-27):** Existing Parent login, OTP send/verify (invalid/expired/valid), new registration with mobile omitted, PIN set/wrong/correct on new QA parent, children/progress/subscription visibility, cross-parent entitlement deny, Parent logout, Student+Admin regression — staging API **PASS**. Physical Android Parent matrix **PENDING**. Demo Parent PIN not reset (policy). No prod/APK/Play/migrate/git.

Report: `docs/VC43_PHASE3_PARENT_VERIFICATION_REPORT.md`

**VC43 Phase 4 Admin summary (2026-11-27):** Separate `/siwi-ops` Admin login (absent from public Student/Parent login), invalid credentials/session, unauthorized Parent/Student JWT rejection, dashboard APIs (schools/payments/revenue/subscriptions/parents/grades/vocab/lessons/dictionary/levels/users), QA Direct student create/search/edit/login/password-change/reset, parent device-session visibility (read-only), subscription/content visibility without price or content edits, Student+Parent+device-restriction regression — staging API **36/36 PASS**. Expo web Admin UI smoke **PARTIAL**. Physical Android Admin matrix **PENDING**. Phase 2–3 evidence preserved. No prod/APK/Play/migrate/git/website/auth-flow changes.

Report: `docs/VC43_PHASE4_ADMIN_VERIFICATION_REPORT.md`  
Evidence: `exports/vc43-phase4-admin/RESULTS.json`, `exports/vc43-phase4-admin/PHYSICAL_RESULTS.json`

**VC43 Phase 5 Navigation/regression summary (2026-11-27):** Full source inventory **65 routes**; role regression + automated suites; Expo smoke. Audit defects then rectified: **D-P5-02 PASS** (removed dead `/student-register` from public Student login; Admin create remains `/admin-create-student*`); **D-P5-03 PASS** (`AuthGate` + `kidsLearning` on `/topic/:id`). **D-P5-01** still PARTIAL (out of rectification scope). Rectification suite **31 PASS / 0 FAIL / 1 PENDING**. Physical Android **PENDING**. Phase 2–4 + audit RESULTS preserved. No prod/APK/Play/migrate/git/website/content/pricing changes.

Report: `docs/VC43_PHASE5_NAVIGATION_REGRESSION_REPORT.md`  
Evidence: `exports/vc43-phase5-regression/RESULTS.json` (audit), `RECTIFICATION_RESULTS.json`, `PHYSICAL_RESULTS.json`

**VC43 Phase 6 Production compatibility summary (2026-11-27):** Read-only audit of `https://api.siwiapp.shop/api`. Package `com.littlereaders.app` / versionCode **43** / production EAS API URL **PASS**. Core Student/Parent/Admin routes mounted (401 unauth). **Critical FAIL:** `POST /student/auth/register-device` still **404** on production (staging **401**). Five VC43 backend files match go-live SHA-256 locally but are **not deployed**. No migrate required. Authenticated prod journeys **NOT VERIFIED** (policy). Physical Android **PENDING**. No prod deploy/data/migrate/APK/Play/git/website.

Report: `docs/VC43_PHASE6_PRODUCTION_COMPATIBILITY_REPORT.md`  
Evidence: `exports/vc43-phase6-compatibility/RESULTS.json`, `ENDPOINT_RESULTS.json`

**VC43 Phase 6 Rectification summary (2026-11-27):** Re-probed all original checks without claiming false PASS. Upgraded **OTP contract** and **media methodology** to PASS (prod `/media/vocab/pilot/…` 200; Grade1 sample MP3 unpublished → TTS). Staging Student/Parent/Admin + authenticated `register-device` regression **PASS**. Remaining: **FAIL** STU-02 + DEPLOY-02 (prod register-device 404); **BLOCKED** STU-05; **NOT VERIFIED** DB-02 + ENT-02; **PARTIAL** DEPLOY-03; **PENDING** PHYS-01. **Not 28/28 PASS** — blocked on owner production deploy. No prod deploy/data/migrate/APK/Play/git/website.

Report: `docs/VC43_PHASE6_PRODUCTION_COMPATIBILITY_RECTIFICATION_REPORT.md`  
Evidence: `RECTIFICATION_RESULTS.json`, `FINAL_RECONCILIATION.json`, `ENDPOINT_RESULTS.json` (rectification), `ENDPOINT_RESULTS.ORIGINAL_AUDIT.json`, original `RESULTS.json` preserved

**VC43 Phase 6 Final closure (2026-11-27):** Count discrepancy resolved — audit always had **29 unique IDs**; summary field incorrectly totaled **28**. Final statuses unchanged in substance: **22 PASS · 2 FAIL · 1 PARTIAL · 1 PENDING · 1 BLOCKED · 2 NOT VERIFIED**. Both FAILs share one root cause (prod `register-device` missing). Owner actions + five-file deploy plan written. Scorecard: **PARTIAL — NOT RELEASE READY**. No prod deploy/data/migrate/APK/Play/git/website. Phase 7 not started.

Report: `docs/VC43_PHASE6_FINAL_RECTIFICATION_REPORT.md`  
Evidence: `FINAL_RECTIFICATION_RESULTS.json`, `FINAL_RECONCILIATION.json`, `FINAL_ENDPOINT_RESULTS.json`, `OWNER_ACTIONS_REQUIRED.md`

**VC43 Production backend deploy prep (2026-11-27):** Root cause confirmed — prod route **absent** (404) while staging mounted (401/200). Five-file SHA-256 **PASS** vs go-live plan (no silent edits). Staging device/revoke/learning/Parent/Admin validation **16/16 PASS**. Final approval + rollback plans written. **Deploy NOT executed.** Still awaiting explicit owner **APPROVE**.

Plans: `docs/VC43_PRODUCTION_DEPLOYMENT_FINAL_APPROVAL_PLAN.md`, `docs/VC43_PRODUCTION_ROLLBACK_PLAN.md`  
Evidence: `PRODUCTION_DEPLOYMENT_REVIEW.json`, `PRODUCTION_FILE_HASH_VALIDATION.json`, `PRODUCTION_PRECHECK_RESULTS.json`

**VC43 Production backend deploy EXECUTED (2026-11-27):** Owner-approved five-file deploy to `srv2131305` `/var/www/siwi`. Backup `/root/backups/vc43-student-device-20261127T093849Z`. Post-deploy hashes match plan. `pm2 restart siwi-api` → online. Unauth `POST /api/student/auth/register-device` now **401** (was **404**). Student login sibling intact. **No** authenticated prod QA smoke (not authorized). **No** migrate/AAB/Play/git/website. Rollback **not** needed.

Report: `docs/VC43_PRODUCTION_DEPLOYMENT_EXECUTION_REPORT.md`  
Evidence: `exports/vc43-phase6-compatibility/PRODUCTION_DEPLOYMENT_EXECUTION_REPORT.json`

**VC43 Student device / lesson-start rectification (2026-11-27):** Root cause = `DEVICE_NOT_REGISTERED` on lesson start; VC42 lacked Student register-device. Mobile Learn/Play now call `ensureStudentDeviceBound`; staging **15/15 PASS** including Fruits heal. **New APK required** to ship client fix (not built). Physical Android **NOT COMPLETE**. No prod redeploy/APK/git.

Report: `docs/VC43_STUDENT_DEVICE_REGISTRATION_RECTIFICATION_REPORT.md`  
Evidence: `exports/vc43-student-device-rectification/RESULTS.json`

---

## Next development action

**VC43:** Production `register-device` route is **live** (unauth **401**). Optional next: owner-authorized production authenticated QA smoke; physical Android / Phase 7; AAB only after those gates. Do **not** start Phase 7 or generate AAB without separate approval. Preserve Phase 2–6 + deploy evidence.

**Legacy PHASE 4 Child UI:** local source+tests done for all five points; only **T-SEC-07** is COMPLETE without device. T-UI-01…04 need device/TalkBack/tablet/TV evidence.

**STOP** — no deploy, APK, production DB changes, or commit/push without approval.

---

## Evidence index (existing — reuse)

| Doc | Use |
|-----|-----|
| `LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` | Phase 1–3 device PASS baseline |
| `LEARNWISE_VC39_REMAINING_ERROR_REGISTER.md` | Defect IDs E-VC39-* / PAY-DEF-01 / risks |
| `LEARNWISE_VC39_ERROR_FIX_REPORT.md` | What changed in source |
| `LEARNWISE_VC39_REGRESSION_TEST_REPORT.md` | Automated PASS counts |
| `LEARNWISE_VC39_QA_DEPLOYMENT_READINESS.md` | Deploy/APK readiness gates |
| `LEARNWISE_PAY_DEF_01_ROOT_CAUSE_REVIEW.md` | PAY-DEF-01 closed (test-only) |
