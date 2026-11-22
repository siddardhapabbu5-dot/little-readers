# Learn Wise — Student Password Change & Database Persistence Audit

**Date:** 2026-11-21 (IST)  
**Mode:** Investigate only — no production password reset, unlock, hash change, auth-code change, deploy, APK, commit, or push.  
**Environments inspected:** Local source + production API source on VPS (read-only) + local automated test DB + production credential **metadata** (no hashes/plaintext).

---

## 1. Executive summary

| Question | Verdict |
|----------|---------|
| Does Admin create persist a secure hash of the **generated** temporary password? | **Yes** |
| Does `POST /api/student/auth/change-password` persist a new hash and clear `mustChangePassword` when it returns 200? | **Yes** (code + automated test + prior SIWIAINA verification) |
| Is there evidence of “success UI while DB still has only the old temp hash”? | **Not reproduced** in current code/tests; success UI only after awaited API 200 |
| Why do operators report “new password fails / temp still works”? | Primarily **workflow confusion** (typed password at create/login never stored) and/or **historical post-change AuthGate bounce** misread as wrong password; **Admin re-issue** can also restore temp-login mode |

**Classification of the stated “database never saves the new password” defect against current production code:**  
**NOT CONFIRMED as a persistence bug.** Persistence is implemented and verified. Reported symptoms align better with **CONFIRMED** product/UX and **historical** client AuthGate issues (see §8).

String **“New password saved successfully.”** does **not** appear in current mobile source. Current success copy is **“Password updated”** (`student-change-password.tsx`). Exact wording in the problem statement is **NOT VERIFIED** against shipped builds.

---

## 2. Complete password lifecycle

```text
Admin OTP Grade 1 create
  → issueStudentCredential() generates tempPassword()
  → bcrypt hashPassword(temp) → ChildStudentCredential.passwordHash
  → mustChangePassword = true, passwordChangedAt = null
  → returns temporaryPassword once in create response (handover UI)

Student login (Student ID + temp)
  → loginStudent() loads ChildStudentCredential by studentLoginId
  → verifyLoginPassword(submitted, passwordHash)
  → JWT CHILD principal; mustChangePassword true → app → /student-change-password

Change password
  → POST /student/auth/change-password (Student JWT)
  → verify current against same passwordHash
  → hashPassword(new) → update same credential row
  → mustChangePassword = false, passwordChangedAt = now
  → revoke student sessions; client clearSession(); re-login required

Subsequent login
  → same studentLoginId / same passwordHash column / same verifyLoginPassword
  → temp must FAIL; new must PASS (proven in automated test)
```

---

## 3. Admin account creation analysis

| Item | Finding |
|------|---------|
| Endpoint | `POST /api/student/auth/admin/shared-email-otp/children` (OTP-gated) |
| Credential issue | `issueStudentCredential` in `server/src/student-auth/student-auth.service.ts` (~61–128) |
| Temp generation | `tempPassword()` → `Tmp` + random + `9a` (meets letter+number rules) |
| Hash | `hashPassword` → `bcryptjs` with `env.BCRYPT_ROUNDS` (`server/src/lib/password.ts`) |
| Model / field | `ChildStudentCredential.passwordHash` (`server/prisma/schema.prisma` model ~310+) |
| Student ID | Unique `studentLoginId` on same credential row; 1:1 with `childId` |
| Ownership | Child under system sponsor Parent (`ADMIN_SHARED_EMAIL_OTP`); not User.passwordHash |

**Confirmed:** Generated temporary password is hashed and stored on the **student credential** row, not the Admin/Parent `User` row.

**Confirmed product behavior (common confusion):** Grade 1 Admin create has **no** “choose student password” field. A password typed only on the **login** screen is **never** written. Prior ops finding: candidates like a hand-chosen string did not match the stored hash while `passwordChangedAt` was still null.

---

## 4. Initial login analysis

| Item | Finding |
|------|---------|
| Endpoint | `POST /api/student/auth/login` |
| Lookup | `childStudentCredential.findUnique({ where: { studentLoginId } })` |
| Verify | `verifyLoginPassword` (exact, then trim-compat) vs `credential.passwordHash` |
| Flag | Response includes `mustChangePassword` |
| Tokens | Student access JWT (`signStudentAccessToken`); session row created |

Same table/column as create. Initial login does **not** use `User.passwordHash`.

---

## 5. Change Password API / Android analysis

### Mobile (`apps/mobile/app/student-change-password.tsx`)

