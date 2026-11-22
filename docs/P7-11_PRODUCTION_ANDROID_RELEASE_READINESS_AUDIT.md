# P7-11 — Production Android Release & Public APK Distribution  
## Production-readiness audit (documentation only)

| Field | Value |
|-------|--------|
| **Point ID** | **P7-11** |
| **Master name** | Production/public APK distribution |
| **Audit date** | 2026-11-22 |
| **Mode** | **EXECUTED** (owner-approved after P5-12 PASS) — prod AAB/APK + S24 smoke; Play Internal still open |
| **Package ID** | `com.littlereaders.app` |
| **Production device evidence** | Samsung S24 `RZCX42381TM` / SM-S921B — vc42 prod API (`exports/p7-11-prod-aab/s24/`) |
| **Authority** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` — **P7-11 PARTIAL (not COMPLETE)** |

### Overall result (P7-11)

| Verdict | Detail |
|---------|--------|
| **PARTIAL PASS** | vc42 signed AAB/APK; API bake `https://api.siwiapp.shop/api` (**4101=0**); S24 Parent+PIN+Student+Learn+Rewards **PASS** |
| **Not COMPLETE** | Play Internal Testing upload **BLOCKED** (EAS Google service-account not configurable non-interactively). Public rollout **not started**. |
| **Evidence** | `docs/FINAL_PRODUCTION_EXECUTION_REPORT.md` · `exports/p7-11-prod-aab/` · `exports/p7-11-prod-aab/s24/S24_RESULTS.json` |

**Status key:** PASS · FAIL · NOT VERIFIED · BLOCKED

---

## Safety confirmation

| Restriction | Honored |
|-------------|---------|
| Live payment keys unchanged | **Yes** |
| No public Play rollout | **Yes** |
| No Git commit / push | **Yes** |
| No Grade 1–4 content changes | **Yes** |
| Auth options unchanged | **Yes** |
| Play Internal auto-publish without SA | **Blocked / not forced** |

---

## Staging evidence used (clearly labeled)

| Artifact | Environment | Use in this audit |
|----------|-------------|-------------------|
| VC40 APK vc40 · SHA `B8991485…9256D2` | Staging `:4101` | Core S24 matrix / DEF-01 / DEF-03 |
| VC41 APK vc41 · SHA `F3B6733B…3E42` | Staging `:4101` | DEF-02 100% PASS |
| `exports/vc41-s24-def02/` | Staging device | DEF-02 screenshots + `DEF02_RESULTS.json` |
| `exports/vc40-s24-pending-points/` | Staging device | Home / Rewards / Learn / grade smoke |
| Source `app.json` versionCode | **28** (restored after bake) | Config baseline — not a shipped prod binary |

**Production binary:** **None created this audit.**

---

## Point-by-point audit

### P7-11-01 — Production application configuration

| Field | Detail |
|-------|--------|
| **Requirement** | Production mobile config points at production API; demo off; no cleartext in store profiles. |
| **Test / inspection** | `apps/mobile/eas.json` production/preview/staging profiles; `app.config.js` cleartext only when `LR_ALLOW_CLEARTEXT=1` (smoke-local). |
| **Evidence** | `eas.json` `production` → `EXPO_PUBLIC_API_URL=https://api.siwiapp.shop/api`, `EXPO_PUBLIC_ENABLE_DEMO=0`, `buildType: app-bundle`. Cleartext not set on production profile. `api.ts` fallback also `https://api.siwiapp.shop/api`. |
| **Result** | **PASS** (config) |
| **Remaining action** | Bake production AAB with production profile only (after approval). |

---

### P7-11-02 — Package ID verification: `com.littlereaders.app`

| Field | Detail |
|-------|--------|
| **Requirement** | Android `package` and iOS bundle ID remain `com.littlereaders.app`. |
| **Test / inspection** | `app.json` android.package / ios.bundleIdentifier; `GOOGLE_PLAY_PACKAGE_NAME` default; `ANDROID_RELEASE.md`. |
| **Evidence** | `app.json`: `"package": "com.littlereaders.app"`, `"bundleIdentifier": "com.littlereaders.app"`. Ops doc: permanent application ID. |
| **Result** | **PASS** |
| **Remaining action** | Do not change package ID after Play publish. |

