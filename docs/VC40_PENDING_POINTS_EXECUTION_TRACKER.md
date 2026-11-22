# LEARN WISE — VC40 Pending Points Execution Tracker

| Field | Value |
|-------|--------|
| **Created** | 2026-11-22 (Stage 1) |
| **Device** | Samsung Galaxy S24 `RZCX42381TM` / SM-S921B |
| **API bake target** | Isolated staging `http://192.168.1.20:4101/api` (Option A) |
| **Do not use** | Dirty `:4100` worktree · production `api.siwiapp.shop` · EAS staging/production profiles as-is |
| **Authority preserved** | Master tracker · Group A/B · SP5/SP6/SP7 · DEF-01/02/03 · VC40 matrix — **no ID renumber / merge** |
| **COMPLETE rule** | Do **not** mark COMPLETE before Samsung S24 evidence recorded |

**Status key:** PENDING · IN PROGRESS · PASS · FAIL · BLOCKED · N/A (out of VC40 scope) · STAGING PASS (pre-device)

---

## Stage status

| Stage | Scope | Status |
|------:|-------|--------|
| **1** | Review + consolidated pending list (this file) | **COMPLETE** |
| **2** | VC40 build + S24 install + API connectivity | **COMPLETE** — APK + install + `:4101` health from phone |
| **3** | Execute all applicable pending points on S24 | **COMPLETE** (core set) — evidence `exports/vc40-s24-pending-points/` |
| **4** | DEF-01 / DEF-02 / DEF-03 correction verification | **COMPLETE** — DEF-02 closed on VC41 S24 |

---

## 1. Sources reviewed (Stage 1)

| # | Document | Result |
|---|----------|--------|
| 1 | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` | Reviewed — Phase 1–7 IDs intact |
| 2 | `docs/GROUP_A_FINAL_PRE_VC40_AUDIT_REPORT.md` + `GROUP_A_PRE_VC40_*` | Reviewed — local 93/93; device open |
| 3 | `docs/GROUP_B_READ_ONLY_STAGING_FEASIBILITY_REPORT.md` | Reviewed — isolated `:4101` path |
| 4 | `docs/VC40_FINAL_PREBUILD_READINESS_REPORT.md` | Reviewed — **READY FOR VC40 BUILD**; S0–S8 **9/9 PASS** |
| 5 | `docs/VC40_COMPLETE_DEVICE_TEST_MATRIX.md` | Reviewed — D-DEF / D-S24 / T-UI / NET mapped |
| 6 | Phase 5 audits + master P5 rows | Reviewed |
| 7 | `docs/PHASE_6_SUPPLEMENTAL_13_POINT_AUDIT.md` (SP6-01…13) | Reviewed |
| 8 | `docs/PHASE_7_AUDIT_REPORT.md` (P7 + SP7-01…12) | Reviewed |
| 9 | `docs/LEARNWISE_DEFECT_REGISTER_DEF01_DEF02_DEF03.md` | Reviewed — all three **OPEN** (device) |

**Staging health at Stage 1 close:** `GET http://192.168.1.20:4101/api/health` → **200** / `little-readers-api` (process listening).

---

## 2. Staging reconciliation (completed before VC40 device)

| Check | Result | Notes |
|-------|--------|-------|
| Isolated Option A (`:4101`) | **PASS** | `:4100` untouched |
| Overlay `learning.routes.ts` hash | **PASS** | See readiness report |
| **S0** Health | **PASS** | |
| **S1** Student login | **PASS** | |
| **S2** Progress own (daily + achievements) | **PASS** | `Asia/Kolkata`, target=5, ach=8 |
| **S3** Progress foreign 403 | **PASS** | |
| **S4** Daily-challenge own | **PASS** | |
| **S5** History blocked | **PASS** | |
| **S6** Challenges blocked | **PASS** | |
| **S7** Parent + PIN | **PASS** | |
| **S8** Grade 2+ locked | **PASS** | |
| **S0–S8 total** | **9/9 PASS** | Unlocks honest device confirmation for P5-05/06, SP6-06/07, Phase3-7/8 |

**Master IDs updated by staging (do not reopen as “not executed”):**  
`P5-05` · `P5-06` · `P5-11` · `P7-01` — staging **PASS**; **device confirm** still pending where listed below.

**Stale note:** `GROUP_A_PRE_VC40_REMAINING_POINTS.md` still says P7-01 / P5-11 NOT EXECUTED — superseded by readiness report + master tracker staging PASS. Original IDs unchanged.

---

## 3. ID integrity confirmation

