# Learn Wise — All-account login failure investigation

**Date:** 2026-11-21 (IST)  
**Scope:** Investigation only — no password resets, unlocks, DB writes, auth config changes, deploys, APK rebuild, commit, or push.  
**Surfaces checked:** Production API `https://api.siwiapp.shop/api`, phone web `https://siwiapp.shop/app`, VC36 production APK bundle, mobile login source.

---

## 1. Executive summary

**There is no systemic production authentication outage.** Student, Parent, and Admin login pipelines are reachable, connected to the expected database, and returning both **200** and **401** as designed.

What looks like “all accounts broken” is mostly:

1. **Credential mismatch** (wrong password / temporary password not used) for specific accounts.  
2. **Identical UI copy** for Parent/Admin unknown-email and wrong-password (`Email or password is incorrect.`).  
3. **Student-specific** `That password is incorrect.` when bcrypt verify fails (`STUDENT_PASSWORD_INVALID`).  
4. Recent **Admin lockout** and **forgot-password email** issues (SMTP/Resend + reset URL) that were separate from the password-compare path — Admin login itself succeeded after a completed reset.

**Root cause (overall):** Not a shared backend/auth-config failure. Failures are **role-specific credential / session-state issues**, amplified by generic client error mapping.

---

## 2. Exact login sequence by role

| Role | UI tab | Client handler | API endpoint | Request identity fields | Success gate |
|------|--------|----------------|--------------|-------------------------|--------------|
| Student | Student | `onStudentLogin` in `apps/mobile/app/login.tsx` | `POST /api/student/auth/login` | `studentLoginId`, `password`, `installationId`, `platform` | Issues student JWT; may force `/student-change-password` if `mustChangePassword` |
| Parent | Parent | `onParentLogin` | `POST /api/auth/login` | `email`, `password` (+ optional `deviceId` on native) | Requires `user.role === "PARENT"` |
| Admin | Admin | `onAdminLogin` | `POST /api/auth/login` (same route as Parent) | `email`, `password` | Requires `ADMIN` or `SUPER_ADMIN` |

**Source references**

- Student/Parent/Admin handlers: `apps/mobile/app/login.tsx` (approx. lines 102–273).  
- Parent/Admin verify: `server/src/auth/auth.service.ts` → `loginUser` (bcrypt via `verifyLoginPassword`, lockout, sponsor-login block).  
- Student verify: `server/src/student-auth/student-auth.service.ts` → `loginStudent` (`STUDENT_ID_UNKNOWN` / `STUDENT_PASSWORD_INVALID` / lockout).  
- Friendly UI mapping: `apps/mobile/services/auth-errors.ts` (`STUDENT_PASSWORD_INVALID` → “That password is incorrect.”; generic 401 → “Email or password is incorrect.”).

**Note:** Next.js/admin web also uses `POST /api/admin/auth/login` (seen once with **200** in logs). The phone app Admin tab does **not** use that route; it uses `/auth/login`.

---

## 3. Production authentication log evidence (sanitized)

**Backend environment:** PM2 `siwi-api`, cwd `/var/www/siwi/server`, `NODE_ENV=production`, public host `api.siwiapp.shop`.  
**Health:** `GET /api/health` → `ok` during investigation.  
**Database (read-only):** `current_database() = little_readers`, user `little_readers`; ~21 users, ~14 student credentials — expected production app DB (not an empty/wrong DB).

### 3.1 Status histogram (log window `20/Nov/2026` afternoon–evening UTC)

| Endpoint | 200 | 400 | 401 | 429 |
|----------|----:|----:|----:|----:|
| `/api/student/auth/login` | 27 | 10 | 16 | 0 |
| `/api/auth/login` (Parent + Admin) | 19 | 3 | 17 | 2 |
| `/api/admin/auth/login` (web admin) | 1 | 0 | 0 | 0 |

**Interpretation:** Auth is actively succeeding for many Student and Parent/Admin attempts. 401s are mixed with successes — classic wrong-credential / wrong-role pattern, not a dead verifier.

