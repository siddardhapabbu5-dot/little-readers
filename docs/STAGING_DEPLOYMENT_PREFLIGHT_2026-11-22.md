# LEARN WISE — Staging Deployment Preflight  
## READ-ONLY (no deploy executed)

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Mode** | **PREFLIGHT ONLY** — inspect + plan |
| **Owner approval noted** | Staging deploy + verification of latest backend fixes (explicit) |
| **This step** | Prepare plan and **STOP** for confirmation before execute |
| **Production** | **Out of scope** |
| **APK / commit / push / DB migrate** | **Not performed** |

---

## 1. Exact staging environment and API URL

| Item | Value |
|------|--------|
| **Target name** | **Local isolated staging API** (this worktree) |
| **API base (host)** | `http://127.0.0.1:4100/api` |
| **API base (phone LAN)** | `http://192.168.1.20:4100/api` (**re-checked today** — was previously documented as `192.168.1.230`; **update VC40 bake URL**) |
| **Not staging** | `https://api.siwiapp.shop/api` (production) |
| **Not isolated staging** | EAS profile named `staging` (bakes **production** API — do not use) |

---

## 2. Backend service name, host and port

| Item | Value |
|------|--------|
| **Service name (health)** | `little-readers-api` |
| **Process** | `node` + `tsx` loader → `server/src/index.ts` |
| **Worktree** | `C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\server` |
| **Host** | `127.0.0.1` / LAN `192.168.1.20` |
| **Port** | **4100** (`PORT` gate: **4100_OK**) |
| **Observed PID** | **47068** (listening) |
| **DB container** | `little-readers-db` → host **5437** → container 5432 (healthy) |
| **Redis container** | `siwi-staging-redis` → **6379** |

---

## 3. Current staging deployment version and commit SHA

| Item | Value |
|------|--------|
| **Git branch** | `feature/student-id-login` (tracks `origin/feature/student-id-login`) |
| **HEAD commit** | `0d1cac609b1b46d54e6b989b3c3442d4605a3a38` |
| **HEAD subject** | Fix student session wipe and Listen attempt 500 for Student JWT. |
| **Health (read-only probe)** | `GET http://127.0.0.1:4100/api/health` → **200** `{"data":{"status":"ok","service":"little-readers-api","phase":1,…}}` |
| **Immutable deploy tag** | **None** — staging is tsx-watch worktree, not a release artifact |
| **Disk vs HEAD** | **Dirty** — many uncommitted backend/mobile/docs changes; `learning.routes.ts` differs from HEAD |
| **Likely runtime** | tsx watch loads **on-disk** worktree sources; may already hot-have latest `learning.routes` — **not** a substitute for formal backup + intentional restart + smoke |

---

## 4. Proposed source branch and deployment commit SHA

| Item | Value |
|------|--------|
| **Proposed branch** | `feature/student-id-login` |
| **Base SHA** | `0d1cac609b1b46d54e6b989b3c3442d4605a3a38` |
| **Proposed deploy content** | **Working-tree files** listed in §5 (uncommitted relative to HEAD) |
| **Clean commit SHA for package** | **Unavailable** without a new commit (restricted this preflight) — track as `0d1cac6` + **worktree overlay** |
| **Remote** | `origin` → `https://github.com/siddardhapabbu5-dot/little-readers.git` (no push) |

---

## 5. Exact files and changes proposed for deployment

### 5A — Recommended **minimal** staging package (R-01 / R-02 / Student progress — matches prior tracker)

| Include | Why |
|---------|-----|
| `server/src/learning/learning.routes.ts` | `progressOverviewAccess`; Student own-child progress + daily-challenge; actor helpers for lessons/certs/level-1/attempts |

**Diff vs HEAD (this file):** ~+81 / −lines as in worktree — adds `progressOverviewAccess`, wires overview + daily-challenge off Parent-only `progressReadRoles`, Student-safe `actorChildId` / `actorParentId` / `actorRole` on lessons, certificates, level-1, attempt paths.

### 5B — Related backend worktree (include only if owner expands “latest backend fixes”)