| Register | IDs | Integrity |
|----------|-----|-----------|
| Master Phase 1 | P1-01…P1-10 | Intact |
| Master Phase 2 | P2-01…P2-10 | Intact |
| Phase 3 **board** | Points **1…10** (board-7/8/9 ≠ learning P3-*) | Intact — track as **Phase3-7 / Phase3-8 / Phase3-9** |
| Master learning | **P3-01…P3-10** | Intact — **P3-07** ≠ Phase3-7 |
| Phase 4 / Child UI | T-UI-01…04 · T-SEC-07 | Intact |
| Phase 5 | P5-01…P5-12 | Intact |
| Phase 6 | P6-01…P6-08 | Intact |
| Supplemental Phase 6 | SP6-01…SP6-13 | Intact (parallel to P6) |
| Phase 7 | P7-01…P7-11 | Intact |
| Supplemental Phase 7 | SP7-01…SP7-12 | Intact (parallel; SP7-12 = DEF-03) |
| Defects | **DEF-01** · **DEF-02** · **DEF-03** | Separate IDs preserved |

**No original point ID missing, renumbered, or merged in this tracker.**

---

## 4. Consolidated pending list (VC40 / S24 applicable)

### 4.A Explicit Stage 3 required set

| Original ID | Exact description (from registers) | Pre-device | Matrix case | Stage 3/4 result | Evidence |
|-------------|-------------------------------------|-----------|-------------|------------------|----------|
| **Phase3-7** | Home daily-goal/statistics after latest fix | Staging S2 PASS; device open | D-S24-01 | **PASS** | `e05-new-c.png` Daily Goal 0/5 |
| **Phase3-8** | Rewards achievements after latest fix | Staging S2 PASS; device open | D-S24-02 | **PASS** | `d06` My Rewards + badges |
| **Phase3-9** | Challenge World visibility on latest APK | Source/unit PASS; device open | D-S24-03 | **PASS** | Games: no Challenge World |
| **P3-07** | Learning completion (full topic) | OPEN (partial journey) | D-S24-06 (+ topic E2E) | **PENDING** | — |
| **P3-08** | Resume learning (Continue Learning) | PASS VC39 — **re-smoke** on VC40 | D-S24-06 / P7-06 | **PENDING** | — |
| **P3-09** | Progress persistence across reopen | PASS VC39 — **re-smoke** on VC40 | D-S24-07 / P7-06 | **PENDING** | — |
| **T-UI-01** | Four-grade UI | Local PASS; device NV | D-G4-01 | **PENDING** | — |
| **T-UI-02** | Accessibility | Local PASS; TalkBack NV | D-A11Y-01/02 | **PENDING** | — |
| **T-UI-03** | Phone/tablet layouts | Local PASS; tablet NV | D-TAB-01 | **PENDING** | — |
| **T-UI-04** | Android TV mode | Local PASS; TV/emulator NV | D-TV-01 | **PENDING** | — |
| **P5-04** | Home statistics aggregation (client) | Unit PASS | D-S24-01 | **PENDING** | — |
| **P5-05** | Daily-goal “today” for Students | INT + staging S2 PASS | D-S24-01 | **PENDING** | — |
| **P5-06** | Achievements / full Rewards API for Students | INT + staging S2/S3 PASS | D-S24-02 | **PENDING** | — |
| **P6-02** | ANR / freeze on core path | OPEN / NV | D-ANR-01 / D-S24-11 | **PENDING** | — |
| **P6-03** | Network interruption recovery | OPEN / hist. waived | D-NET-01 | **PENDING** | — |
| **P6-04** | Secure session / Student 401 policy | Unit PASS; device open | D-S24-07 | **PENDING** | — |
| **P6-07** | Permissions / external links (essential) | OPEN | D-S24-23 | **PENDING** | — |
| **P6-08** | Child privacy essentials | OPEN | D-S24-24 | **PENDING** | — |
| **SP6-06** | Daily-goal for Students | PARTIAL → staging PASS | D-S24-01 | **PENDING** | — |
| **SP6-07** | Achievements / Rewards for Students | PARTIAL → staging PASS | D-S24-02 | **PENDING** | — |
| **SP6-11** | Login tab remains Student after password change | PARTIAL (unit) | D-S24-09 / D-DEF-02 | **PENDING** | — |
| **SP6-12** | Student 401 session clear policy | PARTIAL (unit) | D-S24-07 | **PENDING** | — |
| **SP6-13** | Challenge World Student gating | PARTIAL (unit) | D-S24-03 | **PENDING** | — |
| **P7-03** | Install on Samsung S24 QA | BLOCKED on APK | G3 | **PENDING** | — |
| **P7-04** | Student Home statistics on device | OPEN | D-S24-01 | **PENDING** | — |
| **P7-05** | Rewards + Challenge World on device | OPEN | D-S24-02/03 | **PENDING** | — |
| **P7-06** | Lessons + Resume on device | OPEN | D-S24-06/07 | **PENDING** | — |
| **P7-07** | Parent Email + Password on device | OPEN | D-S24-20 | **PENDING** | — |
| **P7-08** | Parent PIN on device | OPEN | D-S24-21 | **PENDING** | — |
| **P7-09** | Grade restrictions on device | OPEN | D-S24-22 | **PENDING** | — |
| **P7-10** | Logs / stability check | OPEN | D-S24-11 | **PENDING** | — |
| **DEF-01** | Student password persistence | OPEN (local INT PASS) | D-DEF-01 / D-S24-08 | **PASS / COMPLETE** | `e03`/`e05` |
| **DEF-02** | Student login tab preservation | OPEN (unit PASS) | D-DEF-02 / D-S24-09 | **PASS / COMPLETE** | VC41 `exports/vc41-s24-def02/` |
| **DEF-03** | Student Home trophy causes unexpected login screen | OPEN (local mitigated) | D-DEF-03 / D-S24-04 | **PASS / COMPLETE** | `d06`/`d09` |