### 3.2 Representative recent events (no secrets)

| Timestamp (UTC) | Role (inferred) | Endpoint | HTTP | Sanitized meaning |
|-----------------|-----------------|----------|-----:|-------------------|
| 20:16:36 | Admin | `/api/admin/auth/reset-password` | 200 | Admin completed password reset |
| 20:17:34 | Admin (via `/auth/login`) | `/api/auth/login` | 200 | Admin login succeeded after reset |
| 20:22:02 | Student | `/api/student/auth/login` | 200 | Student login succeeded |
| 20:23–20:27 | Student | `/api/student/auth/login` | 401 | Student password invalid (body size / probe: `STUDENT_PASSWORD_INVALID`) |
| 19:42–20:00 | Admin/Parent | `/api/auth/login` | 401 / 429 | Wrong password then **ACCOUNT_LOCKED** for Admin mailbox after repeats |
| 19:58–19:59 | Admin | `/api/admin/auth/forgot-password` | 503 | Email delivery not configured (Resend missing; SMTP path fixed later) |
| Earlier same day | Student (okhttp) | `/api/student/auth/login` | many 200 | Android VC36 student logins working |

UA notes: `okhttp/4.12.0` = Android app; `siwiapp.shop` referer = phone web; successful Admin reset/login from browser after SMTP fix.

---

## 4. Backend authentication inspection

| Check | Result |
|-------|--------|
| Student credential verify | `bcrypt.compare` via `verifyLoginPassword`; failure → `STUDENT_PASSWORD_INVALID` |
| Parent/Admin credential verify | Same `verifyLoginPassword` on `User.passwordHash`; failure → generic `Invalid email or password` (401) |
| Hashing | bcrypt (`$2a$12$` observed on sample student hash prefix only — hash itself not logged) |
| Account active flags | Enforced for User and ChildStudentCredential |
| Lockout | Parent/Admin: `loginLockedUntil` / `ACCOUNT_LOCKED` (429). Student: `lockedUntil` |
| Role validation | Client-side after `/auth/login` (Parent vs Admin tabs); Student uses separate endpoint |
| DB connection | Connected to `little_readers` production DB |
| API error handling | AppErrors mapped; no evidence of wholesale 500 on login during this window |

**Sample account state (metadata only, no secrets)**

| Account | State |
|---------|--------|
| Student `SIWIAINA` | Active; `mustChangePassword: true`; `passwordChangedAt: null`; not locked (at report time) |
| Admin `littlereaders.otp@gmail.com` | `SUPER_ADMIN`, active; lockout cleared; login **200** after reset |

**SIWIAINA probe (investigation):** Submitted password that the operator believed was correct → API **401** `STUDENT_PASSWORD_INVALID`. Offline bcrypt compare of that candidate (and close variants) against stored hash → **no match**. Conclusion: stored temporary password ≠ typed password. Not a broken hash algorithm.

---

## 5. Android / client configuration

| Check | Result |
|-------|--------|
| VC36 APK `EXPO_PUBLIC_API_URL` | `https://api.siwiapp.shop/api` (prep report + local APK bundle string count **1**) |
| LAN / localhost in VC36 bundle | **0** |
| Phone web bundle | `api.siwiapp.shop` **3**; localhost **0**; `student/auth/login` present |
| Endpoints | Student → `/student/auth/login`; Parent/Admin → `/auth/login` |
| Role switching | Tab mode selects handler; Parent/Admin reject wrong role after successful auth |
| Generic error mapping | Parent/Admin 401 → “Email or password is incorrect.”; Student password fail → “That password is incorrect.” |
| ADB package dump on device | **Not available in this session** (`adb` not on PATH) — APK artifact + prior install report used instead |

No evidence of the app calling a staging/LAN API for VC36 or live `/app`.

---

## 6. Comparison table

