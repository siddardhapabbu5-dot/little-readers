# LEARN WISE — Group B Read-Only Staging Feasibility Report

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Mode** | **READ-ONLY** — no deploy, restart, file edits (except this report), DB, APK, commit |
| **Branch** | `feature/student-id-login` |
| **HEAD** | `0d1cac609b1b46d54e6b989b3c3442d4605a3a38` |
| **Prior Option A** | `STAGING_DEPLOYMENT_OPTION_A_EXECUTION_REPORT.md` → **NOT EXECUTED** |
| **Tracker IDs** | Preserved — **no status marked COMPLETE** by this review |

---

## Overall feasibility

| Verdict | Detail |
|---------|--------|
| **READY** | Group B staging verification is **technically feasible** via an **isolated clean staging tree** that overlays **only** `learning.routes.ts` |
| **BLOCKED (in-place)** | Restarting the existing worktree API on **:4100** remains **unsafe** — dirty/untracked sibling modules would load |
| **Not claimed COMPLETE** | P5-11 / P5-04…06 / SP6-06/07 stay as tracker states until execute + evidence |

---

## 1. Current git / worktree (read-only)

| Check | Result |
|-------|--------|
| Branch | `feature/student-id-login` |
| HEAD | `0d1cac6…` |
| Working tree | **Dirty** (mobile + server + docs + untracked) |
| Authorized overlay present | `server/src/learning/learning.routes.ts` vs HEAD: **+66 / −15** |
| Proposed file SHA-256 | `0C7913BC8081C1299FF7BA4F15597F2038B4BC1C65D47EB50CAD9FFAA8A3070D` |
| Existing API | `little-readers-api` health **200** on `127.0.0.1:4100` (observed; **not restarted**) |
| DB / Redis | `little-readers-db` **:5437** · `siwi-staging-redis` **:6379** |
| Env gates | `DATABASE_URL` local **:5437** OK · `PORT=4100` OK |
| LAN | `192.168.1.20` |

### Server files that would affect an in-place restart (exclude from Option A)

| Path | Status | Include in Group B deploy? |
|------|--------|----------------------------|
| `learning.routes.ts` | **M** | **YES — only** |
| `learning.service.ts` | M | **NO** |
| `payment.service.ts` | M | **NO** |
| `student-payment.*` | ?? | **NO** |
| `lib/email.ts` | M | **NO** |
| `tv/tv.routes.ts` | M | **NO** |
| `routes/index.ts` | M | **NO** |
| `student-auth/*` | M | **NO** |
| `attempt-scoring.ts` | ?? | **NO** |
| `server/tests/*` | M/?? | **NO** (tests only) |

---

## 2. P5-11 — Staging deployment readiness

| Field | Value |
|-------|--------|
| **Tracker status (unchanged)** | **PREP READY** / not executed |
| **This review** | Package + isolation path **READY**; execute **not** done |
| **Blocker for in-place** | Dirty siblings (same as Option A STOP) |
| **Feasible path** | Isolated worktree/service (below) |

### Exact files proposed for deployment

1. `server/src/learning/learning.routes.ts` only  
   - Content: `progressOverviewAccess`; Student `actorChildId` / `actorParentId` / `actorRole` on lessons, certs, level-1, progress overview, daily-challenge  
   - History / weak-words / category progress / cert list remain `progressReadRoles` (Parent-family)

### Files explicitly excluded

All other dirty/untracked server modules listed in §1; all mobile; production; EAS `staging` profile.

### Migrations

**None** for this package (auth/middleware only; prisma schema clean vs need for Option A).

---

## 3. Isolated clean staging worktree — feasibility

| Topic | Plan (not executed) |
|-------|---------------------|
| **Goal** | Run Option A without loading dirty siblings; optionally **without stopping** existing `:4100` if a **second port** is used |
| **Preferred** | `git worktree add` (or export) of **HEAD** `0d1cac6` → copy **only** proposed `learning.routes.ts` over that tree’s file → `npm run dev` with `PORT=4101` (or stop `:4100` only if owner requires same URL) |
| **Dependencies** | Node modules (link/copy), `.env` with **same** local `DATABASE_URL` (:5437) + Redis; **never** prod URL |
| **Service** | Still `little-readers-api` process identity; bind **4100** (replace) or **4101** (parallel) |
| **Affect existing API?** | Parallel **4101** → existing process untouched; replace **4100** → stop current PID first (owner must approve) |
| **Phone URL** | If 4101: `http://192.168.1.20:4101/api`; if 4100: `http://192.168.1.20:4100/api` |

**Conclusion:** Separate clean staging service is **feasible** and is the **required** execute path for Group B.

---

## 4. Backup and rollback

| Item | Location / step |
|------|-----------------|
| **Existing backup** | `exports/_backup_learning_routes_optionA_20261122-075712/` |
| **HEAD routes hash** | `34AE4F577DB9F13BF1D8F24F54162BBA0A31FDB870EA64A6CD3C3758A5A93702` |
| **Proposed hash** | `0C7913BC8081C1299FF7BA4F15597F2038B4BC1C65D47EB50CAD9FFAA8A3070D` |
| **Pre-execute** | Refresh timestamped copy of proposed + HEAD files into new `exports/_backup_…` |
| **Rollback** | Restore HEAD `learning.routes` into isolated tree → restart that process; leave main dirty worktree untouched |
| **DB** | No migrate; optional staging-only `pg_dump` before any write smoke (prefer read-only S0–S8) |

---

## 5. Latest backend fixes & API behaviour (Group B relevant)

