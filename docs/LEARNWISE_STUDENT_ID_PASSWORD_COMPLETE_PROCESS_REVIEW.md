# Learn Wise — Student ID + Password Complete Process Review

**Date:** 2026-11-21  
**Mode:** Development review only — **no code changes** in this task  
**Scope:** Android app (`apps/mobile`) + backend (`server`) Student ID authentication for students without personal email/phone  
**Base API:** `https://api.siwiapp.shop/api` (production)

This document explains how the Student ID + Password process is implemented end-to-end, with source references. It does **not** include real passwords, OTPs, JWTs, or secrets.

---

## Executive summary

| Topic | Implementation |
|-------|----------------|
| Identity | `ChildStudentCredential.studentLoginId` (not User email) |
| Auth principal | JWT with `principal: "CHILD"` (not Parent/Admin `UserRole`) |
| First login | Temp password + `mustChangePassword: true` → forced change screen |
| Persistence | bcrypt hash on same credential row; change clears flag and revokes sessions |
| Post-login | Entitled → Home; unpaid → Student Subscription (no Parent PIN) |
| Separation | Student ID path ≠ Parent email ≠ Admin email |

**Exact root cause of “new password doesn’t open app / wrong tab” (recent field issue):**  
After password change, the app cleared the session and navigated to `/login`, which **defaults to Parent mode**. Students then tried Student ID on the Parent email form (or thought the password failed). **VC38** routes back to `mode=student` with Student ID prefilled. Password persistence itself was not the failure mode.

**Exact root cause of “Learn / course selection → Login”:**  
Some screens call Parent-only APIs (notably `POST /devices/register`, also `/children`) with a Student JWT → **401** → client unauthorized handler clears session → Login. AuthGate using `/auth/me` for Students was an earlier related bug (fixed to `/student/auth/me`).

---

## 1. Student account creation — Admin side

### 1.1 Who can create a student account?

| Actor | Path | Roles |
|-------|------|--------|
| Admin / Super Admin | Shared-mailbox OTP Grade 1 create (primary “no parent email” flow) | `ADMIN`, `SUPER_ADMIN` |
| Admin / Super Admin | Direct create under system sponsor parent | `ADMIN`, `SUPER_ADMIN` |
| Admin / Super Admin | Create child under an existing Parent, optional credential | `ADMIN`, `SUPER_ADMIN` |
| Parent | Issue credential for own child (if child exists without Student ID) | `PARENT` (credential issue/reset only) |
| Student self-register | Separate email-OTP self-register (student has email) | Public + email OTP — **out of Admin-no-email focus** |

**Primary Android screen (Grade 1, no parent picker):**  
`apps/mobile/app/admin-create-student-grade1.tsx`

**Related:**  
`apps/mobile/app/admin-create-student.tsx`, `apps/mobile/app/admin-edit-student-id.tsx`

### 1.2 What information is required?

Typical Admin Grade 1 shared-OTP create:

1. Admin authenticates (Admin email + password).  
2. OTP to **shared Admin mailbox** (not student email).  
3. Child fields: display name, birth year and/or birth date, level constrained to **LEVEL_1 / Grade 1**.  
4. Optional **preferred Student ID** (3–12 A–Z / 0–9); else auto-generated.  

Seat assignment is **skipped** (`skipSeatAssignment: true`) → unpaid until subscription.

**Backend:** `adminCreateChildWithSharedEmailOtp` in `server/src/student-auth/admin-shared-student-otp.service.ts`

### 1.3 How is the Student ID generated?

| Mode | Logic | File |
|------|--------|------|
| Preferred | Normalize to uppercase; validate `^[A-Z0-9]{3,12}$`; uniqueness check | `student-id.ts` → `resolveStudentLoginId` / `validatePreferredStudentLoginId` |
| Auto | `LW` + 8 chars from Crockford-ish alphabet; retry on collision | `generateUniqueStudentLoginId()` |
| Suggest | `POST /student/auth/admin/suggest-student-login-id` | routes + `generateUniqueStudentLoginId` |

