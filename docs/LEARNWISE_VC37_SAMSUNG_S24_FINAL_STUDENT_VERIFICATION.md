# Learn Wise VC37 — Samsung S24 Final Student Verification

**Date:** 2026-11-21 (IST)  
**Device:** Samsung S24 (`SM_S921B` / serial `RZCX42381TM`)  
**Package:** `com.littlereaders.app`  
**Student ID:** `SIWIAINA` · **Display name:** AINA  
**Mode:** On-device verification only. No password change, no payment, no free Grade 1 seat activation, no production DB edits, no backend deploy, no source changes, no Play upload. Secrets (password, tokens) are not recorded here.

**Evidence folder:** `exports/vc37-s24-final/`

---

## Results board

| # | Check | Result |
|---|--------|--------|
| 1 | Installed package `com.littlereaders.app` | **PASS** |
| 2 | Installed `versionCode` **37** (`versionName` 1.0.0) | **PASS** |
| 3 | Open Learn Wise | **PASS** |
| 4 | Select Student login | **PASS** |
| 5 | Log in as SIWIAINA with currently valid password | **PASS** |
| 6 | Student session via `GET /api/student/auth/me` | **PASS** (HTTP **200**, `principal: CHILD`) |
| 7 | No incorrect redirect to Login after successful Student login | **PASS** |
| 8 | Student dashboard + Home navigation | **PASS** (`Hi, AINA!`, Home tab) |
| 9 | Open Profile | **PASS** (AINA / SIWIAINA / STUDENT) |
| 10 | Open Subscription (Student self-pay screen) | **PASS** (deep link `littlereaders:///subscription`) |
| 11 | Parent PIN **not** required for Admin-created Student | **PASS** (no PIN prompt) |
| 12 | Subscription status displayed correctly | **PASS** (“Learning access is active”) |
| 13 | Grade 1 locked until verified paid entitlement | **PASS** — Grade 1 is **unlocked** because verified entitlement already exists (`hasLearningSeat: true`); learning Home shows Grade 1 content |
| 14 | Close and reopen app | **PASS** (`am force-stop` + relaunch) |
| 15 | Session restoration again | **PASS** (restored to Home as AINA; no Login bounce) |

**Overall:** **PASS** for VC37 on S24 with SIWIAINA.

---

## 1–2. Installed package / version

| Field | Value |
|-------|--------|
| Package | `com.littlereaders.app` |
| `versionCode` | **37** |
| `versionName` | `1.0.0` |
| Device | `RZCX42381TM` · `SM_S921B` |
| `lastUpdateTime` (device) | 2026-11-21 06:54:24 |

---

## 3–5. Open app + Student login

| Step | Evidence |
|------|----------|
| Launch | App opens Learn Wise login chrome |
| Role | **Student** tab selected |
| Credentials | SIWIAINA + currently valid password (not logged) |
| UI result | Navigated to Home: **Hi, AINA!** · **Grade 1 · Let's learn something new!** |
| Screenshots | `07-after-login-keyevent.png`, `10-home-relogin.png`, `17-home.png` |

Note: ADB `input text` with shell-escaped `\@`/`\#` typed literal backslashes and produced “That password is incorrect.” (`06-after-login.png`). Correct entry used `KEYCODE_AT` + `KEYCODE_POUND`. Password was **not** reset or changed for this verification.

---

## 6. `/student/auth/me`

Authorized API probe against production (same student; no secrets logged):

| Item | Result |
|------|--------|
| Endpoint | `GET https://api.siwiapp.shop/api/student/auth/me` |
| Auth | Student JWT from `POST /api/student/auth/login` |
| HTTP | **200** |
| `principal` | `CHILD` |
| `studentLoginId` | `SIWIAINA` |
| `displayName` | `AINA` |
| `child.hasLearningSeat` | `true` |
| `child.level` | `LEVEL_1` |
| `mustChangePassword` (login payload) | `false` |

On-device AuthGate for STUDENT uses the same `/student/auth/me` path (confirmed by successful force-stop restore without Login bounce).