---

### P7-11-03 — Production API URL verification

| Field | Detail |
|-------|--------|
| **Requirement** | Store / production builds use `https://api.siwiapp.shop/api`. |
| **Test / inspection** | EAS production env; default in `services/api.ts` / `word-audio.ts`. |
| **Evidence** | Production profile URL correct. **Contrast:** VC40/VC41 APKs baked to `http://192.168.1.20:4101/api` with cleartext — **staging evidence only**. |
| **Result** | **PASS** (production config) · staging APKs ≠ prod URL (expected) |
| **Remaining action** | Before ship: strings/scan production AAB for API host = `api.siwiapp.shop` only. |

---

### P7-11-04 — Version code and version name

| Field | Detail |
|-------|--------|
| **Requirement** | Monotonic Play `versionCode`; coherent `version` name. |
| **Test / inspection** | `app.json` version `1.0.0`, versionCode **28**; EAS `appVersionSource: local`; staging bakes used 40/41 then restored source to 28. |
| **Evidence** | Current source versionCode **28**. Staging installs: VC40=`40`, VC41=`41`. `ANDROID_RELEASE.md` still mentions older example `23` (doc drift). No production Play upload version recorded this cycle. |
| **Result** | **PASS** (local identity known) · production ship version selection → **NOT VERIFIED** · ops doc drift → note |
| **Remaining action** | Before Play upload: choose next versionCode **greater than any previously uploaded** (and greater than internal test codes if those were ever uploaded). Update `ANDROID_RELEASE.md` example. |

---

### P7-11-05 — Release signing configuration

| Field | Detail |
|-------|--------|
| **Requirement** | Production AAB signed with Play upload key (EAS or local Gradle properties). |
| **Test / inspection** | `plugins/withLocalReleaseSigning.js`; EAS credentials guidance in `ANDROID_RELEASE.md`. |
| **Evidence** | Local release signing reads `LW_UPLOAD_*` from `~/.gradle/gradle.properties` (not in repo). EAS production injects managed upload key. Without properties, Gradle falls back to **debug** key — must not ship. |
| **Result** | **PASS** (mechanism) · actual keystore presence on this machine / EAS → **NOT VERIFIED** this audit |
| **Remaining action** | Confirm EAS Android credentials or local `LW_UPLOAD_*` before production AAB. |

---

### P7-11-06 — APK/AAB build configuration

| Field | Detail |
|-------|--------|
| **Requirement** | Production profile builds **AAB**; SDK 24/36/36; Hermes / New Arch as configured. |
| **Test / inspection** | `eas.json` production `app-bundle`; `expo-build-properties` min 24 target/compile 36; plugins include `expo-iap`, TV, secure-store. |
| **Evidence** | Config matches `ANDROID_RELEASE.md`. No production AAB produced this audit (safety). Staging APKs exist under `exports/android-staging-apk-level1-vc4*`. |
| **Result** | **PASS** (config) · production artifact → **BLOCKED** (not authorized) |
| **Remaining action** | `eas build --platform android --profile production` after explicit approval. |

---

### P7-11-07 — Android permissions and security

| Field | Detail |
|-------|--------|
| **Requirement** | Minimal permissions; backup disabled; AD_ID / mic / location blocked. |
| **Test / inspection** | `app.json` permissions + `blockedPermissions`; `allowBackup: false`; secure-store `configureAndroidBackup: false`. |
| **Evidence** | Declared: INTERNET, ACCESS_NETWORK_STATE, CAMERA. Broad block list includes RECORD_AUDIO, location, contacts, storage/media, AD_ID, etc. |
| **Result** | **PASS** (config) |
| **Remaining action** | Confirm merged AndroidManifest on production AAB has no unexpected permissions. |

---

### P7-11-08 — Authentication and session regression