### 1.4 How is the temporary password generated?

```ts
// student-auth.service.ts
function tempPassword(): string {
  return `Tmp${randomBytes(6).toString("base64url")}9a`;
}
```

- Meets password policy (letter + number, length ≥ 8).  
- Only returned once in API response as `temporaryPassword` (plaintext).  
- Stored only as **bcrypt** `passwordHash` (never plaintext in DB).  
- `mustChangePassword: true` for Admin-issued credentials.

### 1.5 Where are credentials stored?

| Table | Key fields |
|-------|------------|
| `ChildStudentCredential` | `childId` (unique), `studentLoginId` (unique), `passwordHash`, `mustChangePassword`, `passwordChangedAt`, `sessionVersion`, `failedLoginCount`, `lockedUntil`, `isActive`, `accountCreationMethod`, `createdByUserId` |
| `Child` | Profile, `parentId` (sponsor or real parent), `hasLearningSeat`, `levelId` / `gradeId` |
| `ChildStudentSession` | Device-bound refresh session (`sid` in JWT) |
| `StudentDevice` | Latest installation binding (latest-login-wins) |

Schema: `server/prisma/schema.prisma` → `ChildStudentCredential`, `ChildStudentSession`.

### 1.6 Can Admin edit the Student ID?

**Yes.**

- `PATCH /api/student/auth/admin/children/:childId/student-login-id`  
- Service: `renameStudentLoginId` — validates preferred ID, uniqueness, increments `sessionVersion`, revokes sessions (`STUDENT_ID_RENAMED`).  
- UI: rename controls in `admin-create-student-grade1.tsx` / `admin-edit-student-id.tsx`.

### 1.7 How are credentials displayed or shared?

On successful create, API returns `credentials.studentLoginId` + `credentials.temporaryPassword` (once).  
Admin UI shows a **Handover credentials** panel and can copy lines such as:

- `Student ID: …`  
- `Temporary password: …`  

Admin shares these out-of-band (verbally / print / message). App does not SMS/email the student for this Admin path (`registrationEmail: null`).

### 1.8 What happens if an account is created twice?

| Situation | Behavior |
|-----------|----------|
| Same child already has credential | `409 STUDENT_CREDENTIAL_EXISTS` — “This child already has a Student ID” |
| Preferred Student ID already used | `409 STUDENT_ID_TAKEN` + optional suggestions (e.g. `NAME02`) |
| Parallel OTP reuse | Verification token consumed before create |

---

## 2. First-time Student login

### Step-by-step

| # | Step | Implementation |
|---|------|----------------|
| 1 | Open Android app | Package `com.littlereaders.app` |
| 2 | Select **Student** | `apps/mobile/app/login.tsx` — `mode === "student"` |
| 3 | Enter Student ID + temporary password | Fields `studentLoginId`, `password` |
| 4 | Backend validates | `POST /api/student/auth/login` → `loginStudent()` |
| 5 | Student JWT | `signStudentAccessToken({ principal: "CHILD", childId, parentId, credentialId, studentLoginId, sid, sv })` |
| 6 | App stores session | `saveToken`, `saveRefreshToken`, `saveUser({ role: "STUDENT", email: studentLoginId })`, `saveActiveChild` via Expo SecureStore (`services/secure.ts`) |
| 7 | `mustChangePassword === true` | `router.replace("/student-change-password")` |
| 8 | Create new password | Screen `student-change-password.tsx`: current + new + confirm |
| 9 | Save in DB | `POST /api/student/auth/change-password` → bcrypt new hash; `mustChangePassword: false`; `passwordChangedAt`; `sessionVersion++`; revoke sessions `PASSWORD_CHANGED` |
| 10 | Reach Home after change | Client clears session → re-login with **new** password. **VC38:** navigates to `/login?mode=student&passwordUpdated=1&studentLoginId=…`. Then if `hasLearningSeat` → Home; else → `/subscription`. |

