# LEARN WISE — Group A Pre-VC40 Remaining Points

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Companion** | `GROUP_A_FINAL_PRE_VC40_AUDIT_REPORT.md` |
| **Claim** | Pre-VC40 local work is **not** 100% acceptance-complete while staging/device legs remain |

---

## Still PARTIAL (local PASS; staging and/or VC40 required)

| ID | Exact description | Needs staging | Needs VC40/device |
|----|-------------------|:-------------:|:-----------------:|
| Phase3-7 | Home daily-goal/statistics after latest fix | Yes | Yes (S24) |
| Phase3-8 | Rewards achievements after latest fix | Yes | Yes |
| Phase3-9 | Challenge World visibility on latest APK | Optional | Yes |
| T-UI-01 | Four-grade UI | No* | Yes (entitled walkthrough) |
| T-UI-02 | Accessibility | No | Yes (TalkBack/contrast) |
| T-UI-03 | Android phone/tablet layouts | No | Yes (tablet) |
| T-UI-04 | Android TV mode | No | Yes (TV/emulator) |
| P5-04 | Home statistics aggregation (client) | Prefer | Yes |
| P5-05 | Daily-goal “today” for Students | Yes | Yes |
| P5-06 | Achievements / full Rewards API for Students | Yes | Yes |
| P6-04 | Secure session / Student 401 policy | No | Yes (resume) |
| P6-07 | Permissions / external links (essential) | No | Yes (UX spot-check) |
| P6-08 | Child privacy essentials | No | Yes (essentials checklist) |
| SP6-06 | Daily-goal for Students | Yes | Yes |
| SP6-07 | Achievements / Rewards | Yes | Yes |
| SP6-11 | Login tab after password change | No | Yes |
| SP6-12 | Student 401 session policy | No | Yes |
| SP6-13 | Challenge World Student gating | No | Yes |
| DEF-01 | Student password persistence | Prefer smoke | Yes |
| DEF-02 | Login tab preservation | No | Yes |
| DEF-03 / SP7-12 | Rewards trophy → Rewards; no logout | Prefer | Yes |

\*Grade entitlement APIs local PASS; UI themes local PASS.

---

## NOT VERIFIED (no adequate local harness)

| ID | Exact description | Why |
|----|-------------------|-----|
| P6-02 | ANR / freeze on core path | Needs logcat / device timing |
| P6-03 | Network interruption recovery | Needs fault injection / device |

---

## BLOCKED / NOT EXECUTED (approval gates)

| ID / register | Status | Blocker |
|---------------|--------|---------|
| P7-01 / Option A staging | **NOT EXECUTED** | Dirty worktree sibling modules would load on restart; isolated run not yet approved |
| P7-02 VC40 APK | **PREP READY / NOT BUILT** | Needs owner APK approval after staging |
| P7-03 S24 install | **BLOCKED** | After P7-02 |
| P5-11 Staging API has Student helpers | Not executed | Same as Option A |
| P5-12 Production API | **BLOCKED** | Separate production approval |

---

## COMPLETE at local-only bar (device legs still noted elsewhere)

| ID | Note |
|----|------|
| P6-05 | Student data separation — JWT foreign 403/404 |
| P6-06 | Secrets not in reports/logs — scrubbing policy |
| SP6-01…05, 08–10 | Prior supplemental COMPLETE (local); device optional NV where noted |

---

## Outstanding defects

| Defect | Status | Close requires |
|--------|--------|----------------|
| DEF-01 Password persistence | OPEN on live/device; local INT PASS | Staging/prod smoke + VC40 login |
| DEF-02 Login tab | OPEN on device; unit PASS | VC40 |
| DEF-03 Trophy → Rewards / session | OPEN on device; unit PASS | VC40 S24 |

---

## Approvals still required from owner

1. Isolated staging Option A execute (clean worktree / isolated tree strategy).  
2. VC40 APK build + S24 install.  
3. Later: production API deploy (P5-12) — separate.  
4. Optional: temporary sibling revert waiver for in-place staging restart.

---

## Pre-VC40 vs post-VC40

| Lane | State |
|------|--------|
| **Pre-VC40 local evidence** | Strong — **93/93** automated PASS this final pass |
| **Pre-VC40 staging execute** | **Not done** |
| **Post-VC40 device** | **Not started** — see `VC40_COMPLETE_DEVICE_TEST_MATRIX.md` |
| **100% Group A acceptance** | **Not claimed** |
