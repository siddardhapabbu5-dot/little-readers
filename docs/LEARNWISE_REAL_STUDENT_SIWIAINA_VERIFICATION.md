# Learn Wise — Real student verification: SIWIAINA

**Date:** 2026-11-21 (IST)  
**Scope:** Real student **SIWIAINA** / **AINA** only.  
**Excluded:** ANIA, LWMNY4WBCP, LWDD85KFBV, ANIAPATRICE, LWPANNT29X, LWDWJVGECQ, CHK1397, NEW3215 (test accounts — not contacted, not modified).  
**Mode:** Verification only. No production deploy, APK rebuild, auth-code changes, password re-issue, unlock, or seat activation.

Secrets (passwords, OTPs, tokens) are **not** recorded in this document.

---

## 1. Student under test

| Field | Value |
|-------|--------|
| Student ID | `SIWIAINA` |
| Display name | AINA |
| Level assignment | `LEVEL_1` (Grade 1 band) |
| Active credential | Yes |
| Locked | No |

---

## 2. Initial login (temporary password)

| Check | Result |
|-------|--------|
| Endpoint | `POST /api/student/auth/login` |
| HTTP | **200** |
| Display name | AINA |
| `mustChangePassword` | **true** (mandatory change required) |
| `hasLearningSeat` | **false** |
| Level ID present | Yes |

**Verdict:** Initial login with the latest re-issued temporary password **PASS**.

---

## 3. Mandatory Change Password

| Check | Result |
|-------|--------|
| Endpoint | `POST /api/student/auth/change-password` |
| HTTP | **200** |
| Client expectation | Forced change screen after temp login (`apps/mobile/app/login.tsx` → `/student-change-password`) |
| Post-change DB | `mustChangePassword` **false**; `passwordChangedAt` updated |

**Verdict:** Password change **PASS** (authorized verification participation completed).

---

## 4. Logout + login with new password

| Check | Result |
|-------|--------|
| Endpoint | `POST /api/student/auth/login` (new installation / session) |
| HTTP | **200** |
| `mustChangePassword` | **false** |
| Display name | AINA |
| `hasLearningSeat` | **false** |

**Verdict:** New-password login **PASS**.

---

## 5. Grade 1 entitlement and learning access (separate)

| Check | Result |
|-------|--------|
| Child `hasLearningSeat` | **false** |
| Subscriptions for this child | **0** |
| `GET /api/student/auth/me` | **200** |
| `GET /api/learning/levels` | **200**; catalog includes `LEVEL_1` |
| `GET /api/learning/levels/{levelId}/groups?childId=…` | **404** `Learning level not found` (API `listLevelGroups` resolves by **level code**, e.g. `LEVEL_1`, not DB id) |
| `GET /api/learning/progress/{childId}` | **401** `Authentication required` (route expects Parent ownership / `parentId` when `childId` is set) |

**Entitlement verdict:** Grade 1 **structure** is assigned (`LEVEL_1`), but **learning entitlement / seat is not granted** (`hasLearningSeat: false`, subscriptions **0**). No seat activation was performed in this verification (per restrictions).

**Access verdict:** Student can authenticate and list levels. Full Grade 1 learn content is **not** confirmed under Student JWT without seat/entitlement and without Parent-principal progress APIs. Treat Grade 1 learning as **BLOCKED / PENDING entitlement**, not a login failure.

---

## 6. Summary

| Step | Result |
|------|--------|
| Temp login | **PASS** |
| Mandatory password change | **PASS** |
| New password login | **PASS** |
| Grade 1 entitlement / learn access | **FAIL / PENDING** — no seat, no subscription; groups/progress not usable for learning |

---

## 7. Pending issues

1. **Admin Grade 1 grant / seat** for SIWIAINA under the system sponsor (owner-approved seat activation) — required before learning content can be treated as entitled.  
2. Confirm Home/Learn client uses the correct level **key** for groups after entitlement (404 on groups with current `levelId` should be re-checked once seat exists).  
3. Student progress API remains Parent-token oriented (**401** on Student JWT) — known student-safe Home behaviour; not a login defect.

---

## 8. Confirmations

| Restriction | Status |
|-------------|--------|
| Test accounts untouched | **Confirmed** |
| No seat activation | **Confirmed** |
| No password re-issue beyond verification change for SIWIAINA | **Confirmed** |
| No unlock / deploy / APK / auth-code change | **Confirmed** |
| No passwords/OTPs/tokens in this report | **Confirmed** |

---

## 9. Stop

Verification complete. Awaiting owner decision on Grade 1 seat grant for SIWIAINA.
