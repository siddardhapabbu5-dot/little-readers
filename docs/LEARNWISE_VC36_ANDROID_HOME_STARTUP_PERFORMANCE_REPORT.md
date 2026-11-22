# LEARN WISE VC36 – Android Home Page Startup Performance Report

**Date:** 2026-11-21  
**Device:** Samsung Galaxy S24 (`RZCX42381TM`, SM-S921B)  
**App:** `com.littlereaders.app` · **versionCode 36** (already installed; not reinstalled)  
**Scope:** Investigation + report only — **no code/production changes**

---

## 1. Executive summary

| Finding | Detail |
|---------|--------|
| Native activity start | **Fast** — `am start -W` TotalTime **153–165 ms** (COLD) |
| First visible UI (this run) | **~0.8–1.0 s** wall clock → **Login** screen |
| Home fully loaded (authenticated) | **Not measured on-device this run** — force-stop relaunches landed on Login (session `GET /student/auth/me` → **401** at 19:07:30Z) |
| Main bottleneck (source + prod logs) | **Serial network gates before Home content**: `AuthGate` blocks tabs until `/student/auth/me` returns; Home keeps spinner until **sequential** `/learning/levels` then `/learning/levels/.../groups` finish |
| Secondary | Duplicate `/student/auth/me` (Index + AuthGate); parallel `/learning/activities`; large APK (**~106 MB**) / JS bundle (**~3.96 MB**) |
| Minimal fix direction | **Mobile-only** — paint Home from cache first; defer/parallelize curriculum fetches; avoid double me on cold start |

**No production backend, DB, APK, deploy, commit, or auth/subscription logic was changed for this investigation.**

---

## 2. Exact startup sequence (source)

```
1. Process / MainActivity
2. React Native / Expo bootstrap (embedded index.android.bundle ~3.96 MB)
3. Root _layout PhoneLayout
   - ensureClientFreshStart() (one-shot SecureStore wipe if marker missing)
   - setUnauthorizedHandler
   - NetworkBanner + PhoneFrame + Stack
4. app/index.tsx
   - ensureClientFreshStart + getToken/getUser
   - if session: GET /student/auth/me (STUDENT)  ← network #1
   - Redirect → routeForRole → "/(tabs)/home"
5. (tabs)/_layout AuthGate(roles=kidsLearning)
   - getToken/getUser
   - GET /student/auth/me again                 ← network #2 (duplicate)
   - only then render Tabs
6. HomeTab mount + useFocusEffect
   - getUser / getActiveChild (local SecureStore)
   - GET /learning/activities (useActivities)   ← network #3 (parallel)
   - GET /learning/levels                       ← network #4
   - then GET /learning/levels/LEVEL_1/groups?childId=…  ← network #5 (waits on #4)
   - loading=true until this chain completes → “Loading your home…”
7. Home content (categories / continue / stats) after loading=false
```

Key files:

| Step | File | Lines (approx.) |
|------|------|-----------------|
| Index session + me | `apps/mobile/app/index.tsx` | 21–62, 65–77 |
| AuthGate blocking me | `apps/mobile/components/AuthGate.tsx` | 28–101 |
| Tabs gate | `apps/mobile/app/(tabs)/_layout.tsx` | 7–9 |
| Home fetch waterfall | `apps/mobile/app/(tabs)/home.tsx` | 92–167, 271–275 |
| Activities fetch | `apps/mobile/services/activities.ts` | 17–31 |
| Resume health+me | `apps/mobile/app/_layout.tsx` | 86–102 |
| Illustrations require() | `apps/mobile/components/illustrations.ts` | 5–47 |
| Login hero | `apps/mobile/app/login.tsx` | 37, 297–308 |

**What blocks Home from appearing**

1. **AuthGate spinner** until me succeeds (tabs not mounted).  
2. **Home “Loading your home…”** until levels→groups chain finishes (`loading` flag).  
3. WelcomeHero header can paint during Home loading, but category/continue content waits on `ready = !loading && child && !blocked` (`home.tsx` ~238–297).

---

## 3. Measured timings (Samsung S24, ADB)

### Instrumentation notes

- Used `am start -W` + ~500 ms UIAutomator polling (adds measurement noise).  
- **Did not** clear app data / uninstall / reinstall (per restrictions).  
- Scenario **A** (true first launch after install) **not re-run** — would need install-time capture; lastUpdateTime was `2026-11-21 00:14:25`.  
- Scenarios **B/C** after `force-stop` showed **Login**, not Home — confirmed by API log `GET /api/student/auth/me` **401** at `19:07:30Z` during measurement.

### Scenario results