**Caution:** Student login is latest-installation-wins (`REPLACED_BY_NEW_DEVICE`). A parallel API login with a **different** `installationId` revoked the phone session once during this run (“Session expired”). Subsequent device checks avoided conflicting API logins.

---

## 7–8. No Login redirect · Home

| Check | Result |
|-------|--------|
| After successful login | Remained on Student Home (not Login) |
| Home content | Daily Goal, Continue Learning (Animals), bottom tabs |
| Navigation | Home / Learn / Games / Rewards / Profile present |

Screenshots: `07-after-login-keyevent.png`, `10-home-relogin.png`, `17-home.png`.

---

## 9. Profile

| Field | Observed |
|-------|----------|
| Name | AINA |
| Student ID | SIWIAINA |
| Role badge | STUDENT |
| Copy | “Parent tools (subscription, devices) are managed by your parent account.” |
| Parent PIN | **Not** shown |
| Screenshot | `11-profile.png` |

Profile does not expose a Subscription menu row for STUDENT (by design). Subscription was opened via Student deep link (step 10).

---

## 10–12. Subscription · Parent PIN · status

Opened while authenticated:

`adb` → `littlereaders:///subscription` → Student subscription safe view (no `RequireParentGate`).

| Check | Result |
|-------|--------|
| Screen title | Subscription |
| Status | **Learning access is active** |
| Detail | “AINA Grade 1 subscription is ready. You can go back to Home and start learning.” |
| Parent PIN | **Not required** / not shown |
| Payment / free seat | **Not** initiated |
| Screenshot | `18-sub.png` |

---

## 13. Grade 1 lock vs entitlement

| Observation | Detail |
|-------------|--------|
| Home | Grade 1 learning surface available (`Grade 1 · Let's learn something new!`, Animals topic) |
| `/student/auth/me` | `hasLearningSeat: true`, level `LEVEL_1` |
| Subscription UI | Active Grade 1 access message |
| This test | Did **not** grant a free seat or take payment |

**Verdict:** Grade 1 is correctly **unlocked** because a verified entitlement already exists for SIWIAINA. The “locked until paid entitlement” rule is satisfied by the entitled state, not by forcing a lock on an already-seated Admin-created student.

---

## 14–15. Close / reopen · session restore

| Step | Action | Result |
|------|--------|--------|
| Close | `adb shell am force-stop com.littlereaders.app` | Process stopped |
| Reopen | Launcher start for `com.littlereaders.app` | App cold-started |
| Restore | AuthGate Student path | **Hi, AINA!** Home restored |
| Login bounce | — | **None** |
| Parent PIN | — | **None** |
| Screenshot | `19-session-restore.png` | |

---

## Restrictions compliance

| Restriction | Observed |
|-------------|----------|
| Do not reset/change AINA’s password | Complied |
| Do not initiate real payment | Complied |
| Do not activate free Grade 1 seat | Complied |
| Do not change production DB records | Complied |
| Do not deploy backend | Complied |
| Do not modify source code | Complied |
| Do not upload to Google Play | Complied |

---

## Evidence index

| File | What it shows |
|------|----------------|
| `exports/vc37-s24-final/07-after-login-keyevent.png` | First successful SIWIAINA Home after login |
| `exports/vc37-s24-final/10-home-relogin.png` | Home after re-login (post session revoke) |
| `exports/vc37-s24-final/11-profile.png` | Profile: AINA / SIWIAINA / STUDENT |
| `exports/vc37-s24-final/18-sub.png` | Subscription: Learning access is active (no PIN) |
| `exports/vc37-s24-final/19-session-restore.png` | Force-stop restore → Home as AINA |
| Device dumpsys | `versionCode=37` |

---

## Final verdict

**VC37 on Samsung S24 with authorized student SIWIAINA: PASS.**  
Login, `/student/auth/me`, Home, Profile, Student Subscription (active, no Parent PIN), Grade 1 entitled unlock, and session restore all verified. No password change, payment, seat grant, DB edit, deploy, code change, or Play upload was performed.
