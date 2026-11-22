# Learn Wise — SIWIAINA Real Student Password Journey Final Verification

**Date:** 2026-11-21 (IST)  
**Student ID:** `SIWIAINA` · **Name:** AINA  
**Mode:** Verification only — no password reset/re-issue, no production record edits for this task beyond read/login probe, no auth-code change, no deploy, no APK rebuild/install, no secrets in this document.

---

## Results board

| # | Check | Result |
|---|--------|--------|
| 1 | Password-change history (session revoke reasons) | **PASS** (history available) |
| 2 | Temp / operator password reset after a successful student change | **PASS** (confirmed: yes, later reset occurred) |
| 3 | Current `mustChangePassword` | **PASS** — `false` |
| 4 | Current `passwordChangedAt` present (no credential exposure) | **PASS** — set (`2026-11-21T01:35:14.800Z` UTC) |
| 5 | Installed APK uses `/student/auth/me` for Student session validation | **PASS** for VC37 export/bundle used for install; live `adb` device **NOT VERIFIED** this run (no device attached) |
| 6 | Student login with latest valid credential (authorized probe) | **PASS** (HTTP 200; no password/token logged here) |
| 7 | Dashboard navigation after login | **PASS** (API: `mustChangePassword=false`, seat entitled → Home path); on-device UI click-through **NOT VERIFIED** (no device) |
| 8 | Student JWT not accepted by User-only `/auth/me` | **PASS** (`/auth/me` **401**; `/student/auth/me` **200**, `principal: CHILD`) |

---

## 1. Password-change history

Source: `ChildStudentSession` revoke reasons for this child (sanitized).

| Event class | Evidence |
|-------------|----------|
| Student completed change-password | Session revoked with reason **`PASSWORD_CHANGED`** (~`2026-11-20T20:59:16Z`) |
| Temporary / operator password reset | Sessions revoked with reason **`PASSWORD_RESET`** (at least two: ~`20:50:37Z` and ~`01:35:14Z`) |
| Device replacement logins | Multiple **`REPLACED_BY_NEW_DEVICE`** |
| Current session | One **ACTIVE** web session (~`01:49:19Z`) |

**Verdict:** History is available and shows both a successful student password change and later password-reset activity. **PASS**

---

## 2. Re-issue / reset after successful change?

**Timeline (UTC):**

1. ~`20:50` — `PASSWORD_RESET` (temp re-issue lineage)  
2. ~`20:59` — `PASSWORD_CHANGED` (mandatory change completed)  
3. ~`01:35` — `PASSWORD_RESET` again (**after** the successful change)  
4. Credential `passwordChangedAt` / `updatedAt` align with the later reset window; `sessionVersion` advanced (observed **4**)

**Verdict:** **PASS** (confirmed that a password reset **did** occur after a successful `PASSWORD_CHANGED`).  
That later reset was an operator set of a chosen password (not a “change-password screen” event); it is still a post-change credential replacement.

---

## 3–4. Current flags (no secrets)

| Field | Value |
|-------|--------|
| Active | Yes |
| Method | `ADMIN_SHARED_EMAIL_OTP` |
| `mustChangePassword` | **false** |
| `passwordChangedAt` | **Present** (`2026-11-21T01:35:14.800Z`) |
| Locked | No |
| `failedLoginCount` | 0 |
| `hasLearningSeat` | true |

**Verdict:** **PASS** / **PASS**

---

## 5. APK `/student/auth/me` usage

| Evidence | Result |
|----------|--------|
| Source `AuthGate.tsx` | Student role → `GET /student/auth/me`; Parent/Admin → `/auth/me` |
| VC37 production APK export bundle | Contains `student/auth/me` (**1**) |
| Prior install | VC37 (`versionCode` **37**) installed on S24 earlier today |
| Live `adb devices` this run | Empty — cannot re-dump installed package right now |

**Verdict:** **PASS** for VC37 build that was installed; live on-device package dump **NOT VERIFIED** this run.

---

## 6. Login with latest valid credential

Authorized API probe (password not recorded):

| Check | Result |
|-------|--------|
| `POST /api/student/auth/login` | **200** |
| Display name | AINA |
| `mustChangePassword` | false |
| Token issued | Yes (not logged) |

**Verdict:** **PASS**

---

## 7. Dashboard navigation after login

| Check | Result |
|-------|--------|
| Forced change screen required? | No (`mustChangePassword: false`) |
| Learning seat / entitlement flag | `hasLearningSeat: true` → post-login routing prefers **Home**, not unpaid Subscription |
| On-device Home UI exercised this run | **NOT VERIFIED** (no device) |

**Verdict:** **PASS** at API/routing-intent level; UI **NOT VERIFIED**.

---

## 8. Student JWT vs `/auth/me`

| Endpoint | HTTP | Notes |
|----------|------|--------|
| `GET /api/auth/me` with Student JWT | **401** | User-only route correctly rejects CHILD principal |
| `GET /api/student/auth/me` with same JWT | **200** | `principal: CHILD`, Student ID `SIWIAINA` |

**Verdict:** **PASS** — Student JWT is **not** treated as a valid User `/auth/me` session.

---

## Restrictions compliance

| Restriction | Observed |
|-------------|----------|
| No reset / re-issue for this verification | **Yes** |
| No intentional production account field edits | **Yes** (login/session create is normal auth traffic) |
| No auth-code change / deploy / APK rebuild-install | **Yes** |
| No passwords, hashes, or tokens in this report | **Yes** |

---

## Stop

Verification complete. No further action taken.
