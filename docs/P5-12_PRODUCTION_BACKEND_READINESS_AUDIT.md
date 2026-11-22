# P5-12 — Production Backend Deployment & API Verification  
## Production-readiness audit (documentation only)

| Field | Value |
|-------|--------|
| **Point ID** | **P5-12** |
| **Master name** | Production API (`api.siwiapp.shop`) same helpers |
| **Audit date** | 2026-11-22 |
| **Mode** | **EXECUTED** (owner-approved 2026-11-22) — deploy + smoke complete |
| **Production host** | `https://api.siwiapp.shop` |
| **Web** | `https://siwiapp.shop` |
| **Source of truth (helpers)** | Repo `server/src/learning/learning.routes.ts` (`progressOverviewAccess`) |
| **Authority** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` — **P5-12 PASS / COMPLETE** |

### Overall result (P5-12)

| Verdict | Detail |
|---------|--------|
| **PASS / COMPLETE** (2026-11-22) | Owner-approved deploy executed; authenticated smoke **10/10 PASS**. |
| **Evidence** | `exports/p5-12-prod-exec/P5-12_SMOKE_RESULTS.json` · VPS backup `/root/backups/p5-12-progress-helpers-20261122T051328Z` |
| **Module deployed** | `server/src/learning/learning.routes.ts` only (`progressOverviewAccess`) |
| **Migrations** | **None** (pending `central_dictionary_expansion` left unapplied) |

**Status key used below:** PASS · FAIL · NOT VERIFIED · BLOCKED

---

## Safety confirmation

| Restriction | Honored |
|-------------|---------|
| Only approved module deployed | **Yes** (`learning.routes.ts` only) |
| No production DB migrations / seeds | **Yes** |
| No payment gateway / live-key changes | **Yes** |
| No Git commit / push | **Yes** |
| No Grade 1–4 production content changes | **Yes** |
| No authentication architecture changes | **Yes** |
| Backup before deploy | **Yes** |

---

## Point-by-point audit

### P5-12-01 — Production backend configuration and environment variables

| Field | Detail |
|-------|--------|
| **Requirement** | Production env matrix documented and production-safe (no demo / OTP leak / placeholder JWT). |
| **Test / inspection** | Reviewed `.env.example`, `docs/ops/ENVIRONMENT_VARIABLES.md`, `docs/ops/PHASE4_PRODUCTION_OPS_PLAN.md`, `server/src/config/env.ts` (`productionConfigErrors`: refuses `ALLOW_DEMO`, `OTP_DEV_MODE`, placeholder `JWT_SECRET`). |
| **Evidence** | Env guide lists Hostinger vars (`DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, CORS, SMS, payments flags). Boot refuse helpers in `productionConfigErrors`. Live Hostinger `.env` contents **not** opened this audit. |
| **Result** | **PASS** (source / ops docs) · live Hostinger values → **NOT VERIFIED** |
| **Remaining action** | On approved ops window: confirm Hostinger `NODE_ENV=production`, `ALLOW_DEMO` unset, `OTP_DEV_MODE` unset, real `JWT_SECRET`, CORS includes production web origins. |

---

### P5-12-02 — Production database connectivity and schema compatibility

| Field | Detail |
|-------|--------|
| **Requirement** | Production Postgres reachable by API; schema compatible with current learning/auth/payment code. |
| **Test / inspection** | Indirect: production API health **200** implies process + typically DB boot path. Prior read-only prod content audit (2026-11-18) documented Level-1 750 words / 10 categories. Schema helpers for Student progress live in repo; VocabRound enum migrate still gated in ops plan. |
| **Evidence** | `GET /api/health` → 200 (this audit). `docs/LEVEL1_PRODUCTION_ACCEPTANCE_AUDIT.md` (prod Prisma read: 750/750). `docs/ops/PHASE4_PRODUCTION_OPS_PLAN.md` VocabRound migrate **NOT executed**. No `pg_dump` / Prisma prod query this session. |
| **Result** | **PASS** (API up + prior Grade-1 content) · full schema-vs-repo diff → **NOT VERIFIED** · VocabRound prod migrate → **BLOCKED** (approval) |
| **Remaining action** | Authorized schema compare / `prisma migrate status` on Hostinger; apply pending migrates only after backup + approval. |

---

### P5-12-03 — API endpoint configuration and health checks

| Field | Detail |
|-------|--------|
| **Requirement** | Production API root + `/api/health` healthy over HTTPS. |
| **Test / inspection** | Read-only HTTP probes 2026-11-22 (no auth mutations). TLS certificate inspection. |
| **Evidence** | `GET https://api.siwiapp.shop/api/health` → **200** `{"data":{"status":"ok","service":"little-readers-api","phase":1,…}}`. Root `GET https://api.siwiapp.shop/` → **200**. Web `GET https://siwiapp.shop/` → **200**. TLS subject `CN=siwiapp.shop`, Let’s Encrypt YE1, valid **2026-11-05 → 2027-02-03**. |
| **Result** | **PASS** |
| **Remaining action** | Re-smoke health after any future production deploy. |