| Field | Detail |
|-------|--------|
| **Requirement** | Student / Parent / Admin auth + session restore remain correct on release candidate. |
| **Test / inspection** | Staging S24 VC40/VC41 journeys; unit session / login-intent tests. |
| **Evidence (STAGING)** | VC39/VC40 Student login + session restore; VC41 DEF-02 logout/restart Student tab; `login-intent.test.ts` ok. **Not** run against production API binary. |
| **Result** | Staging **PASS** · production-binary regression → **NOT VERIFIED** |
| **Remaining action** | Install production-signed RC on S24 pointing at production API; re-run auth/session smoke. |

---

### P7-11-09 — Student, Parent and Admin login

| Field | Detail |
|-------|--------|
| **Requirement** | All three login surfaces work on release candidate. |
| **Test / inspection** | Staging Student full login PASS; Parent tab chrome PASS (VC40/VC41); full Parent credential + PIN optional/open; Admin prior prod acceptance cited. |
| **Evidence (STAGING)** | Student: VC40/VC41 Home. Parent: `t10-parent.png` email chrome — full credential login **PARTIAL**. Parent PIN **OPEN**. Admin: prior production acceptance **PASS** (cited), not re-run on VC41. |
| **Result** | Student staging **PASS** · Parent full login **NOT VERIFIED** · Admin on prod RC **NOT VERIFIED** |
| **Remaining action** | Production RC: Student + Parent Email/Password + Parent PIN + Admin smoke. |

---

### P7-11-10 — Grade 1–4 access restrictions

| Field | Detail |
|-------|--------|
| **Requirement** | Grade 1 usable; Grades 2–4 locked without entitlement. |
| **Test / inspection** | VC40 S24 grade smoke on staging API. |
| **Evidence (STAGING)** | Grade 1 Home/Learn after grant; Grades 2–4 not unlocked (`VC40` matrix / master P7-09 **PASS** staging). Production entitlement re-check not done on a prod binary. |
| **Result** | Staging **PASS** · production RC → **NOT VERIFIED** |
| **Remaining action** | Same checks on production API + production AAB. |

---

### P7-11-11 — Learning, Resume, Rewards and Challenge World

| Field | Detail |
|-------|--------|
| **Requirement** | Learn / Resume / Rewards / CW visibility correct for Student. |
| **Test / inspection** | VC40 S24: Learn Grade 1, resume/force-stop, My Rewards, CW absent on Games for Student. |
| **Evidence (STAGING)** | Master P7-04…P7-06 **PASS** on VC40 staging. DEF-03 trophy → Rewards **PASS**. Depends on Student progress APIs (P5-12) for production parity. |
| **Result** | Staging **PASS** · production RC → **NOT VERIFIED** (blocked on P5-12 helpers) |
| **Remaining action** | After P5-12 deploy: production RC device matrix for Home stats, Rewards, Resume, CW. |

---

### P7-11-12 — DEF-01, DEF-02 and DEF-03 regression checks

| Field | Detail |
|-------|--------|
| **Requirement** | All three defects remain fixed on release candidate. |
| **Test / inspection** | Defect register + S24 evidence. |
| **Evidence (STAGING)** | DEF-01 **COMPLETE** VC40 PASS. DEF-02 **COMPLETE** VC41 PASS (`exports/vc41-s24-def02/DEF02_RESULTS.json` finalStatus PASS). DEF-03 **COMPLETE** VC40 PASS. Fixes are in source tree used for VC41. |
| **Result** | Staging **PASS** · production RC re-verify → **NOT VERIFIED** |
| **Remaining action** | Re-run D-DEF-01/02/03 on production-signed build + production API. |

---

### P7-11-13 — Payment and subscription integration readiness

| Field | Detail |
|-------|--------|
| **Requirement** | Play Billing / web checkout ready; live purchases gated. |
| **Test / inspection** | `expo-iap` plugin; `GooglePlaySubscribe.tsx`; server Google Play flags; dual-payment local tests. |
| **Evidence** | Package name aligned. Local payment suites PASS. Device Play Billing UI **NOT VERIFIED**. Live keys **BLOCKED**. |
| **Result** | Code **PASS** · device Play UI **NOT VERIFIED** · live **BLOCKED** |
| **Remaining action** | Separate billing policy + sandbox device test before production track. |