| Fix | Behaviour | Local evidence | Staging live evidence |
|-----|------------|----------------|----------------------|
| `progressOverviewAccess` | Student JWT own-child `GET /learning/progress/:id` **200**; foreign **403** | JWT INT PASS | **Missing** (P5-11) |
| Daily-challenge | Same middleware; IST day in overview `summary.daily` | JWT PASS | **Missing** |
| Achievements board | Overview returns catalog array | JWT PASS | **Missing** |
| History / CW | Student **401** (Parent-only) | JWT PASS | Confirm on staging |
| Lessons / level-1 / certs actors | Own-child; avoid `req.user` 500 | JWT PASS | Confirm on staging |
| Client Home/Rewards fetch | Mobile dirty tree (VC40) — **not** this API package | Unit PASS | Device after APK |

**Running `:4100` today:** May already hot-load dirty disk (including unapproved modules) via tsx watch — **not** an audited Option A deploy. Group B must not treat current process as verified P5-11.

---

## 6. P5-04 to P5-06 — staging-dependent checks

| ID | Exact name (tracker) | Tracker status (unchanged) | Staging-dependent? | API / procedure | Expected evidence |
|----|----------------------|----------------------------|--------------------|-----------------|-------------------|
| P5-04 | Home statistics aggregation (client) | PASS (unit) | **Partial** — client unit done; **live API** strengthens device truth | After P5-11: Student progress **200** with `summary.stars/points/words*` | JSON snippet (no tokens); later VC40 Home screenshot |
| P5-05 | Daily-goal “today” for Students | PASS (local INT) | **Yes** for live staging confirm | `GET /api/learning/progress/{own}` → `summary.daily.timezone=Asia/Kolkata`, `target`, `wordsLearnedToday` | S2 smoke PASS |
| P5-06 | Achievements / full Rewards API | PASS (local INT) | **Yes** for live staging confirm | Same overview → `achievements.length > 0`; foreign **403**; history **401** | S2/S3/S5 |

**Do not mark COMPLETE** from this feasibility review alone.

---

## 7. P6 — points needing live API evidence

| ID | Exact name | Live API needed? | Notes |
|----|------------|------------------|-------|
| P6-01 | No crash core journey | Device + API | VC40; staging API preferred |
| P6-02 | ANR / freeze | Device | Not staging-API-specific |
| P6-03 | Network interruption | Device | Not staging-API-specific |
| P6-04 | Secure session / Student 401 | **Yes (helpful)** | Staging: Parent-only 401 must not imply revoke; resume on VC40 |
| P6-05 | Student data separation | **Yes (confirm)** | Foreign 403 on staging progress |
| P6-06 | Secrets in logs | Docs | No API deploy |
| P6-07 | Permissions / links | Device | — |
| P6-08 | Child privacy essentials | Device + API spot | Isolation already INT |

---

## 8. SP6-06 and SP6-07 — staging verification plan

| ID | Exact name | Endpoint | Procedure | Expected |
|----|------------|----------|-----------|----------|
| SP6-06 | Daily-goal “today” for Students | `POST /student/auth/login` → `GET /learning/progress/{ownChildId}` (+ optional `…/daily-challenge`) | Staging fixture Student only; **do not print token** | 200; `summary.daily.timezone=Asia/Kolkata`; date/target present |
| SP6-07 | Achievements / Rewards | Same progress overview | Assert `achievements` is non-empty array | Catalog present; foreign child **403** |

Shared smoke IDs (from prior package): **S0–S8** — health, Student login, progress own, foreign 403, daily-challenge, history 401, challenges 401, Parent+PIN, Grade 2+ lock.

---

## 9. Service / port / database summary

| Item | Value |
|------|--------|
| Service | `little-readers-api` |
| Primary staging URL | `http://127.0.0.1:4100/api` |
| Parallel isolated option | `http://127.0.0.1:4101/api` (recommended to avoid dirty in-place restart) |
| Phone LAN | `http://192.168.1.20:4100/api` or `:4101` |
| DB | Docker `little-readers-db` → **localhost:5437** |
| Redis | `siwi-staging-redis` → **6379** |
| Production | **Out of scope** |
| EAS `staging` | **Do not use** (points at prod API) |

---

## 10. Risks and blockers

| Risk | Severity | Mitigation |
|------|----------|------------|
| In-place restart loads payment/email/TV/student-pay | **High** | Isolated HEAD tree + routes overlay only |
| Treat current `:4100` as P5-11 verified | **High** | Require audited execute + S0–S8 |
| LAN IP drift | Medium | Re-check before VC40 bake |
| No immutable commit SHA for overlay | Medium | Record file SHA-256 `0C7913BC…` |
| Shared DB with dirty main process | Medium | Prefer parallel port; avoid dual writers if both write |
| Production confusion | High | Isolation gates; never prod URL |

---

## 11. Exact approval required before execution

Owner must explicitly approve **one** of:

1. **Isolated staging Option A (recommended):**  
   - Create clean tree at HEAD `0d1cac6`  
   - Overlay **only** `learning.routes.ts` (hash `0C7913BC…`)  
   - Start on **PORT=4101** (or approved port) **without** stopping current `:4100` unless also approved  
   - Run S0–S8; record evidence without secrets  

2. **Replace `:4100`:**  
   - Same isolated tree bound to 4100  
   - Explicit approval to **stop** current PID and start clean process  

3. **Do not** approve in-place `npm run dev` restart from the dirty primary worktree.

Also confirm: **no** payment/student-pay/email/TV/student-auth files in the run tree.

---

## 12. Confirmation

- No deploy, restart, DB change, APK, commit, push, or branch change.  
- No secrets exposed.  
- Tracker point IDs/statuses **not** updated to COMPLETE.  
- Created: `docs/GROUP_B_READ_ONLY_STAGING_FEASIBILITY_REPORT.md`.

**STOP** — await owner approval of isolated execute path before any Group B deployment or live S0–S8.