### 2.4 Backend validation detail (`loginStudent`)

1. Normalize Student ID (trim, uppercase).  
2. Load `ChildStudentCredential` by `studentLoginId`.  
3. Reject unknown ID / inactive / locked.  
4. `verifyLoginPassword` (bcrypt; optional trim compatibility).  
5. On failure: increment `failedLoginCount`; lock after 5 failures (~15 min).  
6. On success: clear lock counters; `activateStudentDeviceSession` (revokes other ACTIVE sessions — latest device wins); issue access + refresh tokens.

### 2.5–2.6 JWT and session storage

| Piece | Detail |
|-------|--------|
| Access JWT | `principal: "CHILD"`, `sid` = `ChildStudentSession.id`, `sv` = credential `sessionVersion` |
| Refresh | Opaque token; SHA-256 hash in `ChildStudentSession.refreshTokenHash` |
| Guard | `requireStudentAuth` (`middleware/student-auth.ts`) + `assertActiveStudentSession` |
| Client | Bearer token in SecureStore; `AuthGate` for STUDENT calls `GET /student/auth/me` |

### 2.7–2.10 Password change

| Item | Detail |
|------|--------|
| Screen | `apps/mobile/app/student-change-password.tsx` |
| API | `POST /student/auth/change-password` + `requireStudentAuth` |
| Hash | `hashPassword` → bcrypt (`lib/password.ts`) |
| After success | Sessions revoked; client `clearSession()`; must log in again with new password |
| Home path | Only after successful re-login and entitlement routing (see §4) |

---

## 3. Returning Student login

| Topic | Behavior |
|-------|----------|
| Validation | Same `POST /student/auth/login` with Student ID + **new** password |
| JWT / storage | Same as first login; `mustChangePassword` normally `false` → skip change screen |
| Routing | `hasLearningSeat` true → `/(tabs)/home`; false → `/subscription` |
| App restart | `AuthGate` reads SecureStore token + user; STUDENT → `GET /student/auth/me`; on 401/403 clears session → Login |
| Wrong password | `401 STUDENT_PASSWORD_INVALID` — “That password is incorrect.”; lockout after repeated failures |
| Session expire / revoke | Access token expiry; or `sv` mismatch / session not ACTIVE / replaced by new device login → `SESSION_REVOKED` → re-login |

**Note:** Logging in on another installation revokes the previous device session (`REPLACED_BY_NEW_DEVICE`).

---

## 4. Course selection and learning access

### 4.1 Happy path (entitled Student)

