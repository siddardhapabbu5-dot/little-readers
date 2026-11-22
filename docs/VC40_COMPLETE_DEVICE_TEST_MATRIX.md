# LEARN WISE — VC40 Complete Device Test Matrix

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 (updated defect acceptance) |
| **APK** | **Built** — `exports/android-staging-apk-level1-vc40-2026-11-22/LearnWise-1.0.0-vc40-r01-r02-staging-lan-4101.apk` · vc **40** · SHA-256 `B8991485FB4AA944561B367A50FD6A5C8529ABB95868A5846191C18CB09256D2` |
| **Primary device** | Samsung S24 `RZCX42381TM` / SM_S921B |
| **API for QA** | Isolated staging LAN `http://192.168.1.20:4101/api` (Option A); bundle confirm `:4101`=1 / `:4100`=0 |
| **Defect register** | `docs/LEARNWISE_DEFECT_REGISTER_DEF01_DEF02_DEF03.md` |
| **Do not use** | EAS profile named `staging` (points at production); dirty `:4100` worktree API |

**Status key for matrix rows:** PENDING until executed · then PASS/FAIL/BLOCKED.  
**Defects DEF-01 / DEF-02 / DEF-03:** do **not** mark COMPLETE without S24 evidence below.

---

## Preconditions (gate)

| # | Gate | Status now |
|---|------|------------|
| G1 | Staging Option A isolated `:4101` + S0–S8 PASS | **PASS** (see `VC40_FINAL_PREBUILD_READINESS_REPORT.md`) |
| G2 | VC40 APK built (versionCode 40), SHA recorded | **PASS** |
| G3 | Install on S24 QA only | **PASS** — installed 2026-11-22 09:15; `versionCode=40` |
| G4 | Confirm baked API host = `192.168.1.20:4101` | **PASS** (bundle scan + device browser health) |

---

## Defect acceptance (DEF-01 / DEF-02 / DEF-03) — Samsung S24

| Case ID | Defect | Exact steps | Pass criteria | Result | Evidence |
|---------|--------|-------------|---------------|--------|----------|
| **D-DEF-01** | **DEF-01** | Staging fixture: change Student password → logout → login with **new** password; retry **old** | New login succeeds; old fails; password persisted | **PASS** | `e03-old-*` reject; `e05-new-c.png` Home |
| **D-DEF-02** | **DEF-02** | After password change, land on login | **Student** tab active; Student ID intent/prefill where applicable; not Parent default | **PASS** | VC41 `t03-result.png` + restart/logout/repeat; Parent `t10-parent.png` |
| **D-DEF-03** | **DEF-03** | 1) Student login 2) Student Home 3) Tap **top trophy** 4) Confirm Rewards 5) Confirm session still active 6) Back + repeat | Rewards opens; **no** login/credential prompt; session remains Student; consistent on repeat; Parent/Admin trophy behaviour unchanged if checked | **PASS** | `d06-def03-trophy.png`; repeat `d09` |

**DEF-03 title (register):** Student Home trophy causes unexpected login screen.

---

## A. Samsung S24 — Student core (post-install)

| Case ID | Checkpoint / maps to | Steps | Pass criteria |
|---------|----------------------|-------|---------------|
| D-S24-01 | Phase3-7 / P5-04/05 / SP6-06 / P7-04 | Student login → Home | Daily goal not stuck 0/5 when progress exists; Stars/Words reflect overview |
| D-S24-02 | Phase3-8 / P5-06 / SP6-07 / P7-05 | Open Rewards | Achievements board non-empty catalog; earned/locked sensible |
| D-S24-03 | Phase3-9 / SP6-13 / P7-05 | Home/Games/Rewards | No Challenge World entry for Student |
| D-S24-04 | **DEF-03** / SP7-12 | Same as **D-DEF-03** (primary trophy path) | Rewards opens; session stays; not Login |
| D-S24-05 | **DEF-03** related | Bottom nav Rewards 🏆 | Rewards opens; no logout |
| D-S24-06 | P7-06 / E-VC39-01 | Learn → lessons | No crash; no false session clear |
| D-S24-07 | P7-06 / SP6-12 / P6-04 | Background 30s → foreground; force-stop restore | Stay Student; no false Session expired |
| D-S24-08 | **DEF-01** / SP6-10 | Same as **D-DEF-01** | New password works; old fails |
| D-S24-09 | **DEF-02** / SP6-11 | Same as **D-DEF-02** | Login **Student** tab + ID intent |
| D-S24-10 | P6-01 watch | Core Student journey | No crash |
| D-S24-11 | P7-10 / P6-02 | Logcat during D-S24-01…10 | No ANR / fatal |
| D-S24-12 | TTS (accepted) | Listen word | TTS plays (owner prior PASS) |