| File | Role | Preflight recommendation |
|------|------|--------------------------|
| `server/src/learning/learning.service.ts` | Supporting learning service edits | **Optional include** if runtime depends on paired changes — verify before expand |
| `server/src/learning/attempt-scoring.ts` | Server-side scoring (untracked) | **Optional** — T-SEC-07; not required for R-01/R-02 smoke |
| `server/src/student-auth/student-auth.service.ts` | Password change post-write verify (DEF-01) | **Optional expand** for password persistence smoke |
| `server/src/student-auth/student-auth.routes.ts` | Student auth routes | Pair with service if expanded |
| `server/src/payments/payment.service.ts` | `hasLearningSeat: true` on grade grant | **EXCLUDE** from this staging approval (prior risk note) |
| `server/src/payments/student-payment.*` | Student self-pay (untracked) | **EXCLUDE** unless separately approved |
| `server/src/lib/email.ts` | Email/SMTP edits | **EXCLUDE** unless separately approved |
| `server/src/tv/tv.routes.ts` | TV grade fields | **EXCLUDE** from R-01/R-02 package |
| `server/src/routes/index.ts` | Route registration (may wire student-payment) | **Review before include** — exclude if only for payments |

### 5C — Explicitly **not** part of staging API package

- All `apps/mobile/**` (VC40 APK is a **separate** approval)
- Docs / exports / vocab-media blobs
- Production VPS / Hostinger

---

## 6. Related auth / JWT / Rewards / CW / daily-goal / Resume / scoring

| Area | Staging impact of **§5A** | Notes |
|------|---------------------------|-------|
| Student JWT | Progress overview + daily-challenge **allowed** own-child; foreign **403** | Lessons/certs/level-1 actor helpers in same file |
| Parent / Admin | `progressReadRoles` unchanged for history/weak-words/category/certs list | PIN / Email+Password **unchanged** by §5A |
| Rewards / achievements | Overview returns catalog board for Student | Needs API with §5A; mobile already fetches |
| Daily-goal | `summary.daily` IST via service day bounds | Same overview route |
| Challenge World | Still Parent-only (`challenges` `requireAuth`) → Student **401** | Intentional |
| Resume / 401 policy | Client-side (`session.ts`); not this API file | Device/VC40 |
| Scoring | `attempt-scoring` separate; §5A attempt path uses actors | Optional §5B |

---

## 7. Database schema compatibility / migrations

| Check | Result |
|-------|--------|
| `server/prisma/schema.prisma` dirty vs HEAD | **No** |
| New migration required for §5A (`progressOverviewAccess`) | **No** — auth/middleware only |
| Latest local migrations present (names only) | `…child_student_credentials`, `…admin_shared_student_otp` (already on staging DB historically) |
| Seeds | **Do not run** |
| Production DB | **Do not touch** |

---

## 8. Environment variables required (names only — values not exposed)

**Isolation gates (must pass before restart):**

| Variable | Staging expectation |
|----------|---------------------|
| `DATABASE_URL` | Host **localhost:5437** / **127.0.0.1:5437** only — **LOCAL_5437_OK** this preflight |
| `PORT` | **4100** — **PORT_GATE: 4100_OK** |
| `REDIS_URL` | Local Redis (container `siwi-staging-redis`) |
| `NODE_ENV` | `development` (local staging) |
| `JWT_SECRET` | Local non-prod secret (≥32) |
| `ALLOW_DEMO` | Local only (`1`) |

**Also typically required (names from `.env.example`):**  
`POSTGRES_*`, `CORS_ORIGIN`, `JWT_EXPIRES_IN`, `ACCESS_TOKEN_EXPIRY`, `REFRESH_TOKEN_EXPIRY`, `BCRYPT_ROUNDS`, rate-limit / OTP / SMTP / payment flags as configured for **local** only.

**Payment:** if enabled on staging, **`rzp_test_` only** — never live keys.

---

## 9. Backup status and rollback procedure

| Step | Action |
|------|--------|
| **Pre-restart backup (mandatory)** | Copy current on-disk `server/src/learning/learning.routes.ts` → `exports/_backup_learning_routes_<yyyyMMdd-HHmmss>/learning.routes.ts` |
| **Optional DB snapshot** | `docker exec little-readers-db pg_dump …` → same backup folder (**staging DB only**) |
| **Rollback API** | Restore backed-up `learning.routes.ts` over worktree path → restart `npm run dev` on `:4100` |
| **Rollback device** | Reinstall VC39 prod-pointed APK if a staging APK was installed later (not this preflight) |
| **Production** | Untouched — no prod rollback needed |

**Backup status now:** Plan ready; **artifact not created yet** (creating backup is part of **execute** after confirmation).

---

## 10. Health checks and post-deployment regression tests

### Health

| # | Check | Pass |
|---|-------|------|
| H0 | `GET /api/health` | **200** already today; re-check after restart |

### Smoke S0–S8 (throwaway staging Student JWT — no prod password resets)

