# P5-12 — Production Deploy Approval Package  
## STOP — do not execute without explicit owner approval

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Point** | **P5-12** Production API (`api.siwiapp.shop`) same helpers |
| **Mode** | Prep only — **no Hostinger change until you approve** |
| **Dependency** | Isolated staging `:4101` already **PASS** (S0–S8) |

---

## 1. Exact change list (proposed)

| # | Change | Scope |
|---|--------|-------|
| 1 | Deploy Express API build that includes Student `progressOverviewAccess` on `GET /learning/progress/:childId` (+ daily-challenge) | Hostinger API process only |
| 2 | Confirm production env: `NODE_ENV=production`, `ALLOW_DEMO` unset, `OTP_DEV_MODE` unset, real `JWT_SECRET` | Env verify (read then fix only if wrong **after** approval) |
| 3 | Authenticated smoke with **staging/QA accounts only if already on prod**, else owner-supplied prod QA accounts | Read + login only |
| 4 | **Out of scope this package:** VocabRound migrate, Level-1 restore, live payments, SMS cutover, content edits, Grades 2–4 unlock |

**Source files (already in repo; staging-proven):**  
`server/src/learning/learning.routes.ts` (`progressOverviewAccess`)  
Related mobile consumers already on VC40/VC41 staging builds.

**Do not deploy:** unreviewed local diffs unrelated to learning.routes (e.g. payment.service worktree noise).

---

## 2. Backup plan (before any deploy)

1. Hostinger PostgreSQL full dump **or** panel snapshot.  
2. Record: timestamp (IST), filename, SHA-256 checksum, off-host copy path.  
3. Snapshot / note current running API artifact version (commit SHA or release tag if known).  
4. Confirm dump file opens / `pg_restore --list` (or Hostinger restore UI lists snapshot).

**Gate:** No deploy until backup checksum recorded in this folder’s evidence note.

---

## 3. Rollback plan

| Failure | Action |
|---------|--------|
| API unhealthy after deploy | Redeploy **previous** API artifact; keep DB |
| Auth / Student progress regressions | Redeploy previous API; leave DB |
| Unexpected DB change (should not happen in this package) | Restore from step-2 backup |
| Payment issues | N/A — keep `PAYMENT_ENABLED=false` |

Never wipe student progress to “fix” a release.

---

## 4. Risk assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Student progress still 403 on prod (helpers missing) | High if skip deploy | Home/Rewards wrong | This deploy is the fix |
| Deploy wrong branch / extra migrates | Med | Outage / schema drift | Change list #1 only; no migrate |
| Demo flags on prod | Low | Security | Env verify before traffic |
| Grade 2–4 unlock | Low | Product hold break | No entitlement writes |
| Live payment enable | None (excluded) | — | Flags stay off |

---

## 5. Post-approval smoke checklist

| # | Check | Pass |
|---|-------|------|
| 1 | `GET /api/health` → ok | |
| 2 | Parent login → 200 | |
| 3 | Admin login (`POST /api/auth/login` admin) → 200 | |
| 4 | Student login → 200 | |
| 5 | Student `GET /learning/progress/{ownChildId}` → 200 + daily IST + achievements | |
| 6 | Student foreign childId → 403 | |
| 7 | History/CW still Parent-gated for Student | |
| 8 | Grade 2+ without entitlement → blocked | |
| 9 | `ALLOW_DEMO` / `OTP_DEV_MODE` off | |

---

## 6. Approval request

Reply with explicit approval text, for example:

> **APPROVED: P5-12 production API deploy** — backup, deploy learning.routes Student helpers only, smoke checklist, payments remain off.

Until that reply: **no production modification.**

---

## 7. Status

| Item | State |
|------|--------|
| Prep package | **READY** |
| Production execute | **EXECUTED 2026-11-22** (owner approved) |
| P5-12 COMPLETE | **Yes — PASS** (`exports/p5-12-prod-exec/P5-12_SMOKE_RESULTS.json`) |