```text
Login (Student JWT)
  → Home `/(tabs)/home`
  → Continue Learning / category
  → `/play` or topic activities
  → progress APIs under `/learning/*`
```

### 4.2 APIs and token (typical)

| Step | Client | API (Bearer = **Student JWT**) |
|------|--------|----------------------------------|
| Session restore | `AuthGate` | `GET /student/auth/me` |
| Home curriculum | `home.tsx` | `GET /learning/levels` |
| Categories / access | `home.tsx` / `learn.tsx` | `GET /learning/levels/:levelKey/groups?childId=` |
| Progress | home/learn | `GET /learning/progress/:childId` (+ daily challenge, etc.) |
| Play / answers | `play.tsx` | Learning progress POST endpoints under `/learning/*` |
| Unpaid gate | login / subscription | Student payments `/student/payments/*` (self-pay); not Parent billing |

Learning router uses `requireUserOrStudentAuth` (`middleware/dual-auth.ts`) so **Student JWT is valid** for learning routes.

### 4.3 Grade 1 entitlement check

`getChildGradeAccess` / `assertChildGradeAccess` in `server/src/learning/grade-access.ts`:

- Considers grade subscription, staff bypass, and **`child.hasLearningSeat`**.  
- Groups list empty / UI blocked when `access.entitled === false`.  
- Admin shared-OTP create sets **`hasLearningSeat: false`** until paid/activated.

### 4.4 Why course selection can redirect to Login

| Cause | Mechanism |
|-------|-----------|
| **Parent-only API with Student JWT** | e.g. Learn tab `POST /devices/register` is `requireAuth` + Parent/Admin roles only → **401** → `api.ts` unauthorized handler → `clearSession` → Login |
| **`/children` with Student JWT** | Parent-only; Home/Learn guard against this for STUDENT, but any missed call still 401s |
| **Wrong AuthGate path (historical)** | Student JWT → `GET /auth/me` → 401 → logout (fixed: STUDENT uses `/student/auth/me`) |
| **Session revoked** | New device login, password change, ID rename, expired refresh/access |

### 4.5 Confusion with Parent/Admin auth?

| Concern | Status |
|---------|--------|
| Separate login APIs | Yes: `/student/auth/login` vs `/auth/login` |
| Separate JWT shape | Yes: `principal: "CHILD"` vs User `role` |
| Separate guards | `requireStudentAuth` vs `requireAuth` |
| Residual risk | Client still clears session on **any** 401 from wrong endpoint; Learn/`devices/register` is the main remaining confusion point |

---

## 5. Parent and Admin separation

| Requirement | Confirmed? | Evidence |
|-------------|------------|----------|
| Student login = Student ID + Password | **Yes** | `login.tsx` student mode → `/student/auth/login` |
| No email / phone / OTP / Parent PIN for Student ID login | **Yes** (Admin create path) | No student email; OTP is Admin mailbox only; Student subscription has no `RequireParentGate` |
| Parent login = Email + Password | **Yes** | `onParentLogin` → `/auth/login` |
| Admin login = Admin Email + Password | **Yes** | `onAdminLogin` → `/auth/login` + role check |
| Admin-created students log in independently | **Yes** | Own credential + CHILD JWT; sponsor parent is system account, not used at student login |

---

## 6. Technical evidence index

### Android / Expo screens

| Screen | File |
|--------|------|
| Unified login (Student/Parent/Admin) | `apps/mobile/app/login.tsx` |
| Forced password change | `apps/mobile/app/student-change-password.tsx` |
| Auth route gate | `apps/mobile/components/AuthGate.tsx` |
| Secure session | `apps/mobile/services/secure.ts` |
| API client / 401 handling | `apps/mobile/services/api.ts` |
| Admin Grade 1 create | `apps/mobile/app/admin-create-student-grade1.tsx` |
| Home / Learn | `apps/mobile/app/(tabs)/home.tsx`, `learn.tsx` |
| Play | `apps/mobile/app/play.tsx` |
| Student subscription | `apps/mobile/app/subscription.tsx` (STUDENT branch) |

### Backend

| Piece | Location |
|-------|----------|
| Routes mount | `server/src/routes/index.ts` → `/student/auth` |
| Auth routes | `server/src/student-auth/student-auth.routes.ts` |
| Auth service | `server/src/student-auth/student-auth.service.ts` |
| Student ID helpers | `server/src/student-auth/student-id.ts` |
| Sessions / device | `server/src/student-auth/student-session.service.ts` |
| Shared OTP create | `server/src/student-auth/admin-shared-student-otp.service.ts` |
| Student middleware | `server/src/middleware/student-auth.ts` |
| Dual auth (learning) | `server/src/middleware/dual-auth.ts` |
| JWT | `server/src/lib/jwt.ts` |
| Password hashing | `server/src/lib/password.ts` |
| Grade access | `server/src/learning/grade-access.ts` |
| Learning routes | `server/src/learning/learning.routes.ts` |
| Devices (Parent-only) | `server/src/devices/device.routes.ts` |

### Key API endpoints

| Method | Path | Auth |
|--------|------|------|
| POST | `/student/auth/login` | Public (+ rate limit) |
| POST | `/student/auth/change-password` | Student JWT |
| GET | `/student/auth/me` | Student JWT |
| POST | `/student/auth/admin/shared-email-otp/send\|verify\|children` | Admin |
| POST | `/student/auth/admin/suggest-student-login-id` | Admin |
| PATCH | `/student/auth/admin/children/:childId/student-login-id` | Admin |
| POST | `/student/auth/admin/children/:childId/credential` | Admin/Parent |
| POST | `/student/auth/admin/children/:childId/credential/reset` | Admin/Parent |
| GET | `/learning/levels`, `/learning/levels/:key/groups`, `/learning/progress/...` | User **or** Student JWT |
| POST | `/auth/login` | Parent/Admin (User) |
| GET | `/auth/me` | User JWT only |

### Database

- `ChildStudentCredential`, `ChildStudentSession`, `Child`, `StudentDevice` (+ transfer events)

---

## 7. Final report sections

### 7.1 Complete Student account creation flow

Admin (OTP to shared mailbox) → create Child under system sponsor → `issueStudentCredential` → unique Student ID + temp password hash + `mustChangePassword: true` + unpaid seat → show/copy handover credentials.

### 7.2 First-time login flow

Student tab → ID + temp → login API → CHILD JWT + device session → change-password screen → new hash persisted → sessions revoked → re-login required.

### 7.3 Returning login flow

Student tab → ID + new password → JWT → Home or Subscription by `hasLearningSeat`.

### 7.4 Password change and persistence

**Persists** on `POST /student/auth/change-password` (same credential row, bcrypt). Typing a password only on create/login UI does **not** write the DB. Admin reset **replaces** the hash and can set `mustChangePassword: true` again.

### 7.5 Session restoration

SecureStore token + `AuthGate` → `/student/auth/me`. Failure → Login. Cross-device login revokes prior session.

### 7.6 Course selection and entitlement flow

Learning APIs accept Student JWT; entitlement from grade access + `hasLearningSeat`. Unpaid Admin students see Subscription / locked Grade messaging. Selecting Learn may still hit Parent-only `devices/register` and force logout (defect).

### 7.7 Parent/Admin separation

Confirmed separate credentials, endpoints, JWT principals, and login UI modes. Student ID login does not use Parent PIN.

### 7.8 Existing defects / missing implementation

| Item | Severity | Notes |
|------|----------|-------|
| Learn tab / `POST /devices/register` with Student JWT → logout | **High (learning UX)** | Parent-only route; 401 clears Student session |
| Login default mode = Parent | Medium (mitigated in VC38 post-change) | Cold start still Parent-first |
| Full topic Speak “I said it!” hub hard to reach if Learn logs out | Medium | Navigation issue, not auth model |
| Student Play Billing | Product gap | Website checkout Phase 1 |
| Home summary Stars/Points may not match topic progress | Low | Observed in QA |

### 7.9 Exact root causes (field symptoms)

1. **“Password not saved / can’t open with new password”**  
   - Often: wrong UI surface (Parent tab after change; or password never submitted via change-password API).  
   - Not: missing DB write when change-password returns 200.  
   - VC38 fix: force Student tab + prefilled ID after change.

2. **“Selecting course / Learn → Login”**  
   - Student JWT calling Parent-only APIs (`/devices/register`, historically `/auth/me` or `/children`) → 401 → session clear.

---

## Related documents

- `docs/LEARNWISE_STUDENT_PASSWORD_CHANGE_DATABASE_PERSISTENCE_AUDIT.md`  
- `docs/LEARNWISE_VC38_STUDENT_POST_PASSWORD_LOGIN_FIX.md`  
- `docs/LEARNWISE_STUDENT_END_TO_END_FLOW.md`  
- `docs/LEARNWISE_VC37_SAMSUNG_S24_FINAL_STUDENT_VERIFICATION.md`  
- `docs/LEARNWISE_VC37_GRADE1_COMPLETE_LEARNING_JOURNEY_AUDIT.md`

---

**Review complete. No production code, passwords, or secrets were modified or disclosed in this document.**