| # | Call | Pass |
|---|------|------|
| S0 | Health | 200 |
| S1 | Student login | 200, `principal: CHILD` |
| S2 | `GET /learning/progress/{own}` | 200; `summary.daily.timezone=Asia/Kolkata`; achievements non-empty |
| S3 | Progress foreign child | **403** |
| S4 | `…/daily-challenge` own | 200 |
| S5 | `…/history` own with Student JWT | **401/403** |
| S6 | `GET /challenges/overview?childId=` | **401/403** |
| S7 | Parent login + Parent PIN verify | Unchanged |
| S8 | Grade 2+ locked for Grade-1-only | 402/403 as today |

### Local automated regression (already green preflight; re-run after restart if desired)

- `student-learning-jwt.test.ts` (13)
- `grade-access` / `content-grade-gate`
- `phase2-auth-session-pending` (if student-auth included)
- Parent PIN / auth suites

---

## 11. Risks, dependencies, unresolved failures

| Risk | Severity | Mitigation |
|------|----------|------------|
| Worktree dirty; no immutable SHA | Medium | Document base `0d1cac6` + file list; prefer commit later with owner ask |
| `tsx watch` may already serve disk routes | Medium | Still do formal backup + restart + smoke for audit trail |
| LAN IP changed **1.230 → 1.20** | High for phone | Update any VC40 / device API URL before APK |
| `payment.service.ts` seat flag in worktree | High if whole-tree restart blindly | **Exclude** from package / avoid loading unintended payment diffs unless approved |
| Student-payment / email / TV diffs | Medium | Keep out of minimal package |
| Production API still lacks helpers (P5-12) | Info | Staging ≠ prod |
| VC40 not built | Info | Device verification after API smoke is separate approval |
| No failed local Group A suites outstanding | — | Preflight tests previously **PASS** |

---

## Deployment plan (for owner confirmation)

### Current staging state

- Branch `feature/student-id-login` @ **`0d1cac6`**
- API **up** on **:4100**, health **200**, DB **5437**, Redis **6379**
- Env isolation gates **LOCAL_5437_OK** / **PORT 4100_OK**
- Worktree **dirty**; proposed route fixes on disk

### Proposed deployment state

- **Minimal:** load/restart with `learning.routes.ts` containing `progressOverviewAccess` (+ actor helpers)
- Base SHA **`0d1cac6`** + worktree overlay of that file
- Production unchanged; no migrations

### Exact change list (minimal)

1. `server/src/learning/learning.routes.ts` — Student progress overview / daily-challenge access + Student actor helpers on learning reads

### Backup and rollback

See §9.

### Execution steps (DO NOT RUN until owner confirms this preflight)

1. Re-run isolation gate on `DATABASE_URL` / `PORT`.  
2. Create `exports/_backup_learning_routes_<ts>/` copy of current `learning.routes.ts`.  
3. Confirm on-disk file is the intended package (minimal vs expanded).  
4. Stop PID owning **:4100** (currently **47068**).  
5. From `server/`: `npm run dev` (tsx watch).  
6. Health H0.  
7. Smoke S1–S8 with **staging-only** fixtures (no prod password resets; do not print tokens).  
8. Record results in a short deploy note (separate from this preflight).

### Verification checklist

- [ ] Isolation gates pass  
- [ ] Backup folder exists  
- [ ] Health 200 after restart  
- [ ] S2 daily IST + achievements  
- [ ] S3 foreign 403  
- [ ] S5/S6 Parent-only still blocked  
- [ ] S7 Parent PIN unchanged  
- [ ] S8 Grades 2–4 locked  
- [ ] Payment / student-pay / email diffs **not** accidentally in scope  

### Expected results

- Student JWT can read **own** progress overview + daily-challenge (unlocks Home daily-goal / Rewards achievements against staging).  
- Foreign child still **403**.  
- History + Challenge World remain Parent-only.  
- Parent Email+Password / PIN / Grade locks unchanged.  
- No schema migration.  
- Production API untouched.

---

## Safeguards (summary)

- Staging-only (`:4100` + local `:5437`); abort if DB URL looks cloud/prod.  
- Minimal file package preferred; exclude `payment.service` seat write unless separately approved.  
- Backup before restart; restore path defined.  
- No migrate/seed; no prod; no APK; no commit/push; no secret logging.  
- LAN IP **192.168.1.20** for any later phone client.

---

## Confirmation

- **No deploy / restart / DB / APK / source edit / commit / push** in this preflight.  
- Created: `docs/STAGING_DEPLOYMENT_PREFLIGHT_2026-11-22.md`.

**STOP** — await owner confirmation of this preflight (minimal §5A vs expanded §5B) before executing deployment.