---

### P7-11-14 — Google Play policy and release requirements

| Field | Detail |
|-------|--------|
| **Requirement** | Listing, privacy, Families, Data safety, billing policy, content rating ready. |
| **Test / inspection** | `docs/ops/ANDROID_RELEASE.md`, `STORE_SUBMISSION_CHECKLIST.md`, `PLAY_STORE_LISTING_PREP.md`; privacy URL probe. |
| **Evidence** | Privacy `https://siwiapp.shop/privacy` → **200**. Checklists largely **unchecked** (Play app create, Data safety, content rating, Families, internal track). Billing policy called out as must-resolve. |
| **Result** | Privacy URL **PASS** · Play Console readiness → **NOT VERIFIED** / largely **BLOCKED** pending ops |
| **Remaining action** | Complete Play Console forms + internal testing track before production rollout. |

---

### P7-11-15 — Distribution and post-release verification plan

| Field | Detail |
|-------|--------|
| **Requirement** | Documented distribution path + post-release checks. |
| **Test / inspection** | `eas.json` submit production → Android `internal` / `draft`; `DEPLOYMENT_SEQUENCE.md` §4–5; rollback table. |
| **Evidence** | Plan: EAS production AAB → Play internal → closed → production; monitor crashes / OTP / payments; rollback = halt rollout + prior binary. **Not executed.** |
| **Result** | Plan **PASS** · execution → **BLOCKED** |
| **Remaining action** | After approvals: internal track install on S24 → smoke → staged rollout; keep prior AAB. |

---

## P7-11 summary table

| Point ID | Result |
|----------|--------|
| P7-11-01 App config | **PASS** |
| P7-11-02 Package ID | **PASS** |
| P7-11-03 Production API URL (config) | **PASS** |
| P7-11-04 Version code/name | PASS (source) / ship pick NOT VERIFIED |
| P7-11-05 Signing | PASS (mechanism) / keystore NOT VERIFIED |
| P7-11-06 AAB build config | PASS / **prod artifact BLOCKED** |
| P7-11-07 Permissions / security | **PASS** |
| P7-11-08 Auth/session | Staging PASS / prod RC NOT VERIFIED |
| P7-11-09 Logins | Student staging PASS / Parent+Admin prod RC NOT VERIFIED |
| P7-11-10 Grade gates | Staging PASS / prod RC NOT VERIFIED |
| P7-11-11 Learning / Rewards / CW | Staging PASS / prod RC NOT VERIFIED |
| P7-11-12 DEF-01/02/03 | Staging PASS / prod RC NOT VERIFIED |
| P7-11-13 Payments | Code PASS / device NOT VERIFIED / live BLOCKED |
| P7-11-14 Play policy | Privacy PASS / Console BLOCKED-ish |
| P7-11-15 Distribution plan | Plan PASS / execution BLOCKED |

### Exact remaining actions (production — approval required)

1. Complete **P5-12** production API deploy + smoke (dependency).  
2. Bump `versionCode` for Play; confirm signing credentials.  
3. Build production AAB (`eas build --profile production`) — **only after explicit approval**.  
4. Scan AAB for API host / cleartext / unexpected permissions.  
5. Play internal track → S24 regression: auth, grades, Learn/Resume/Rewards/CW, DEF-01/02/03.  
6. Finish Play Console policy forms; billing policy decision.  
7. Staged public rollout + post-release monitoring plan execution.

**P7-11 status after this audit: PENDING (not COMPLETE).**

---

## Follow-up (2026-11-22 Final 100% program)

| Item | State |
|------|--------|
| Approval package | `docs/P7-11_PRODUCTION_ANDROID_APPROVAL_PACKAGE.md` — **READY; awaiting explicit approval** |
| Production AAB / Play | **Not performed** |
| Staging Parent login / PIN | **PASS** on VC41 S24 (`exports/final100-s24-stage1/`) — does **not** replace prod RC |
| DEF-01/02/03 | Staging COMPLETE; prod RC re-verify still required under this point |