| Check | Result |
|-------|--------|
| Fields | current / new / confirm |
| Client match check | Yes — mismatch shows error, no API call |
| Endpoint | `POST /student/auth/change-password` |
| Body fields | `currentPassword`, `newPassword`, `confirmPassword` |
| Auth | Bearer from secure store (Student JWT after temp login) |
| Success UI | Only after `await apiRequest(...)` resolves; then `clearSession()`; `done=true` |
| Success copy | “Password updated” / signed out on every device — **not** “New password saved successfully.” |

**False local success without API:** **NOT A CAUSE** in current source (success gated on awaited request).

### Backend route (`student-auth.routes.ts` ~167–183)

- `requireStudentAuth` → `childId` from JWT/`req.student`
- Zod: `passwordSchema` on `newPassword` + confirm match
- Calls `changeStudentPassword({ childId, currentPassword, newPassword })`
- Responds `200 { data: { ok: true, mustReLogin: true } }` **after** `await`

### Backend service (`changeStudentPassword` ~270–304; **matches production VPS**)

1. Load credential by `childId` (JWT child)  
2. Verify current with `verifyLoginPassword`  
3. `hashPassword(newPassword)`  
4. Transaction: update **same** credential `id` → new `passwordHash`, `mustChangePassword: false`, `passwordChangedAt`, `sessionVersion++`  
5. Revoke `ChildStudentSession` ACTIVE rows (`PASSWORD_CHANGED`)  
6. No success without awaited transaction  

**Missing await / uncommitted txn / wrong table / wrong column / different hasher for change vs login:** **NOT A CAUSE** (same `hashPassword` / `verifyLoginPassword`; production excerpt identical).

---

## 6. Database persistence analysis

### Automated test (non-production)

`server/tests/admin-otp-student-provisioning.test.ts` scenario “11–12. Temporary password change then login with new password”:

| Step | HTTP / check | Result |
|------|----------------|--------|
| Create + temp login | 200, `mustChangePassword: true` | PASS |
| Change password | 200, `mustReLogin: true` | PASS |
| DB: `mustChangePassword` | false | PASS |
| DB: new password verifies | true | PASS |
| DB: old temp verifies | false | PASS |
| Re-login with new password | 200 | PASS |

**Executed this audit:** Vitest focused run → **1 passed** (password-change case).

### Production metadata (read-only; no hashes)

Sample of Admin OTP credentials (sanitized):

| Pattern | Observation |
|---------|-------------|
| `mustChangePassword: true` + `passwordChangedAt: null` | Never completed change (or never started) — still on create/re-issue temp |
| `mustChangePassword: false` + `passwordChangedAt` set | Change or admin set completed |
| `mustChangePassword: true` + `passwordChangedAt` set | Consistent with **Admin temp re-issue** (`resetStudentPassword` sets both) — e.g. accounts re-issued earlier |

Prior controlled verification of a real student change + re-login was documented as **PASS** in `docs/LEARNWISE_REAL_STUDENT_SIWIAINA_VERIFICATION.md` (no secrets recorded there).

---

## 7. Subsequent login analysis

| Check | Result |
|-------|--------|
| Same record | Yes — `studentLoginId` → same `ChildStudentCredential` |
| Same field | `passwordHash` |
| Same algorithm | `verifyLoginPassword` / bcrypt |
| Cache of old hash server-side | None found |
| Wrong account table | **NOT A CAUSE** — login never reads Parent/Admin `User.passwordHash` for Student ID |

After change, prior JWT fails `/student/auth/me` (session revoked / version bump) — expected; client clears session and requires fresh login.

---

## 8. Root cause with evidence

### A. CONFIRMED ROOT CAUSE — Product/UX: password never “chosen” at create / login form

**Evidence**

- Create path only hashes `tempPassword()` unless an explicit `password` is passed into `issueStudentCredential` (Admin OTP create does not pass a user-chosen password).
- Login form only **verifies**; it does not update hashes.
- Ops investigation (2026-11-21): hand-chosen candidates failed bcrypt compare while `passwordChangedAt` was null; successful changes existed for other students.

**Symptom match:** “I created a new password” on create/login → still only temp works → **expected**.

### B. CONFIRMED ROOT CAUSE (historical client) — AuthGate used `/auth/me` after Student re-login

**Evidence**

- Documented in `docs/LEARNWISE_ADMIN_OTP_STUDENT_ID_AND_LOGIN_FIX_REPORT.md`.
- Student JWT → `GET /auth/me` → 401 → `clearSession` → bounce to login.
- Password persistence was explicitly **not** the failure mode; API login with new password succeeded.
- Current `AuthGate.tsx` uses `/student/auth/me` for `STUDENT` (lines ~41–56).

**Symptom match:** After change, “login doesn’t stick / bounced” — often described as wrong password even when API accepted the new password.  
**Current source:** fixed. On-device confirmation for every build: **NOT VERIFIED** in this audit (no APK test run here).

