# Learn Wise — Student Login Release Readiness Report

**Date:** 2026-11-21 (IST)  
**Release intent:** Student ID + Password login distribution (VC37)  
**Priority:** Reliable Student login first; learning-navigation and other enhancements deferred  
**Mode:** Readiness verification only — no password resets, seat/subscription changes, Parent/Admin auth changes, learning/curriculum edits, new APK, backend deploy, Play upload, or git commit/push

**Baseline used:** `docs/LEARNWISE_VC37_SAMSUNG_S24_FINAL_STUDENT_VERIFICATION.md`  
**APK prep used:** `docs/LEARNWISE_LEVEL1_VC37_PRODUCTION_APK_PREPARATION_REPORT.md`

---

## Final recommendation

# **READY** for student distribution of the VC37 production APK

Distribute **only** this artifact (sideload / internal channel — **not** Google Play in this phase):

| Field | Value |
|-------|--------|
| File | `exports/android-production-apk-level1-vc37-2026-11-21/LearnWise-1.0.0-vc37-level1-production-https.apk` |
| Package | `com.littlereaders.app` |
| versionName / versionCode | `1.0.0` / **37** |
| SHA-256 | `2A1A4999D4EEF321D9877D4AD6B4E0E463834BA05A8D0E33433FD7246B48B53E` |
| Signing cert SHA-256 | `6d283c941deb3a2823ea1c11d9dd5c2e7b8ba9e044dbaf0de00e878c32e2707a` |
| API | `https://api.siwiapp.shop/api` |

Student login (SIWIAINA) was verified on Samsung S24 with this exact binary installed (device APK SHA matches export).

---

## Required checks (pre-distribution)

| # | Check | Result |
|---|--------|--------|
| 1 | VC37 APK exists; SHA matches **VC37** approved artifact | **PASS** — SHA `2A1A4999…B53E` (see hash note below) |
| 2 | Package ID + versionCode | **PASS** — `com.littlereaders.app` · `versionCode=37` · `versionName=1.0.0` (`aapt` + S24 dumpsys) |
| 3 | Production API configuration | **PASS** — build env / default `EXPO_PUBLIC_API_URL=https://api.siwiapp.shop/api`; prep report: prod API in bundle |
| 4 | Production signing certificate | **PASS** — cert SHA-256 `6d283c94…32e2707a` (established production keystore) |
| 5 | Student login = Student ID auth flow | **PASS** — Student tab → Student ID + password → `POST /student/auth/login`; session via `GET /student/auth/me` |
| 6 | No Parent PIN / Parent login for Student accounts | **PASS** — S24 Profile/Subscription: no PIN; Student subscription path states no Parent PIN |
| 7 | Grades 2–4 restrictions unchanged | **PASS** — no APK rebuild; entitlement gating unchanged; S24 Home showed Grade 1 via existing seat only |
| 8 | No unrelated production changes in this readiness pass | **PASS** — no source/backend/deploy/Play/commit in this task |

### Hash note (ticket vs VC37)

The SHA listed in the release ticket:

`D229D2ECD931EA5CD037C8462B5E838CB873FDCAE2D7E6A79D93882E46DEE217`

belongs to **VC35**, not VC37 (see VC35 prep/install docs).  

**VC37** approved / verified SHA is:

`2A1A4999D4EEF321D9877D4AD6B4E0E463834BA05A8D0E33433FD7246B48B53E`

| Artifact | SHA-256 |
|----------|---------|
| Ticket text (VC35) | `D229D2EC…E217` — **do not use for VC37 release** |
| VC37 export APK | `2A1A4999…B53E` |
| APK currently installed on S24 | `2A1A4999…B53E` (identical) |

No critical Student **login** defect was found. Distribution must use the **VC37** hash above.

---

## APK verification results

| Item | Evidence |
|------|----------|
| Path | `exports/android-production-apk-level1-vc37-2026-11-21/LearnWise-1.0.0-vc37-level1-production-https.apk` |
| Size | 111,640,072 bytes |
| `aapt` package | `name='com.littlereaders.app' versionCode='37' versionName='1.0.0'` |
| minSdk / targetSdk | 24 / 36 |
| `apksigner verify --print-certs` | Signer #1 SHA-256 `6d283c941deb3a2823ea1c11d9dd5c2e7b8ba9e044dbaf0de00e878c32e2707a` |
| Cleartext traffic | false (prep report) |

---

## Production configuration verification

| Item | Value |
|------|--------|
| Production API | `https://api.siwiapp.shop/api` |
| Student login | `POST /api/student/auth/login` (`studentLoginId` + password + installationId + platform) |
| Student session | `GET /api/student/auth/me` (CHILD principal) |
| Forced password change | Supported for accounts with `mustChangePassword` (unchanged; not exercised as a reset in this pass) |
| Parent/Admin login | Unchanged (out of scope) |

---

## Student login verification evidence (existing baseline — not re-run)

From `docs/LEARNWISE_VC37_SAMSUNG_S24_FINAL_STUDENT_VERIFICATION.md` (S24, SIWIAINA, VC37):

| Check | Result |
|-------|--------|
| Student ID + password login | **PASS** |
| `GET /api/student/auth/me` | **PASS** (HTTP 200, `principal: CHILD`) |
| Home | **PASS** (`Hi, AINA!`) |
| Profile | **PASS** (AINA / SIWIAINA / STUDENT) |
| Subscription | **PASS** (“Learning access is active”; no Parent PIN) |
| Force-stop session restore | **PASS** |
| Screenshots | `exports/vc37-s24-final/` |

Installed device binary SHA matches the VC37 export file (**confirmed this readiness pass**).

---

## Known limitations (deferred — next phase)

These do **not** block Student login release:

| Item | Notes |
|------|--------|
| Learn tab / All topics session clear | Student JWT hits Parent-only `POST /devices/register` → 401 can clear session (see Grade 1 journey audit) |
| Match It topic entry instability | Observed session clear when opening some game paths |
| Full Grade 1 topic completion / Speak hub UI | Deferred; Home → Continue Learning Listen/Letter works |
| Home Stars/Points/Words counters vs topic progress | Cosmetic / summary mismatch observed; topic progress persists |
| Student Play Billing | Phase 1: unpaid Students directed to website checkout |
| Google Play upload | **Not** in this phase |

Reference: `docs/LEARNWISE_VC37_GRADE1_COMPLETE_LEARNING_JOURNEY_AUDIT.md`

---

## Restrictions compliance (this readiness pass)

| Restriction | Status |
|-------------|--------|
| Do not change student passwords | Complied |
| Do not reset student accounts | Complied |
| Do not change subscriptions / seats | Complied |
| Do not modify Parent or Admin login | Complied |
| Do not modify learning navigation / curriculum | Complied |
| Do not create another APK | Complied |
| Do not deploy backend | Complied |
| Do not upload to Google Play | Complied |
| Do not commit or push code | Complied |

---

## Distribution guidance

1. Hand out **only** the VC37 APK with SHA-256 `2A1A4999D4EEF321D9877D4AD6B4E0E463834BA05A8D0E33433FD7246B48B53E`.  
2. Do **not** distribute the VC35 SHA (`D229…`) as VC37.  
3. Students sign in with **Student** tab → Student ID + password.  
4. Parent PIN is not required for Student login / Student subscription view.  
5. Defer Learn-tab and curriculum-navigation fixes to a later build.

---

## Verdict

**READY** for Student Login release using the existing tested VC37 production APK.  
Student ID + Password login is the priority path and is verified. Remaining learning-navigation issues are explicitly deferred.