---

### P5-12-04 — Authentication and authorization

| Field | Detail |
|-------|--------|
| **Requirement** | Auth routes present; unauthenticated learning blocked; roles enforced. |
| **Test / inspection** | Empty-body POST probes to Student / Parent / Admin login; anonymous learning/progress/plans. |
| **Evidence** | `POST /api/student/auth/login` → **400** (route alive, not 404). `POST /api/auth/login` → **400**. `POST /api/admin/auth/login` → **400**. `GET /api/learning/levels` → **401**. `GET /api/learning/progress/probe-child-id` → **401**. `GET /api/subscriptions/plans` → **401**. Prior owner/prod acceptance: Parent + Admin login **PASS** (cited). No credentials exercised this audit. |
| **Result** | **PASS** (route presence + anonymous gates) · live credential login this session → **NOT VERIFIED** |
| **Remaining action** | After approved deploy: smoke Parent, Admin, Student login against production with designated QA accounts only. |

---

### P5-12-05 — Student, Parent and Admin API access

| Field | Detail |
|-------|--------|
| **Requirement** | Student JWT, Parent, and Admin APIs behave correctly on production; Student own-child helpers available. |
| **Test / inspection** | Source review of `progressOverviewAccess`; staging Option A S0–S8 **PASS** on `:4101`. Production authenticated Student progress overview **not** called. |
| **Evidence** | Source: `server/src/learning/learning.routes.ts` `progressOverviewAccess`. Staging: `docs/VC40_FINAL_PREBUILD_READINESS_REPORT.md` S0–S8 **9/9 PASS**. Production: anonymous progress **401** only — does **not** prove Student JWT overview is deployed. Master tracker still lists P5-12 as separate from P5-11. |
| **Result** | Source + staging **PASS** · production Student actor helpers → **NOT VERIFIED** (treat as **BLOCKED** until deploy) |
| **Remaining action** | Explicit production deploy of learning.routes helpers + authenticated Student smoke (own 200 / foreign 403). |

---

### P5-12-06 — Grade 1–4 access restrictions

| Field | Detail |
|-------|--------|
| **Requirement** | Grade 1 accessible per entitlement; Grades 2–4 remain locked without purchase / unlock. |
| **Test / inspection** | Source `grade-access.ts` / suites; staging S8 Grade 2+ locked; prior production HOLD posture docs. No production entitlement mutation. |
| **Evidence** | Local `grade-access` **15/15**, `content-grade-gate` **5/5** (Phase 5 audits). Staging S8 → levels/2 groups **403**. `LEARNWISE_LEVEL1_FINAL_PRODUCTION_READINESS.md`: G2–4 HOLD; cutover confirmation still called out. VC40 S24: Grade 1 after grant; G2–4 not unlocked (**staging API**, not prod). |
| **Result** | Source/staging **PASS** · production live entitlement re-confirm → **NOT VERIFIED** |
| **Remaining action** | Production QA: Grade-1 entitled path + Grades 2–4 blocked without higher-grade plan (read-only entitlement check). |

---

### P5-12-07 — Learning progress, daily goals and Rewards APIs

| Field | Detail |
|-------|--------|
| **Requirement** | Student JWT progress overview, IST daily goal, achievements/Rewards APIs work on production. |
| **Test / inspection** | Local INT `student-learning-jwt`; staging S2/S3; production not authenticated. |
| **Evidence** | Local INT PASS (daily IST + achievements). Staging S2 ach=8; S3 foreign 403. R-01/R-02 closed in source. Production deploy of same helpers → **not executed**. |
| **Result** | Local + staging **PASS** · production → **NOT VERIFIED** / **BLOCKED** pending deploy |
| **Remaining action** | Production Student JWT: `GET /learning/progress/:childId` own-child 200 with daily + achievements; foreign 403. |

---

### P5-12-08 — Payment and subscription API readiness

| Field | Detail |
|-------|--------|
| **Requirement** | Payment APIs ready; live keys only after approval; dual-payment / Play / Razorpay paths safe. |
| **Test / inspection** | Flags in `.env.example` / `payments/flags.ts`; dual-payment + batch10 local suites; anonymous plans probe. |
| **Evidence** | Defaults: `PAYMENT_ENABLED=false`, `RAZORPAY_LIVE_ENABLED=false`, `CASHFREE_LIVE_ENABLED=false`, `GOOGLE_PLAY_BILLING_ENABLED=false`. Local dual-payment **12/12**, batch10 **8/8**. Prod plans → **401** without token. Live cutover explicitly **NOT executed** in Phase 4 ops plan. |
| **Result** | Code readiness **PASS** · live payment cutover → **BLOCKED** (policy) · prod payment smoke → **NOT VERIFIED** |
| **Remaining action** | Separate payment go-live approval; keep master switch off until then. |