| Scenario | Native TotalTime | First UI | Login visible | Home spinner | Home ready |
|----------|------------------|----------|---------------|--------------|------------|
| **A** Fresh install first launch | **Not re-measured** (restricted / would need install window) | — | — | — | — |
| **B** Cold relaunch (`force-stop` + start) | **153 ms** | **968 ms** | **968 ms** | n/a (not on Home) | **n/a** (−1) |
| **C** Second cold relaunch | **165 ms** | **830 ms** | **830 ms** | n/a | **n/a** (−1) |
| **D** Background → resume | n/a | — | — | — | **n/a** (−1 within ~58 s poll; UI path uncertain after Home key) |
| **E** Student login → Home | **Not timed** (no credential entry in this investigation) | — | — | — | See API correlation below |

Artifacts: `exports/vc36-home-startup-perf/*-result.json`, `*-am-start.txt`

### Targets vs measured (where available)

| Target | Target value | Measured |
|--------|-------------:|----------|
| First visible app screen | &lt; 2 s | **~0.8–1.0 s** to Login (**PASS** for this logged-out state) |
| Home visible after auth | &lt; 3 s | **Unverified on-device this run** |
| Home fully loaded | &lt; 5 s | **Unverified on-device this run** |
| Background resume | &lt; 2 s | **Unverified** |

---

## 4. Home page rendering timing (source + correlated prod logs)

When a Student session **is** valid, production access logs for DEPPU1727 (`cmwp3gbqr0008koeh8g3an87z`) show this pattern (1-second log resolution):

**Example (18:14:38Z, okhttp — around VC36 period):**

| Time (UTC) | Endpoint | Status | Size |
|------------|----------|--------|------|
| 18:14:38 | `GET /api/student/auth/me` | 200 | 564 |
| 18:14:38 | `GET /api/learning/activities` | 304 | — |
| 18:14:38 | `GET /api/learning/levels` | 304 | — |
| 18:14:38 | `GET /api/learning/levels/LEVEL_1/groups?childId=…` | 200 | **3278** |

**Example (17:51:51–52Z):** me + activities + levels at :51; **groups at :52** (+~1 s) — matches **sequential** levels→groups in `home.tsx`.

**Duplicate me bursts:** e.g. 17:52:12 / 17:52:14 / 17:52:16 — matches Index + AuthGate (+ possible focus remounts).

---

## 5. API endpoint timing table (Home path)

| Endpoint | When | Required before Home chrome? | Required before Home content? | Client source |
|----------|------|------------------------------|-------------------------------|---------------|
| `GET /student/auth/me` | Index cold start | Yes (if session) | Yes (AuthGate again) | `index.tsx`, `AuthGate.tsx` |
| `GET /student/auth/me` | AuthGate | Yes (blocks Tabs) | Yes | `AuthGate.tsx` |
| `GET /learning/activities` | Home focus | No | No (defaults all-on on failure) | `activities.ts` |
| `GET /learning/levels` | Home focus | No | **Yes** (today’s spinner) | `home.tsx` ~116–121 |
| `GET /learning/levels/LEVEL_1/groups?childId=` | After levels | No | **Yes** (spinner) | `home.tsx` ~123–128 |
| `GET /learning/progress/*` | Entitled Parent only | — | Skipped for STUDENT (VC36) | `home.tsx` ~134–148 |
| `GET /challenges/overview` | Entitled Parent only | — | Skipped for STUDENT (VC36) | `home.tsx` ~134–148 |
| `GET /api/health` | Resume | Soft | Soft | `_layout.tsx` + `checkParentSessionAlive` |

**HTTP status / size:** from prod logs above (200/304; groups payload ~3.2 KB on full 200).  
**Per-request ms:** access log **does not include** duration fields — wall RTT proxy from this PC: health **~66–70 ms** steady (first **358 ms**). On-device RTT not instrumented.

---

## 6. Duplicate API requests

| Duplicate | Evidence |
|-----------|----------|
| `/student/auth/me` ×2+ per cold start | Index then AuthGate; logs show triples on focus churn |
| `/learning/levels` + `/learning/levels/.../groups` every Home focus | `useFocusEffect` in `home.tsx` |
| `/learning/activities` every Home focus | `useActivities` `useFocusEffect` |
| Resume: health + `/student/auth/me` | `_layout.tsx` AppState active |

---

## 7. React Native / client bottlenecks

| Bottleneck | Evidence | Severity |
|------------|----------|----------|
| AuthGate blocks entire tab tree on network me | `AuthGate.tsx` 90–101 loading spinner | **High** |
| Home spinner waits on sequential levels→groups | `home.tsx` 116–128, 271–275 | **High** |
| Student `active.level` is `"LEVEL_1"` but code still fetches levels catalog via `resolveChildLevel` when `learnWiseGrade` absent | Login `saveActiveChild` does not set `learnWiseGrade`; Home always hits levels first | **High** |
| Double session validation | `index.tsx` + `AuthGate.tsx` | **Medium** |
| Large release APK / JS bundle | APK **111,634,484** bytes; bundle **3,960,880** bytes | **Medium** (cold process / decode) |
| Login screen assets if logged out | `login-siwi-hero.jpg` ~256 KB; splash/icon assets **~1.2 MB** each in `assets/` | **Medium** when landing on Login |
| Home illustrations | `illustrations.ts` requires ~608 KB PNG set | **Low–Medium** after Home paints |
| Memory (login foreground sample) | TOTAL PSS **~138 MB**, RSS **~240 MB** | Informational |

