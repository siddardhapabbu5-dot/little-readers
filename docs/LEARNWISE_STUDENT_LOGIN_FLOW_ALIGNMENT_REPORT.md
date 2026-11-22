# Learn Wise — Student Login Flow Alignment Report

**Date:** 2026-11-21  
**Constraint:** Parent Email + Password login, Parent PIN, Parent subscription/payment — **unchanged**  
**Mode:** Student-side corrections only · **no** backend deploy · **no** APK rebuild/install in this pass (approval required) · **no** commit/push · **no** password/entitlement production edits

---

## Final status

| Item | Result |
|------|--------|
| Root cause identified | **Yes** |
| Student-side code corrections | **Done** (source) |
| Parent login / PIN / payment code touched | **No** |
| Backend deploy | **Not required** for this fix |
| New APK required for phones | **Yes** (after approval) — ship as next versionCode after VC38 |
| Production deploy this pass | **Stopped** (per restrictions) |

---

## 1. Root cause

Student JWT (`principal: CHILD`) was sent to **Parent-only** `POST /devices/register` from the Learn tab (`learn.tsx`).

- That route uses `requireAuth` + Parent/Admin roles (`device.routes.ts`).
- Student token fails User JWT verification → **HTTP 401**.
- Mobile `apiRequest` treated **any** authenticated 401 as logout → `clearSession` → Login.

Same class of failure: any Parent-only call (`/children`, `/auth/me`, `/subscriptions/me`, etc.) could wipe a valid Student session.

**Not a Parent login bug.** Parent Email + Password and Parent PIN were not involved.

---

## 2. Student-side changes (only)

### 2.1 Stop calling Parent-only device register as Student

**File:** `apps/mobile/app/(tabs)/learn.tsx`

- `POST /devices/register` now runs only when `user.role !== "STUDENT"`.
- Students already bind devices at `POST /student/auth/login` (server `activateStudentDeviceSession`).

Parent/Admin Learn behavior for device register is preserved.

### 2.2 Student 401 must not clear session on unrelated failures

**Files:**  
`apps/mobile/services/api.ts`  
`apps/mobile/services/session.ts`

| Role | 401 behavior |
|------|----------------|
| Parent / Admin | **Unchanged** — authenticated 401 (except `PIN_INVALID`) still clears session |
| Student | Clear **only** if `SESSION_REVOKED` **or** path starts with `/student/auth/` |

So `/devices/register`, `/children`, `/auth/me`, etc. returning 401 no longer bounce Students to Login.

### 2.3 Already in place (unchanged this pass; still valid)

| Item | Location |
|------|----------|
| Student login ID + password | `login.tsx` → `/student/auth/login` |
| Forced password change | `student-change-password.tsx` |
| Post-change → Student tab (VC38) | `login?mode=student&passwordUpdated=1` |
| AuthGate Student `/student/auth/me` | `AuthGate.tsx` |
| Student subscription (no Parent PIN) | `subscription.tsx` → `StudentSubscriptionSafeView` |
| Home/Games skip `/children` for STUDENT | `home.tsx`, `games.tsx` |

### 2.4 Parent surfaces — not modified

| Surface | Touched? |
|---------|----------|
| Parent Email + Password (`onParentLogin` → `/auth/login`) | **No** |
| Parent PIN (`RequireParentGate` / `ParentGateModal`) | **No** |
| Parent subscription / payments screens logic | **No** |
| Parent JWT / `/auth/me` | **No** |
| Backend Parent auth | **No** |

---

## 3. API corrections summary

| Call | Before (Student) | After (Student) |
|------|------------------|-----------------|
| `POST /devices/register` from Learn | Called → 401 → logout | **Not called** |
| Mistaken Parent-only 401 | Cleared Student session | **Ignored** for session clear |
| `GET /student/auth/me` 401 / `SESSION_REVOKED` | Logout | Logout (**kept**) |
| Parent authenticated 401 | Logout | Logout (**kept**) |

Learning APIs under `/learning/*` already accept Student JWT via `requireUserOrStudentAuth` — no backend change required for this alignment.

---

## 4. Student post-login journey (aligned)

```text
Student ID + password
  → (first time) change password → re-login (VC38 Student tab)
  → if hasLearningSeat / entitled → Home → Continue Learning / Learn categories
  → if unpaid → Student Subscription (website pay CTA; no Parent PIN)
  → Topics / Listen / Letter / Play (existing /play path)
  → force-stop → AuthGate /student/auth/me → restore
```

**Never for Student:** Create / Confirm / Enter Parent PIN screens.

---

## 5. Test evidence

### Automated (this pass)

```text
node --import tsx apps/mobile/services/session.test.ts          → ok
node --import tsx apps/mobile/services/student-session-401.test.ts → ok (then folded into session.test.ts)
```

Covers: Parent-only path 401 must not clear Student; `/student/auth/me` and `SESSION_REVOKED` must clear.

### Student device (prior VC38 baseline — still valid for auth)

| Check | Prior evidence |
|-------|----------------|
| New password login | PASS (ANNA2014) |
| No Parent PIN on Subscription | PASS |
| Home / Profile | PASS |
| Session restore | PASS |
| Learn tab logout | Was FAIL (devices/register) — **fixed in source; needs new APK to verify on phone** |

### Parent regression

| Check | Method | Result |
|-------|--------|--------|
| Parent Email + Password code path | Static review — `onParentLogin` / `/auth/login` untouched | **PASS (code)** |
| Parent PIN components | Not edited | **PASS (code)** |
| Parent subscription/payment | Not edited | **PASS (code)** |
| Live Parent login / PIN / payment on device | **Not run** this pass (no Parent credential use; no APK with this fix installed yet) | **PENDING** on next approved APK |

---

## 6. Deployment / APK decision

| Action | Required? | Notes |
|--------|-----------|--------|
| Backend deploy | **No** | Client-only guards + skip Parent API |
| New Android APK | **Yes (after approval)** | Recommended versionCode **39** (after VC38) so Learn + 401 policy ship to phones |
| Google Play | No | Not requested |
| Commit / push | **No** | Awaiting approval |

---

## 7. What to verify after approved APK install

**Student**

1. Login with Student ID + password (no Parent PIN).  
2. Open **Learn** — must stay logged in; categories or entitlement UI.  
3. Home → Continue Learning when entitled.  
4. Unpaid → Subscription without PIN.  
5. Force-stop → restore.

**Parent (must match pre-change behavior)**

1. Email + Password login.  
2. Parent PIN create/verify where applicable.  
3. Subscription / payment screens load as before.

---

## 8. Files changed

| File | Change |
|------|--------|
| `apps/mobile/app/(tabs)/learn.tsx` | Skip `/devices/register` for STUDENT |
| `apps/mobile/services/api.ts` | Student-aware 401 session clear; pass `path` into handler |
| `apps/mobile/services/session.ts` | `shouldClearStudentSessionOn401` |
| `apps/mobile/services/session.test.ts` | Extra Student 401 cases |

---

## Verdict

**Student alignment fix is implemented in source.** Parent Email + Password and Parent PIN flows were not modified.  

**Next step (needs your approval):** build/install a new APK (VC39) and run Student Learn + Parent regression on the phone. No backend deploy required for this correction.
