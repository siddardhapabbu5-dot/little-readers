# P7-11 — Production Android Release Approval Package  
## STOP — do not build/upload/distribute without explicit owner approval

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Point** | **P7-11** Production/public APK distribution |
| **Package** | `com.littlereaders.app` |
| **Dependency** | **P5-12** production API helpers should be live first |
| **Mode** | Prep only |

---

## 1. Exact change list (proposed after approval)

| # | Action |
|---|--------|
| 1 | Set `apps/mobile/app.json` `versionCode` to next Play-safe integer (recommend **≥ 42** if 40/41 never uploaded; if any prior Play upload exists, exceed that) |
| 2 | `eas build --platform android --profile production` → **AAB** |
| 3 | Verify bake: `EXPO_PUBLIC_API_URL=https://api.siwiapp.shop/api`, `EXPO_PUBLIC_ENABLE_DEMO=0`, no cleartext |
| 4 | Upload AAB to Play **internal** track (`eas.json` submit already `internal` / `draft`) |
| 5 | Samsung S24 install from internal track → full regression |
| 6 | Complete Play Console forms (Data safety, Families, content rating, billing policy decision) |
| 7 | Staged public release **only after** internal PASS + separate public-rollout approval |

**Out of scope unless separately approved:** live payment keys, iOS, Grades 2–4 unlock, git push of secrets.

---

## 2. Signing / version verification (pre-build checklist)

| Check | Expected |
|-------|----------|
| Package ID | `com.littlereaders.app` |
| EAS production profile | AAB + prod API URL |
| Upload key | EAS credentials **or** `LW_UPLOAD_*` in Gradle properties |
| Demo | `EXPO_PUBLIC_ENABLE_DEMO=0` |
| Cleartext | Not enabled |

---

## 3. S24 production-binary regression plan

| ID | Check |
|----|-------|
| Auth | Student / Parent Email+Password / Parent PIN / Admin |
| Grades | G1 OK; G2–4 locked |
| Learn / Resume / Rewards / CW | Same as VC40 staging expectations |
| DEF-01 / DEF-02 / DEF-03 | Full re-verify on **prod API** |
| Payment UI | Open only; **no live charge** |
| Stability | No crash / ANR on core path |

---

## 4. Rollback

| Failure | Action |
|---------|--------|
| Bad AAB | Halt Play rollout; keep prior production track inactive |
| API mismatch | Fix P5-12 / rebuild AAB |
| Crash spike | Halt rollout; ship previous binary |

---

## 5. Approval request

Reply with explicit approval, for example:

> **APPROVED: P7-11 production AAB build + Play internal upload** — versionCode N, after P5-12 smoke PASS.  
> (Optional second message later:) **APPROVED: public production track rollout**

Until then: **no production AAB, no Play upload.**

---

## 6. Status

| Item | State |
|------|--------|
| Prep package | **READY** |
| Production AAB / Play | **BLOCKED — awaiting your approval** |
| P7-11 COMPLETE | **No** |