---

## B. Samsung S24 — Parent / Admin / grades

| Case ID | Checkpoint | Steps | Pass criteria | Result | Evidence |
|---------|------------|-------|---------------|--------|----------|
| D-S24-20 | P7-07 | Parent Email+Password | Login OK; no Student chrome bleed | **PASS** | VC41 `exports/final100-s24-stage1/g-03.png` → PIN gate |
| D-S24-21 | P7-08 / P1-08 | Parent PIN | Reject wrong / accept correct; **do not change PIN product** | **PASS** | Unlock → `parent-home-00.png`; wrong → `Incorrect PIN` `wr-04-reject` |
| D-S24-22 | P7-09 | Grade 1 Student | Grade 1 OK; Grades 2–4 locked | **PASS** | Prior VC40 + Parent seats G2–4 “Needs seat/subscription” |
| D-S24-23 | P6-07 | Permissions / links | Essential prompts only; legal links open | **PENDING** | — |
| D-S24-24 | P6-08 | Privacy essentials | Spot-check privacy request / no cross-child data | **PENDING** | — |
| D-S24-25 | Payment UI | Open subscription (no live charge) | UI loads; **no** live payment / Play change | **PASS** | `parent-plan-01.png` ACTIVE plan; no live charge |

---

## C. Accessibility / tablet / TV

| Case ID | Checkpoint | Hardware | Pass |
|---------|------------|----------|------|
| D-A11Y-01 | T-UI-02 | S24 TalkBack | Buttons/fields announced; usable nav |
| D-A11Y-02 | T-UI-02 | Contrast spot | Readable primary text |
| D-TAB-01 | T-UI-03 | Android tablet | Portrait/landscape; content width sane |
| D-TV-01 | T-UI-04 | Android TV or emulator | Grade theme / pairing path |
| D-G4-01 | T-UI-01 | Entitled multi-grade account if available | Four-grade Home themes/labels |

---

## D. Network / stability

| Case ID | Checkpoint | Method | Pass |
|---------|------------|--------|------|
| D-NET-01 | P6-03 | Airplane / Wi-Fi toggle mid-load | Recover without corrupt session; clear error |
| D-ANR-01 | P6-02 | logcat `am_anr` during core path | No ANR |

---

## E. Evidence to capture

- Screenshots: Home daily, Rewards, no CW, **trophy→Rewards (DEF-03)**, Parent login, Grade lock  
- DEF-01: before/after password change login outcomes (no password values in docs)  
- DEF-02: login screen showing Student tab after change  
- DEF-03: Home trophy → Rewards; second pass for consistency; prove **not** login  
- `dumpsys` versionCode + APK SHA-256  
- Short note on any Login bounce (auto-FAIL **DEF-03** / session)  
- Logcat excerpt if ANR/crash  

---

## Mapping to registers (preserve IDs)

| Matrix | Original IDs |
|--------|--------------|
| **D-DEF-01 / D-DEF-02 / D-DEF-03** | **DEF-01 / DEF-02 / DEF-03** (separate IDs) |
| D-S24-01…03 | Phase3-7/8/9, P5-04…06, SP6-06/07/13, P7-04/05 |
| D-S24-04…05 | DEF-03, SP7-12 |
| D-S24-08…09 | DEF-01, DEF-02, SP6-10, SP6-11 |
| D-S24-07 | SP6-12, P6-04, P7-06 |
| D-S24-20…22 | P7-07…09 |
| D-A11Y / TAB / TV / G4 | T-UI-01…04 |
| D-NET / ANR | P6-02, P6-03 |

**Do not mark DEF-01 / DEF-02 / DEF-03 COMPLETE until S24 VC40 evidence is recorded PASS.**
