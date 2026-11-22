# LEARN WISE — Final Production Execution Report  
## P5-12 · P7-11

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Authorization** | Owner explicit APPROVED for P5-12 then P7-11 |
| **Live payments / keys** | **Not changed** this session |

---

## P5-12 — Production Backend (**COMPLETE**)

| Item | Result |
|------|--------|
| **Status** | **PASS / COMPLETE** |
| **Deploy UTC** | 2026-11-22T05:13:28Z |
| **Module** | `server/src/learning/learning.routes.ts` only (`progressOverviewAccess`) |
| **Migrations** | **None applied** |
| **Backup** | `/root/backups/p5-12-progress-helpers-20261122T051328Z` |
| **Dump SHA-256** | `aac9c33620f4f6c9197b17e2add9f178c2a12f56be067defef1a52be13ea4169` |
| **Deployed route SHA** | `0c7913bc8081c1299ff7ba4f15597f2038b4bc1c65d47eb50cad9ffaa8a3070d` |
| **Rollback** | Restore `.pre` + `pm2 restart siwi-api`; DB dump available |
| **Health / TLS** | `https://api.siwiapp.shop/api/health` **200** |
| **Smoke** | **10/10 PASS** — `exports/p5-12-prod-exec/P5-12_SMOKE_RESULTS.json` |

### Known pre-existing (not introduced by P5-12)

- Pending migration `20261113160000_central_dictionary_expansion` **not** applied.
- Dictionary `meaningOverride` column errors remain until that migrate is separately approved.

---

## P7-11 — Production Android (**IN PROGRESS — not COMPLETE**)

| Item | Result |
|------|--------|
| **Status** | **PARTIAL PASS** — signed prod binary + S24 smoke PASS; Play Internal upload **BLOCKED** |
| **versionCode / versionName** | **42** / `1.0.0` |
| **Package** | `com.littlereaders.app` |
| **API bake** | `https://api.siwiapp.shop/api` (**4101=0** after metro-cache clear) |
| **Signing cert SHA-256** | `6d283c941deb3a2823ea1c11d9dd5c2e7b8ba9e044dbaf0de00e878c32e2707a` (`release.jks` / `LR_*`) |
| **APK SHA-256** | `C9E60848D838B21D5571D58CF89E689C8C5590E4BB1D3EDEAAD341DCF429CEE4` |
| **AAB SHA-256** | `E45122FD40E3815E0C83315F7633603B98408C278359BC8E02EC5C9A795988EF` |
| **Artifacts** | `exports/p7-11-prod-aab/LearnWise-1.0.0-vc42-production.{apk,aab}` |
| **S24 evidence** | `exports/p7-11-prod-aab/s24/S24_RESULTS.json` |

### Build / bake notes

1. Early builds retained staging `http://192.168.1.20:4101/api` via Metro/Babel cache (`api.cache(true)` + `%TEMP%\metro-cache`) despite shell `EXPO_PUBLIC_*` — caused “No connection” (host unreachable + cleartext blocked).  
2. Fixed: `apps/mobile/babel.config.js` now `api.cache.using(() => EXPO_PUBLIC_API_URL|…)`; wiped metro-cache; rebuild **build15**.  
3. Signing: `~/.gradle` `LW_UPLOAD_*` pointed at `upload-new.jks` (wrong cert). Production Play family uses `LR_*` → `release.jks`.

### S24 production-binary results (SM_S921B / RZCX42381TM)

| Check | Result |
|-------|--------|
| Connectivity (no “No connection” banner) | **PASS** |
| Parent Email+Password | **PASS** → Parent PIN gate |
| Parent PIN unlock | **PASS** → Parent home |
| Grade 1 child + subscription chrome | **PASS** |
| Student ID+Password | **PASS** → Student home Grade 1 |
| Learn tab topics | **PASS** |
| Rewards tab | **PASS** |
| Bottom nav | **PASS** |
| Live payment charge | **NOT RUN** (restricted) |
| Admin login on device | **NOT COMPLETED** this pass |
| Full DEF-01/02/03 matrix re-run | **PARTIAL** (student login path OK; full DEF matrix not re-executed) |
| Crash / ANR | No crash buffer hits captured during smoke |

### Play Internal Testing

| Step | Result |
|------|--------|
| EAS archive upload | **PASS** (AAB uploaded to EAS Submit) |
| Google Play track publish | **BLOCKED** — `Google Service Account Keys cannot be set up in --non-interactive mode` |
| Remaining | Configure Play service-account in EAS (interactive) or Console upload of `LearnWise-1.0.0-vc42-production.aab`, then re-verify Internal Testing install |

### Public release

**Not started.** Public rollout still requires: Play Internal green, policy/Data safety/Families checks, and explicit public-rollout authorization.

---

## Safety

| Action | Done? |
|--------|-------|
| Grade 1–4 content modified | **No** |
| VocabRound / dictionary migrate | **No** |
| Payment keys / live activation changed | **No** |
| Auth options removed | **No** |
| Temporary QA parent/student created then deactivated | **Yes** (`p711.s24.qa@internal.learnwise` / `LWP711S24QA`) |
| Git commit / push | **No** |

---

## Remaining actions (do not mark P7-11 COMPLETE until done)

1. Configure Google Play service-account for EAS submit **or** manually upload AAB to Internal Testing.  
2. Install Internal Testing build on S24 and re-confirm auth smoke.  
3. Complete Admin login + full DEF-01/02/03 on production binary if required by gate.  
4. Payment/subscription UI walkthrough without live charge (optional residual).  
5. Public-release readiness checklist → separate authorization before production track rollout.