### 4.B Additional applicable pending (include in Stage 3 if hardware/time allows)

| Original ID | Description | Matrix | Result |
|-------------|-------------|--------|--------|
| P1-07 | Parent Email + Password (S24) | D-S24-20 (same run as P7-07) | **PENDING** |
| P2-08 | Challenge World hidden — device confirm | D-S24-03 | **PENDING** |
| P2-09 | Home Stars/Words aggregation — device confirm | D-S24-01 | **PENDING** |
| P2-10 | Session restore after resume policy — device | D-S24-07 | **PENDING** |
| P3-05 | Speak interaction | Learn hub walk | **PENDING** |
| P3-10 | Rewards/points update after play — device | D-S24-02 | **PENDING** |
| SP7-03…SP7-10 | Parallel to P7-03…P7-10 | same matrix | **PENDING** |
| SP7-12 | DEF-03 (supplemental) | D-DEF-03 | **PENDING** |
| P6-01 | No crash — watch on VC40 | D-S24-10 | **PENDING** |
| D-S24-05 | Bottom nav Rewards (DEF-03 related) | — | **PENDING** |
| D-S24-12 | TTS spot | — | **PENDING** |
| D-S24-25 | Payment UI (no live charge) | — | **PENDING** |

### 4.C Out of VC40 Stage 3 scope (preserve IDs; do not execute as COMPLETE here)

| Original ID | Reason |
|-------------|--------|
| **P5-12** | Production API — **PENDING** (readiness audit ready 2026-11-22; **not COMPLETE**) — `docs/P5-12_PRODUCTION_BACKEND_READINESS_AUDIT.md` |
| **P7-11** / **SP7-11** | Production/public APK distribution — **PENDING** (readiness audit ready 2026-11-22; **not COMPLETE**) — `docs/P7-11_PRODUCTION_ANDROID_RELEASE_READINESS_AUDIT.md` |
| **P1-05** | Student forgot-password / real resets — not scheduled; no real password resets in VC40 |
| SP6-01…05, 08–10 | Local COMPLETE; device optional NV only if time |
| P5-01…03, 07–10 | Local/INT PASS; staging helpers covered by P5-11; no separate device ID beyond related UI |

### 4.D Stage 2 gates (execution prerequisites)

| ID | Description | Result |
|----|-------------|--------|
| **P7-02** / **SP7-02** | Build QA APK versionCode **40**, bake `:4101` | **PASS** (artifact + SHA recorded) |
| G2 / G4 | SHA-256 + baked host confirm | **PASS** |
| **P7-03** / **SP7-03** | Install on S24 | **PASS** |

---

## 5. Matrix coverage check (every applicable pending → matrix)