### C. POSSIBLE CAUSE — Admin temporary-password re-issue after a successful change

**Evidence**

- `resetStudentPassword` sets a new hash, `passwordChangedAt`, and typically `mustChangePassword: true`.
- Production sample includes credentials with **both** `passwordChangedAt` set and `mustChangePassword: true` (re-issue signature).
- After re-issue, the **previous** “new” password fails; the **new temp** works — matches “temp still works” if operators re-issued without realizing.

### D. POSSIBLE CAUSE — Remembered password ≠ submitted value (autofill / visibility / typo)

**Evidence**

- New/confirm fields use `textContentType="newPassword"`; OS password managers can alter field contents.
- No telemetry in this audit proving a specific autofill incident.

### E. NOT A CAUSE (current backend)

| Hypothesis | Why rejected |
|------------|--------------|
| Wrong ORM model / table / column | Same `ChildStudentCredential.passwordHash` for create, change, login |
| Missing `await` / no commit | `await prisma.$transaction([...])` before 200 |
| Different hash libs change vs login | Shared `hashPassword` / `verifyLoginPassword` |
| Success without persistence | Client awaits API; route awaits service; test proves hash swap |
| Duplicate credential rows for one Student ID | Unique `studentLoginId`; create rejects existing credential on child |

### F. NOT VERIFIED

- Exact UI string “New password saved successfully.”
- Full Android UI E2E on S24 for this audit (restricted: no APK install/test required beyond code/API).
- Destructive production password probes (restricted).

---

## 9. Affected accounts / account types

| Type | Impact |
|------|--------|
| Admin OTP Grade 1 (`ADMIN_SHARED_EMAIL_OTP`) | Subject to create-temp + forced change lifecycle |
| Students with `mustChangePassword: true` and null `passwordChangedAt` | Still on temp; change not completed |
| Students after Admin re-issue | Forced change again; prior custom password invalidated |
| Parent / Admin email+password | Separate `User.passwordHash` — **not** used by Student ID login |

---

## 10. Minimum recommended correction (for approval later — **not applied**)

1. **UX copy on Admin handover + Student login:** Clarify that only the **generated temporary password** works until Change Password succeeds; typing on login does not create a password.  
2. **Optional product:** Admin “set / re-issue password” UI with clear “temporary — student must change” labeling; show last `passwordChangedAt` / `mustChangePassword` in Admin student lookup.  
3. **Regression:** Keep automated test 11–12; add mobile source assertion that success UI is after API; optional E2E on staging.  
4. **Do not** “fix” backend persistence without a failing persistence repro — current backend already persists.

---

## 11. Regression tests required

| Test | Status this audit |
|------|-------------------|
| Temp login → change → DB new hash, temp fails | **PASS** (Vitest) |
| New password login + `/student/auth/me` | **PASS** (Vitest) |
| Wrong current password → reject, no success | Covered by service 401 (unit path) |
| Confirm mismatch client-side | Present in UI code |
| Parent/Admin login unchanged | Covered in same test file scenarios 13–14 historically |

Staging Android E2E: **NOT VERIFIED** here.

---

## 12. Production risk assessment

| Risk | Level | Notes |
|------|-------|-------|
| Live students unable to change password due to DB bug | **Low** (against current code/tests) | Persistence path sound |
| Operator confusion / re-issue wiping custom passwords | **Medium** | Training + UI labels |
| Old APK without AuthGate student `/me` fix | **Medium** if still installed | Causes bounce after successful change |
| Unlock/reset without audit trail | Out of scope | This audit made **no** password writes |

---

## 13. Finding classification board

| Finding | Class |
|---------|--------|
| Backend fails to persist new password after 200 | **NOT A CAUSE** (current code/tests) |
| Wrong Student record / wrong table updated | **NOT A CAUSE** |
| Success shown before API/DB complete | **NOT A CAUSE** (current mobile source) |
| Create/login typing treated as “password set” | **CONFIRMED ROOT CAUSE** (symptom driver) |
| Post-change AuthGate `/auth/me` 401 bounce | **CONFIRMED ROOT CAUSE** (historical; fixed in source) |
| Admin temp re-issue undoes custom password | **POSSIBLE CAUSE** |
| Autofill / mistyped remembered password | **POSSIBLE CAUSE** |
| Exact “New password saved successfully” string | **NOT VERIFIED** |

---

## 14. Restrictions compliance

| Restriction | Observed |
|-------------|----------|
| No production password reset / re-issue / unlock / hash modify | **Yes** |
| No auth-code change / deploy / APK / commit / push | **Yes** |
| No plaintext passwords / hashes / tokens in report | **Yes** |

---

**Stop:** Audit complete. Awaiting approval before any fix or production credential action.