| Role | Endpoint | HTTP status (observed for failures / successes) | Backend reason |
|------|----------|--------------------------------------------------|----------------|
| Student | `POST /api/student/auth/login` | Failures **401** (`STUDENT_PASSWORD_INVALID`); many successes **200** | Password does not match stored hash (often temporary password unused); ID-unknown is separate **401** `STUDENT_ID_UNKNOWN` |
| Parent | `POST /api/auth/login` | Failures **401** `Invalid email or password`; successes **200** | Wrong email/password or non-Parent role used on Parent tab; not a dead endpoint |
| Admin | `POST /api/auth/login` (app) | Failures **401** then **429** lockout; later **200** after reset | Wrong password → lockout; forgot-password temporarily **503** (email channel); auth compare path itself OK |

**Common vs role-specific**

| Hypothesis | Verdict |
|------------|---------|
| Shared broken password verifier / wrong DB | **Rejected** — mixed 200/401; correct DB name; bcrypt works |
| Wrong production API URL in client | **Rejected** for VC36 APK and live `/app` |
| All roles fail for one bug | **Rejected** — role-specific codes and many successes |
| Operator credential / temp-password confusion | **Confirmed** for investigated Student (`SIWIAINA`) and earlier Admin attempts |
| Admin reset email / URL issues | **Confirmed earlier** (Resend missing; reset link missing `/app`) — **orthogonal** to compare logic; SMTP + redirect already addressed in prior ops |

---

## 7. Root cause

**Exact root cause:** Login failures reported across Student/Parent/Admin are **not caused by a single production auth outage**. They are **per-attempt credential failures** (and, for Admin, temporary lockout + prior reset-email delivery/URL problems), while the authentication services continue to accept correct credentials.

Contributing UX factor: Parent/Admin share one generic incorrect-credentials message; Student shows “That password is incorrect,” which operators may read as “system always says wrong” even when the temporary password differs from what was typed.

---

## 8. Affected roles

| Role | Auth pipeline healthy? | Operator impact in this incident |
|------|------------------------|----------------------------------|
| Student | Yes | Specific IDs (e.g. `SIWIAINA`) fail until correct temporary password used or password re-issued (requires approval) |
| Parent | Yes | 401 when credentials wrong; many 200s same day |
| Admin | Yes (after reset) | Earlier wrong password + lockout + forgot-password 503; reset then login **200** |

---

## 9. Minimum recommended fix (awaiting approval — not implemented)

Ranked; **do nothing to auth logic unless approved**:

1. **Operational:** For failing students with `mustChangePassword: true`, re-issue temporary password via Admin handover flow (or approved one-off reset) and ensure the shown temp password is what is typed.  
2. **Operational:** For Admin, use completed reset password; avoid repeated wrong attempts (lockout).  
3. **Optional product (mobile-only):** After Admin create, force a “copy temporary password” acknowledgement; show Student login hint when `mustChangePassword` is expected.  
4. **Optional backend (already partially done):** Keep Admin reset on SMTP; keep `/admin-reset-password` → `/app/admin-reset-password` redirect.  
5. **Do not:** Change hashing, blanket unlock all accounts, or weaken anti-enumeration messaging without product approval.

**Expected improvement if (1) done for affected students:** Those accounts login on first try with issued temp password — estimate **near 100% for that account**, not a platform-wide latency/auth fix.

---

## 10. Items requiring physical-device verification

- Live ADB confirm of installed package `versionCode` on Samsung S24 (this session: `adb` unavailable).  
- Screen recording of Parent login with known-good Parent credentials on device.  
- Confirm whether operators paste passwords with hidden Unicode/spaces from messaging apps.

---

## 11. Confirmation of restrictions

| Restriction | Status |
|-------------|--------|
| No production DB changes | **Confirmed** (read-only queries / probes only) |
| No password resets in this investigation | **Confirmed** |
| No account unlocking in this investigation | **Confirmed** |
| No auth configuration changes | **Confirmed** |
| No backend deployment for this report | **Confirmed** |
| No APK rebuild | **Confirmed** |
| No login logic code changes | **Confirmed** |
| No commit or push | **Confirmed** |

---

## 12. Stop

Investigation complete. **Awaiting approval** before any password re-issue, unlock, or code change.