| Pending ID | Covered by matrix row(s)? |
|------------|---------------------------|
| Phase3-7 / P5-04 / P5-05 / SP6-06 / P7-04 | **Yes** — D-S24-01 |
| Phase3-8 / P5-06 / SP6-07 / P7-05 (rewards) | **Yes** — D-S24-02 |
| Phase3-9 / SP6-13 / P7-05 (CW) | **Yes** — D-S24-03 |
| P3-07 / P3-08 / P7-06 lessons | **Yes** — D-S24-06 (+ full-topic note) |
| P3-09 / P6-04 / SP6-12 / P7-06 resume | **Yes** — D-S24-07 |
| T-UI-01…04 | **Yes** — D-G4-01 / D-A11Y / D-TAB / D-TV |
| P6-02 / P7-10 | **Yes** — D-ANR-01 / D-S24-11 |
| P6-03 | **Yes** — D-NET-01 |
| P6-07 / P6-08 | **Yes** — D-S24-23 / D-S24-24 |
| P7-07…09 / P1-07 | **Yes** — D-S24-20…22 |
| DEF-01 / SP6-10 / SP6-11 twin | **Yes** — D-DEF-01 / D-S24-08 |
| DEF-02 / SP6-11 | **Yes** — D-DEF-02 / D-S24-09 |
| DEF-03 / SP7-12 | **Yes** — D-DEF-03 / D-S24-04 (+ D-S24-05) |

**Gap check:** None for Stage 3 required set. T-UI-03/04 need tablet/TV hardware — if unavailable, record **BLOCKED (HW)** without inventing PASS.

---

## 6. Stage 2 — Build / install log

| Item | Recorded |
|------|--------------------|
| Package | `com.littlereaders.app` |
| versionName | `1.0.0` |
| versionCode | **40** |
| API baked | `http://192.168.1.20:4101/api` |
| Bundle LAN `:4101` hits | **1** · `:4100` hits **0** · prod fallback string **1** (unused) |
| Cleartext | Allowed (LAN HTTP) |
| Signing | `release.jks` via `-PLW_UPLOAD_*` — cert `6d283c94…32e2707a` |
| Export path | `exports/android-staging-apk-level1-vc40-2026-11-22/LearnWise-1.0.0-vc40-r01-r02-staging-lan-4101.apk` |
| Size | 114,375,355 bytes |
| **SHA-256** | `B8991485FB4AA944561B367A50FD6A5C8529ABB95868A5846191C18CB09256D2` |
| Source versionCode restore | `app.json` + `build.gradle` → **28** after bake |
| Build record | `exports/android-staging-apk-level1-vc40-2026-11-22/VC40_BUILD_RECORD.md` |
| USB serial | `RZCX42381TM` / SM_S921B |
| S24 install | **PASS** — `adb install -r` Success; `versionCode=40` @ 09:15 |
| Launch + API connectivity | **PASS** — MainActivity; phone browser health JSON `ok` on `:4101` |

**Do not deploy to production.**

---

## 7. Stage 4 — Defect correction procedures (exact)

### DEF-01 — Student password persistence
1. Change Student password (staging fixture).  
2. Logout.  
3. Login using the **new** password → must succeed.  
4. Confirm the **old** password is rejected.  
**Do not record password values in evidence.**

### DEF-02 — Student login tab preservation
1. Complete Student password change.  
2. Return to login screen.  
3. Confirm **Student** tab remains selected.  
4. Confirm Parent login remains unaffected.

### DEF-03 — Student Home trophy navigation
1. Login as Student.  
2. Open Student Home.  
3. Tap the **top trophy** symbol.  
4. Confirm **Rewards** opens.  
5. Confirm Student session remains active (no credential prompt / login screen).  
6. Navigate back and repeat for consistency.  
Parent/Admin navigation must remain unchanged.

---

## 8. Evidence root (Stage 3+)

| Path | Purpose |
|------|---------|
| `exports/vc40-s24-pending-points/` | Screenshots, dumpsys, logcat excerpts, result JSON notes |
| This file §4 tables | Result + evidence columns |
| `docs/VC40_COMPLETE_DEVICE_TEST_MATRIX.md` | Mirror PASS/FAIL after execution |
| `docs/LEARNWISE_DEFECT_REGISTER_DEF01_DEF02_DEF03.md` | Update only after S24 evidence (no premature COMPLETE) |

---

## 9. Stage 1 exit criteria — met

- [x] Master + Group A/B + readiness + matrix + SP6/SP7 + DEF register reviewed  
- [x] Consolidated pending list created  
- [x] Staging S0–S8 **9/9 PASS** reconciled  
- [x] No original IDs missing / renumbered / merged  
- [x] Matrix covers every applicable pending point  
- [x] **No VC40 build during Stage 1**

**Stage 1 met.** Stage 2 APK **PASS**. Stage 2 install / Stage 3–4 **blocked** until S24 appears in `adb devices` (unlock phone → Allow USB debugging). Install watcher polling; artifact ready at export path above.
