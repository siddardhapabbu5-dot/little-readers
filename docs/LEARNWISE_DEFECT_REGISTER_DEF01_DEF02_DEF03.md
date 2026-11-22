# LEARN WISE — Defect Register  
## DEF-01 · DEF-02 · DEF-03

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Authority** | Separate defect IDs — do **not** merge or renumber |
| **Device close rule** | **Do not mark COMPLETE** before Samsung S24 / VC40 verification with recorded evidence |
| **Production** | No production deploy from this register |

---

## Summary

| ID | Title | Status | VC40 S24 case |
|----|-------|--------|---------------|
| **DEF-01** | Student password persistence | **COMPLETE** · VC40 S24 **PASS** | D-DEF-01 / D-S24-08 |
| **DEF-02** | Login tab preservation after password change | **COMPLETE** · VC41 S24 **PASS** | D-DEF-02 / D-S24-09 |
| **DEF-03** | Student Home trophy causes unexpected login screen | **COMPLETE** · VC40 S24 **PASS** | D-DEF-03 / D-S24-04 |

**Production RC note (P7-11):** Staging COMPLETE does not replace re-verification on a production-signed AAB against `api.siwiapp.shop` after P5-12.

Maps: DEF-01 → SP6-10 · DEF-02 → SP6-11 · DEF-03 → SP7-12

---

## DEF-01 — Student password persistence

*(Preserved exactly as previously recorded.)*

| Field | Detail |
|-------|--------|
| **ID** | **DEF-01** |
| **Title** | Student password persistence |
| **Maps to** | SP6-10 / Phase 2 Point 6 |
| **Status** | **COMPLETE** · VC40 S24 **PASS** (2026-11-22) |
| **Problem (recorded)** | After Student password change, UI could claim success while new password login failed and/or session routing was unreliable on live/old APK. |
| **Expected** | Change password **200**; old password rejected; new password login works; hash persists. |
| **Local evidence** | `changeStudentPassword` post-write hash verify; `phase2-auth-session-pending` Point 6 — change **200**, old **401**, new **200** — **PASS** |
| **Evidence paths** | `server/src/student-auth/student-auth.service.ts`; `server/tests/phase2-auth-session-pending.test.ts`; `docs/GROUP_A_PRE_VC40_AUDIT_REPORT.md` §5 |
| **Device / VC40** | **PASS** — staging fixture `VC40S24QA01` on S24: change **200**; old login rejected; new login → Home (`e03-old-*`, `e05-new-c.png`) |
| **Restrictions** | Do not reset production student passwords without approval; do not alter Parent auth |

---

## DEF-02 — Login tab preservation after password change

*(Preserved exactly as previously recorded.)*

| Field | Detail |
|-------|--------|
| **ID** | **DEF-02** |
| **Title** | Login tab preservation after password change |
| **Maps to** | SP6-11 |
| **Status** | **COMPLETE** · VC41 S24 **PASS** (2026-11-22) |
| **Problem (recorded)** | After Student password change / session clear, login could default to Parent tab instead of Student. |
| **Expected** | After forced password change, return to Student ID login (`mode=student`); Student ID intent preserved where saved. |
| **Root cause** | (1) Profile logout used bare `router.replace("/login")` (Parent default). (2) Short-lived intent could be lost / raced before navigation. (3) No durable last-login-mode across restart. (4) AuthGate 401 did not stamp Student intent. (5) Password-change API revoke could race before intent was saved. |
| **Fix** | Durable `lr_last_login_mode`; logout returns Student href; intent stamped before change-password API; AuthGate/index/logout/login aligned; Student Profile → Change password. |
| **Local evidence** | `login-intent.test.ts` + `resolveLoginHrefParts` order → **ok** |
| **Device / VC41** | **PASS** — `exports/vc41-s24-def02/` (`t03-result.png` Student tab + banner; restart/logout/repeat Student; old reject / new login; Parent email chrome) |
| **Restrictions** | Do not change Parent Email+Password / PIN flows |

---

## DEF-03 — Student Home trophy causes unexpected login screen

| Field | Detail |
|-------|--------|
| **ID** | **DEF-03** |
| **Title** | Student Home trophy causes unexpected login screen |
| **Maps to** | SP7-12 |
| **Status** | **COMPLETE** · VC40 S24 **PASS** (2026-11-22) |
| **Device evidence** | Top trophy → **My Rewards**; session stayed; no login (`d06-def03-trophy.png`); repeat PASS (`d09-def03-repeat`); bottom Rewards also OK (`d11-rewards-tab`) |

### Problem

When a logged-in Student taps the trophy symbol at the top of the Student Home page, the app unexpectedly navigates to the Student login screen and asks for login credentials.

### Expected behaviour

- Tapping the trophy must navigate to the Student Rewards page.  
- The Student must remain authenticated.  
- No unexpected login screen or credential prompt should appear.  
- Rewards must load using the existing Student session.  
- Parent/Admin navigation must remain unchanged.

### Actual (reported)

Trophy tap → login / credential prompt (session appears cleared or bounced).

### Local mitigation (source — not device-complete)

| Item | Detail |
|------|--------|
| Student Home header 🏆 | Navigates to `/(tabs)/rewards` (not Challenge World) |
| Parent/Admin header 🏆 | Still Challenge World (`/challenge-world`) |
| Session policy | Progress/challenges **401** must not clear Student (`shouldClearStudentSessionOn401`) |
| Regression unit | `apps/mobile/services/student-rewards-session.test.ts` → **ok** |

### Samsung S24 test procedure (acceptance)

1. Log in as a Student.  
2. Open Student Home.  
3. Tap the top trophy symbol.  
4. Confirm Rewards opens.  
5. Confirm the Student session remains active (e.g. Profile / Learn still Student; no credential prompt).  
6. Navigate back and repeat to check consistency.

**Pass:** Steps 4–6 hold on VC40.  
**Fail:** Any bounce to login / credential prompt, or Rewards not opened.

### Evidence to record on device

| Evidence | Required |
|----------|----------|
| Screenshot: Home with trophy | Yes |
| Screenshot: Rewards after tap (no login) | Yes |
| Note: session still Student | Yes |
| Repeat consistency (step 6) | Yes |
| APK versionCode / SHA | Yes |

### Related files

`apps/mobile/app/(tabs)/home.tsx` · `rewards.tsx` · `session.ts` / `api.ts` · `AuthGate.tsx` · `student-rewards-session.test.ts`

### Restrictions

- Do not modify unrelated authentication or Parent flows to “fix” this.  
- Do not deploy to production from this defect track.  
- Parent/Admin trophy → Challenge World must stay unchanged.

---

## VC40 acceptance matrix cross-reference

See `docs/VC40_COMPLETE_DEVICE_TEST_MATRIX.md` § **Defect acceptance (DEF-01 / DEF-02 / DEF-03)**.

| Defect | Matrix case IDs |
|--------|-----------------|
| DEF-01 | **D-DEF-01**, D-S24-08 |
| DEF-02 | **D-DEF-02**, D-S24-09 |
| DEF-03 | **D-DEF-03**, D-S24-04 (primary), D-S24-05 (related) |

---

## Status rule

| Status | Meaning |
|--------|---------|
| OPEN | Defect still acceptance-open |
| PARTIAL | Local/automated evidence only |
| COMPLETE | **Only** after S24 VC40 evidence recorded PASS |

**Current COMPLETE count for DEF-01…03: 3** (DEF-01, DEF-02, DEF-03).