---

### P5-12-09 — Security, error handling and logging

| Field | Detail |
|-------|--------|
| **Requirement** | HTTPS, auth gates, production config refuse, Student 401/403 not 500, secrets not logged. |
| **Test / inspection** | TLS probe; anonymous 401s; `productionConfigErrors`; Student JWT suite error behavior (local); privacy page. |
| **Evidence** | TLS OK. Learning/plans/progress anonymous **401**. `GET https://siwiapp.shop/privacy` → **200**. Local student-learning-jwt: foreign **403**, not 500. Hostinger log scrub / rate-limit Redis config → **NOT VERIFIED** this audit. |
| **Result** | **PASS** (public security surface) · Hostinger logging ops → **NOT VERIFIED** |
| **Remaining action** | Ops review of production logs for secret leakage after next deploy; confirm rate-limit posture. |

---

### P5-12-10 — Backup, rollback and recovery readiness

| Field | Detail |
|-------|--------|
| **Requirement** | Backup / rollback plan exists and is operable before production API changes. |
| **Test / inspection** | Reviewed `docs/ops/DEPLOYMENT_SEQUENCE.md`, Phase 4 backup steps, `server/scripts/db-backup.mjs`, `server/tests/backup-restore.test.ts` (Docker-gated). |
| **Evidence** | Documented: full `pg_dump` / Hostinger snapshot before migrate/deploy; rollback = restore backup / redeploy prior API artifact; `PAYMENT_ENABLED=false` kill switch. No production backup drill executed this audit. |
| **Result** | Plan **PASS** · production backup drill → **NOT VERIFIED** |
| **Remaining action** | Before P5-12 deploy: take dated checksummed off-host backup; record restore owner. |

---

## Staging vs production (do not conflate)

| Layer | Status | Notes |
|-------|--------|-------|
| Isolated staging `:4101` (Option A) | **PASS** S0–S8 | Student helpers present |
| Primary local `:4100` | Untouched during Option A | Not production |
| Production `api.siwiapp.shop` | Health **PASS**; helpers deploy **PENDING** | This audit |

---

## P5-12 summary table

| Point ID | Result |
|----------|--------|
| P5-12-01 Config / env | PASS (docs) / live env NOT VERIFIED |
| P5-12-02 DB / schema | PASS (indirect) / schema diff NOT VERIFIED / VocabRound BLOCKED |
| P5-12-03 Health / HTTPS | **PASS** |
| P5-12-04 Auth gates | **PASS** / credential login NOT VERIFIED |
| P5-12-05 Role APIs + Student helpers | staging PASS / **prod helpers NOT VERIFIED (BLOCKED)** |
| P5-12-06 Grade gates | source/staging PASS / prod NOT VERIFIED |
| P5-12-07 Progress / daily / Rewards | staging PASS / **prod BLOCKED** |
| P5-12-08 Payments | code PASS / **live BLOCKED** |
| P5-12-09 Security | **PASS** / logging NOT VERIFIED |
| P5-12-10 Backup / rollback | plan **PASS** / drill NOT VERIFIED |

### Counts (primary result per area)

| Result | Count |
|--------|------:|
| PASS (as primary) | 5 |
| FAIL | 0 |
| NOT VERIFIED (material gaps) | 3+ (env live, schema diff, credential smoke, logging, backup drill, G2–4 prod) |
| BLOCKED | 3 (Student helpers deploy, progress/Rewards on prod, live payments) |

### Exact remaining actions (production — approval required)

1. Off-host production DB backup + checksum.  
2. Deploy API build containing Student `progressOverviewAccess` helpers to Hostinger.  
3. Authenticated production smoke: Student / Parent / Admin login; Student progress overview + Rewards; foreign 403; Grade 2–4 lock.  
4. Confirm Hostinger env production-safe (`ALLOW_DEMO` / `OTP_DEV_MODE` off).  
5. Keep live payments off until separate payment approval.  
6. Only then update master tracker P5-12 from PENDING/BLOCKED → PASS with evidence.

**P5-12 status after this audit: PENDING (not COMPLETE).**

---

## Follow-up (2026-11-22 Final 100% program)

| Item | State |
|------|--------|
| Approval package | `docs/P5-12_PRODUCTION_DEPLOY_APPROVAL_PACKAGE.md` — **READY; awaiting explicit approval** |
| Production modify | **Not performed** |
| Related staging progress | Parent/Admin API login **200** on `:4101`; Student helpers already staging-proven |
