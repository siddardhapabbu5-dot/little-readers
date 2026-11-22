# LEARN WISE — Phase 6 Completion Plan  
## Android stability, security, child safety (P6-01 … P6-08)

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Authoritative tracker** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` |
| **Prior audit** | `docs/PHASE_6_SUBSCRIPTION_PAYMENT_AUDIT.md` |
| **Objective** | Path to **100% COMPLETE** for authoritative Phase 6 only |
| **Mode** | **PLANNING ONLY** — no source, tracker, deploy, APK, DB, or payment changes |
| **Note** | Older T-PAY “Phase 6” is **out of scope** for this plan |

---

## 1. Exact original Phase 6 tasks (master tracker)

**Title:** Phase 6 — Android stability, security, child safety

| ID | Exact original test case wording | Tracker status | Audit rollup |
|----|----------------------------------|----------------|--------------|
| P6-01 | No crash on core Student journey | **PASS** | Near-COMPLETE (VC39); re-smoke on VC40 |
| P6-02 | ANR / freeze on core path | **OPEN** | **Outstanding** |
| P6-03 | Network interruption recovery | **OPEN** / waived historically | **Outstanding** |
| P6-04 | Secure session / Student 401 policy | **PASS** (unit) | **Outstanding** (device) |
| P6-05 | Student data separation | **PASS** | COMPLETE (local INT) |
| P6-06 | Secrets not in reports/logs | **PASS** | COMPLETE (process) |
| P6-07 | Permissions / external links (essential) | **OPEN** | **Outstanding** |
| P6-08 | Child privacy essentials | **OPEN** | **Outstanding** |

**Focus of this plan:** P6-02, P6-03, P6-04, P6-07, P6-08.

---

## 2. Baseline evidence re-checked this planning pass

| Suite / evidence | Result |
|------------------|--------|
| `node --import tsx apps/mobile/services/session.test.ts` | **ok** |
| `student-learning-jwt.test.ts` + `account-deletion-request.test.ts` + `privacy-policy-workflow.test.ts` | **3 files / 28 PASS** |
| VC39 S24 Student journey | Prior **PASS** (P6-01) |
| AD-30 slow-network | Historical **WAIVED** (no Clumsy/mitm) |

No point marked COMPLETE solely from this plan.

---

## 3. Outstanding points — detailed plans

---

### P6-02 — ANR / freeze on core path

#### Why not COMPLETE
**Missing test evidence only** (not a known open code defect). Tracker: “Not formally scored.” No structured ANR observation on VC39.

#### Affected areas
| Layer | Paths / components |
|-------|-------------------|
| Android | Full Student journey: Login → Home → Learn → Play (Listen/Spell/Match) → Games → Rewards → Profile |
| Hot paths | `apps/mobile/app/play.tsx`, `(tabs)/*`, TTS/`expo-speech`, image load, `apiRequest` |
| Observability | `adb logcat` (`ActivityManager`, `am_anr`, JS ErrorBoundary in `_layout.tsx`) |

#### Implementation gaps vs evidence
| Type | Finding |
|------|---------|
| Implementation gap | **None identified** for a specific freeze bug |
| Missing evidence | Formal ANR/freeze matrix on device with logcat |

#### Before VC40
- Write ANR observation checklist (below acceptance).
- Ensure release ErrorBoundary remains in `_layout.tsx` (already present — inspect only this pass).
- Optional: document “expected” slow TTS / first image load vs true ANR (>5s input freeze).

#### Requires staging / VC40
- **VC40 device required** — Samsung S24 (or approved QA device) with VC40 installed.
- Staging API optional (can use current entitled Student against approved API).

#### Recommended fix
1. No code change until a freeze is observed.  
2. On VC40: run core journey twice (cold start + warm) while capturing logcat.  
3. If ANR/freeze found → file defect with stack/trace; then implement fix in a later change pass.  
4. If none → mark COMPLETE with logcat excerpt evidence.

#### Acceptance criteria (COMPLETE)
- [ ] Cold + warm Student core path completed without ANR dialog.  
- [ ] `adb logcat` filtered for `ANR` / `am_anr` shows **no** Learn Wise package ANR during the run.  
- [ ] No multi-second UI freeze on Log In, Home load, Listen Play, Match It, tab switches.  
- [ ] Evidence saved under `exports/` or Phase 7 device notes (paths + timestamps).

#### External approvals
- VC40 APK build + install approval.  
- Device access (S24).

---

### P6-03 — Network interruption recovery

#### Why not COMPLETE
**Missing device evidence**; historically **AD-30 WAIVED** (no approved network shaper). Source already has offline UX (`NetworkBanner`, `network.ts` messaging) but recovery was not scored as PASS.

#### Affected areas
| Layer | Paths |
|-------|--------|
| Client | `apps/mobile/services/network.ts`, `components/NetworkBanner.tsx`, `services/api.ts` (timeouts / NETWORK_UNAVAILABLE), `_layout.tsx` resume probe |
| Play | `play.tsx` (no offline queue by design) |
| Prior docs | `LEVEL1_ANDROID_DEVICE_ACCEPTANCE.md` AD-30 **WAIVED** |

#### Implementation gaps vs evidence
| Type | Finding |
|------|---------|
| Implementation | Offline banner + “no offline play/queue” policy **present** |
| Gap | Formal interrupt → restore → continue learning matrix **not executed** this cycle |
| Product choice | Owner may **ACCEPT waiver** again (counts as closed via ACCEPTED/WAIVED policy) **or** require PASS with tool |

#### Before VC40
- Owner decision: **WAIVE again** (document ACCEPTED) **or** **require PASS**.  
- If require PASS: approve tool (Clumsy / mitmproxy / airplane-mode procedure).  
- Prep checklist: airplane mode toggle (no root) as minimum path if shaper unavailable.

#### Requires staging / VC40
- **VC40 device** for interrupt test.  
- Staging helpful but not mandatory if production/staging API already reachable.

#### Recommended fix
**Option A (preferred if tool unavailable):** Owner explicitly **ACCEPTS** P6-03 as waived (same as AD-30), with documented rationale — then tracker can move to ACCEPTED/COMPLETE-with-waiver per project policy.  
**Option B:** On VC40, airplane-mode / Wi-Fi toggle:
1. Mid-Learn: disconnect → banner “No connection” visible.  
2. Reconnect → dismiss / resume; login session intact.  
3. Submit an answer after reconnect → succeeds (no silent local queue).  
4. Optional: approved Clumsy slow-network if owner provides tool.

#### Acceptance criteria
**If Option B (PASS):**
- [ ] Disconnect shows NetworkBanner / friendly timeout (no crash).  
- [ ] Reconnect allows continued learning without forced re-login (unless session actually revoked).  
- [ ] No offline answer queue (answers only when online).  
- [ ] Screenshots + notes filed.

**If Option A (WAIVE/ACCEPT):**
- [ ] Written owner waiver referencing AD-30 precedent.  
- [ ] Point closed as **ACCEPTED** (not false PASS).

#### External approvals
- Owner: waive vs test.  
- If test: tool approval and/or airplane-mode procedure approval.  
- VC40 install.

---

### P6-04 — Secure session / Student 401 policy

#### Why not COMPLETE
**Implementation largely done; device evidence missing.** Unit tests PASS; tracker next action = “Device resume smoke.” Defect E-VC39-10 closed in source but not re-proven on post-fix APK for resume / Parent-only 401.

#### Affected areas
| Layer | Paths |
|-------|--------|
| Policy | `apps/mobile/services/session.ts` (`shouldClearStudentSessionOn401`) |
| API client | `apps/mobile/services/api.ts` |
| Gate | `apps/mobile/components/AuthGate.tsx` (`/student/auth/me`) |
| Layout | `apps/mobile/app/_layout.tsx` (unauthorized → login; Student intent) |
| Learn | `apps/mobile/app/(tabs)/learn.tsx` (skip Parent `/devices/register` for STUDENT) |
| Tests | `apps/mobile/services/session.test.ts` |

#### Implementation gaps vs evidence
| Type | Finding |
|------|---------|
| Implementation | Student clears session only on `SESSION_REVOKED` or `/student/auth/*` 401 |
| Evidence | Unit **PASS**; VC39 Learn bounce fix **PASS**; **resume smoke after background** not scored for P6-04 |
| Recent related | Login-intent / Parent-tab race fixes exist in local source — need VC40 to ship |

#### Before VC40
- Keep `session.test.ts` in regression (executed **ok** this plan).  
- Confirm checklist for device smoke (below).  
- **Do not** mark COMPLETE before device evidence (per rules).

#### Requires staging / VC40
- **VC40 APK** (includes session + login-intent fixes).  
- Staging API preferred if Student progress overview still undeployed; session policy itself is client-side.

#### Recommended fix
1. Ship VC40 with current session policy (+ login-intent if approved in same build).  
2. Device smoke:
   - Student login → Learn → no bounce.  
   - Background app 30s+ → foreground → still Student Home (or intentional re-login only if token dead).  
   - Hit a Parent-only path if reachable → must **not** wipe Student session.  
   - Force `SESSION_REVOKED` (second device login) → clear + Student login tab.

#### Acceptance criteria
- [ ] `session.test.ts` remains PASS.  
- [ ] VC40: Learn tab does not bounce Student to Login (regression of VC39).  
- [ ] VC40: App resume does not falsely clear Student session.  
- [ ] VC40: Parent-only 401 does not logout Student.  
- [ ] VC40: True `SESSION_REVOKED` does logout Student.  
- [ ] Short evidence note + screenshots.

#### External approvals
- VC40 build/install.  
- Optional staging API if testing progress endpoints simultaneously.

---

### P6-07 — Permissions / external links (essential)

#### Why not COMPLETE
**Missing audit evidence this cycle** (tracker OPEN). Permissions are declared in `app.json`; outbound `Linking.openURL` exists — neither was formally scored on device for “essential only / safe targets.”

#### Affected areas
| Layer | Paths |
|-------|--------|
| Manifest | `apps/mobile/app.json` — Android `permissions`: INTERNET, ACCESS_NETWORK_STATE, CAMERA; large `blockedPermissions` list |
| External links | `agreements.tsx`, `PolicyDocumentsSection.tsx`, `certificate-pdf.ts` (WhatsApp), `GooglePlaySubscribe.tsx` (Play manage), `admin-lessons.tsx` |
| Camera | expo-camera usage (admin/content or student features as applicable) |

#### Implementation gaps vs evidence
| Type | Finding |
|------|---------|
| Implementation | Relatively locked-down permission set + blocked dangerous perms |
| Evidence gap | No checklist PASS that (a) only essential perms granted at runtime, (b) each external link opens expected https/store/WhatsApp target, (c) no unexpected deep links |

#### Before VC40
- Produce permissions inventory table (declared vs blocked) — **documentation only** (this plan seeds it).  
- Produce external-link inventory (screen → URL purpose).  
- Decide if CAMERA is essential for Student Grade 1 path (if unused on Student journey, note as Admin-only or defer).

#### Requires staging / VC40
- **VC40 device** App info → Permissions UI screenshot.  
- Tap each Student/Parent essential outbound link once.

#### Recommended fix
1. **Inspect-only inventory** before build (no code unless a non-essential permission or unsafe URL is found).  
2. If CAMERA unused on Student path and not required: owner may approve removing/narrowing in a later **implementation** pass (not this planning pass).  
3. On VC40: verify runtime prompts and link targets.

**Seed inventory (source inspect):**

| Permission / link | Purpose | Student essential? |
|-------------------|---------|----------------------|
| INTERNET | API | Yes |
| ACCESS_NETWORK_STATE | Banner / connectivity | Yes |
| CAMERA | Declared | Confirm on device / feature use |
| Agreements / policy PDFs | Legal docs via API URL | Parent/Admin |
| WhatsApp share (certificates) | Optional share | Parent/Student cert flow |
| Google Play manage subscription | Store | Parent Android pay |
| Admin lessons web URL | Admin only | No |

#### Acceptance criteria
- [ ] Permissions inventory documented and matches `app.json` (+ device App info).  
- [ ] No unexpected dangerous permissions granted on VC40 Student install.  
- [ ] Each essential external link opens the intended destination (or system chooser) without crash.  
- [ ] Unsafe/unexpected http or phishing-like targets = FAIL → fix before COMPLETE.

#### External approvals
- VC40 install.  
- Any permission removal = separate code-change approval.

---

### P6-08 — Child privacy essentials

#### Why not COMPLETE
**Missing essential spot-check evidence.** Tracker: not expanded to full compliance project; privacy **intake** and policy APIs exist, but P6-08 was never closed with a child-safety checklist on device.

#### Affected areas
| Layer | Paths |
|-------|--------|
| Mobile | `apps/mobile/app/privacy-request.tsx`, Parent gate on adult screens, Student Profile (limited tools), `RequireParentGate` |
| Backend | `server/src/privacy/*` — policy publish, deletion/DATA_ACCESS **request intake** (no auto-delete) |
| Tests | `privacy-policy-workflow.test.ts`, `account-deletion-request.test.ts` — **PASS** this plan (28 tests in combined run with JWT) |
| Auth | Registration privacy acceptance |

#### Implementation gaps vs evidence
| Type | Finding |
|------|---------|
| Implementation (essentials) | Policy fetch; Parent privacy request UI; Student JWT isolation; no full auto-delete (by design) |
| Gap vs full GDPR-style project | Export execution / deletion grace — **out of P6-08 essential scope** per tracker (“spot-check only”) |
| Evidence gap | Device checklist that child cannot reach Parent billing/PIN tools; privacy contact visible when published; deletion request does not wipe data instantly |

#### Before VC40
- Define **essential** checklist (below) — not full T-PRV-01.  
- Confirm local privacy tests stay green (done).  
- Ensure published privacy policy exists on target API (staging/prod) for contact visibility — **owner/staging** if draft-only.

#### Requires staging / VC40
- Device: Student vs Parent capability separation.  
- Staging/prod: published privacy policy for realistic UI.

#### Recommended fix
1. No mandatory code for essentials if checklist PASSes on VC40.  
2. If Student can open Parent-only privacy/billing without gate → defect → implementation pass.  
3. Document that full deletion/export pipeline remains a **separate** privacy program (not blocking P6-08 essentials).

#### Acceptance criteria (essentials only)
- [ ] Student Profile does **not** expose Parent PIN / seat admin / arbitrary other-child tools.  
- [ ] Parent Privacy request screen reachable only under Parent session (+ gate as designed).  
- [ ] Privacy policy endpoint returns published content on target API (or documented staging gap).  
- [ ] Deletion/data request creates **intake only** (account still works until admin fulfills) — matches server design.  
- [ ] Certificate share does not leak Parent secrets (password/tokens) — spot-check share text.  
- [ ] Evidence notes filed; point can be COMPLETE without solving full anonymisation/export backlog.

#### External approvals
- VC40.  
- Staging/prod privacy policy publish if contact missing.  
- Full deletion/export product work = separate owner approval (not required for P6-08 essentials).

---

## 4. Already strong points (path to 100% with light re-smoke)

| ID | Before VC40 | After VC40 |
|----|-------------|------------|
| **P6-01** | Keep VC39 PASS as baseline | Re-smoke core journey + logcat (pairs with P6-02) |
| **P6-05** | Local INT sufficient | Optional foreign-child 403 spot-check |
| **P6-06** | Continue scrubbing reports | Confirm VC40 evidence packs omit secrets |

These three can stay COMPLETE if VC40 re-smoke finds no regression.

---

## 5. Before VC40 work (summary)

| Work | Points | Owner needed? |
|------|--------|---------------|
| Keep unit/INT green (`session`, privacy, JWT) | P6-04, P6-05, P6-08 | No |
| ANR + network + permissions + privacy **checklists** | P6-02, 03, 07, 08 | Review |
| Decide P6-03 waive vs test | P6-03 | **Yes** |
| Confirm privacy policy published on target API | P6-08 | Staging/prod as applicable |
| **No source changes in this planning pass** | — | — |

---

## 6. After VC40 work (summary)

| Work | Points |
|------|--------|
| Install VC40 on S24 | All outstanding |
| ANR/freeze observation + logcat | P6-02 (+ P6-01 re-smoke) |
| Network interrupt / or record waiver | P6-03 |
| Session resume + 401 policy smoke | P6-04 |
| Permissions + external links | P6-07 |
| Child privacy essentials checklist | P6-08 |
| Update tracker statuses **only after evidence** | All |

---

## 7. External approval dependencies

| Approval | Needed for |
|----------|------------|
| VC40 APK build | P6-02, 03, 04, 07, 08 device close |
| VC40 install on S24 | Same |
| Staging API (optional) | P6-08 policy publish; combined Phase 5/7 smokes |
| Network shaper **or** waiver | P6-03 |
| Code-change approval | Only if VC40 finds defects (ANR, bad link, permission) |
| Full privacy deletion/export project | **Not** required to close P6-08 essentials |

---

## 8. Test plan (safe / local now vs device later)

### Local (safe — executed or available)

| Test | Point | Status |
|------|-------|--------|
| `session.test.ts` | P6-04 | **PASS** this plan |
| `student-learning-jwt` foreign 403 | P6-05 | Covered in 28-test batch |
| `privacy-policy-workflow` + `account-deletion-request` | P6-08 backend essentials | **PASS** in batch |

### Device (VC40 — not executed this plan)

| Test | Point |
|------|-------|
| ANR matrix + logcat | P6-02 |
| Airplane / Wi-Fi interrupt | P6-03 |
| Resume + Parent-only 401 + SESSION_REVOKED | P6-04 |
| App permissions UI + link taps | P6-07 |
| Student vs Parent privacy/tools | P6-08 |

---

## 9. Final closure checklist (100% Phase 6)

Use only after evidence exists. Do **not** tick from this planning doc alone.

- [ ] **P6-01** — VC40 core journey no crash (or retain VC39 + VC40 spot-check)  
- [ ] **P6-02** — ANR observation PASS with logcat  
- [ ] **P6-03** — Network recovery PASS **or** owner ACCEPTED waiver  
- [ ] **P6-04** — Device session/401 smoke PASS (+ unit still PASS)  
- [ ] **P6-05** — Still PASS (regression)  
- [ ] **P6-06** — Evidence packs scrubbed  
- [ ] **P6-07** — Permissions + links checklist PASS  
- [ ] **P6-08** — Child privacy essentials checklist PASS  
- [ ] Master tracker Phase 6 updated **with evidence links** (separate approval to edit tracker)  
- [ ] Phase 6 % = **100% / COMPLETE**

---

## 10. Recommended execution order

1. Owner: **P6-03 waive or test** decision.  
2. Owner: **approve VC40** build/install.  
3. Device day: P6-02 → P6-04 → P6-07 → P6-08 → P6-03 (or record waiver) → P6-01 re-smoke.  
4. File evidence → then request tracker update.  
5. Only if FAIL: open implementation task (separate from this plan).

---

## 11. Confirmation

- No application source modified.  
- No master tracker modified.  
- No deploy, DB, APK, payment, commit, or secret exposure.  
- Deliverable: `docs/PHASE_6_COMPLETION_PLAN.md` only.

**STOP** — awaiting owner review before any implementation or VC40 work.