No custom `SplashScreen.preventAutoHideAsync` / font loader found — default Expo/RN startup applies.

---

## 8. Memory / CPU

| Metric | Result |
|--------|--------|
| Meminfo TOTAL PSS | **~138 MB** (app on device during investigation) |
| TOTAL RSS | **~240 MB** |
| Graphics | **~16.8 MB** |
| CPU | Single `top -n 1` sample — no sustained profiling; **not** a full launch CPU trace |

---

## 9. Root cause (with file references)

**Primary cause of slow Home content after authentication (VC36 Student path):**

Home intentionally keeps `loading === true` until a **network waterfall** completes:

1. Gate: `AuthGate` must finish `/student/auth/me` before Tabs/Home mount (`AuthGate.tsx` 44–56, 90–101).  
2. Content: Home then awaits `/learning/levels` **then** `/learning/levels/.../groups` (`home.tsx` 116–128) before clearing the spinner (`home.tsx` 162–164, 271–275).

This is amplified by:

- **Duplicate** me on Index + AuthGate (`index.tsx` 34–46 + `AuthGate.tsx` 44–56).  
- Missing `learnWiseGrade` on student `saveActiveChild` at login → forces levels catalog fetch every time.

**Not** the main issue in this measurement window: native Activity start (153–165 ms) is already well under 2 s.  
**Not** Parent progress/challenges (already skipped for STUDENT in VC36).

---

## 10. Recommended fixes (priority) — **not implemented**

| Priority | Fix | Type | Estimate* |
|----------|-----|------|-----------|
| P0 | Render Home shell from cached `getUser`/`getActiveChild` immediately; fetch curriculum in background; stop blocking full UI on groups | Mobile-only | Home **content** often &lt;1–2 s perceived after auth (estimate) |
| P0 | If `active.level` / `levelId` known, **skip** `/learning/levels` and call groups directly | Mobile-only | Removes one serial RTT (~50–200 ms+ estimate) |
| P1 | AuthGate: trust cached role for first paint; refresh me in background (keep 401 logout) | Mobile-only | Removes one blocking me RTT |
| P1 | Dedupe Index vs AuthGate me (single session bootstrap) | Mobile-only | Fewer duplicate calls |
| P2 | Cache `/learning/activities` across tabs; don’t refetch every focus | Mobile-only | Less contention |
| P3 | Compress/replace oversized splash/icon/login assets in a later APK | Mobile packaging | Faster logged-out first paint |

\*Estimates only — not measured after a fix.

---

## 11. Expected improvement (estimate only)

| Change set | Estimated effect |
|------------|------------------|
| P0 + P1 | Authenticated Home **feels** open in **~1–2 s** after JS ready on typical Wi‑Fi (estimate); full curriculum may populate 0.5–1.5 s later |
| Asset shrink | Helps **logged-out** first screen more than authenticated Home |

---

## 12. Items requiring physical-device verification

1. **Scenario A** — stopwatch from first post-install launch to Home (operator logged in).  
2. **Scenario E** — login DEPPU1727 → time to “Loading your home…” → time to categories visible.  
3. **Scenario D** — true resume with authenticated session (without force-stop).  
4. On-device per-request timing (Flipper / OkHttp event listener / Charles) — access logs lack duration.  
5. Systrace / Perfetto for JS thread during first Home focus.

---

## 13. Confirmation — no production changes

| Action | Status |
|--------|--------|
| Backend / DB / API config | **Not modified** |
| Auth / subscription / grades / passwords / accounts | **Not modified** |
| VC36 APK rebuild/replace | **Not done** |
| Commit / push | **Not done** |
| Code optimization | **Not started** (awaiting approval) |

---

## 14. Stop — decision summary

| Question | Answer |
|----------|--------|
| Actual Home opening time (authenticated) | **Not obtained this run** (device on Login; me 401). Login first UI **~0.8–1.0 s**. Native start **~150 ms**. |
| Main bottleneck | **Blocking network before Home content**: AuthGate me + Home levels→groups waterfall + spinner |
| Root cause | Serial session validation + curriculum fetches gate `loading` (`AuthGate.tsx`, `home.tsx`) |
| Recommended minimal fix | Mobile-only: cache-first Home paint; skip redundant `/learning/levels` when level already known; optional AuthGate background me |
| Backend required? | **No** for the minimal fix |

**Awaiting approval before implementing any fix.**
