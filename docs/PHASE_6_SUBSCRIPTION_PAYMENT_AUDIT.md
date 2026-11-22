# LEARN WISE — Phase 6 Audit Report  
## Authoritative tracker vs older “Subscription and Payment” roadmap

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Authoritative tracker** | `docs/LEARNWISE_7_PHASE_MASTER_TRACKER.md` |
| **Mode** | **READ-ONLY** |
| **Tracker modified?** | **No** |
| **Source / DB / deploy / APK / payments live?** | **None — no changes made** |

---

## STEP 1 — Confirm original Phase 6 task list

### 1.1 Exact Phase 6 title (master tracker)

**Phase 6 — Android stability, security, child safety**

### 1.2 Exact master-tracker Phase 6 tasks (preserved wording & order)

| ID | Exact test case wording (master tracker) | Tracker status (as recorded) |
|----|------------------------------------------|------------------------------|
| P6-01 | No crash on core Student journey | **PASS** |
| P6-02 | ANR / freeze on core path | **OPEN** |
| P6-03 | Network interruption recovery | **OPEN** / waived historically |
| P6-04 | Secure session / Student 401 policy | **PASS** (unit) |
| P6-05 | Student data separation | **PASS** |
| P6-06 | Secrets not in reports/logs | **PASS** |
| P6-07 | Permissions / external links (essential) | **OPEN** |
| P6-08 | Child privacy essentials | **OPEN** |

Tracker note: **Phase 6 %: ~20% · Not COMPLETE**.

### 1.3 Older roadmap (11 Nov 2026) — Subscription and Payment Integration

| ID | Older roadmap name |
|----|--------------------|
| T-PAY-02 | Entitlement Migration |
| T-PAY-03 | Subscription Plans |
| T-PAY-04 | Google Play Products |
| T-PAY-06 | Payment Data and Refunds |
| T-PAY-07 | Payment Webhooks |
| T-PAY-08 | Subscription Lifecycle |
| T-PAY-09 | Payment Receipts and Tax |
| T-PAY-10 | Web Checkout |
| T-GP-05 | Google Play Subscription Products |

### 1.4 Verification against authoritative tracker

| Check | Result |
|-------|--------|
| Are T-PAY-02…10 / T-GP-05 listed under master tracker Phase 6? | **No** |
| Master tracker Phase 6 IDs | **P6-01 … P6-08 only** |
| Closest payment evidence in master tracker | Phase 5 **P5-10** Dual-payment seat create; Level-1 payment docs; staging package notes |
| Rule applied | **Follow master tracker for Phase 6.** Older T-PAY/T-GP list is **documented mismatch** and audited as a **supplemental payment architecture inventory** (not renumbered into Phase 6). |

---

## PART A — Authoritative Phase 6 (P6-01 … P6-08)

### Status rules

COMPLETE · PARTIAL · PENDING · BLOCKED · NOT VERIFIED

---

### P6-01 — No crash on core Student journey

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** |
| **Evidence** | VC39 Samsung S24 Student UI/nav journey **PASS** — `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md` |
| **Source** | Mobile Student tabs / Learn / Listen / Spell / Match It |
| **Tests this audit** | Not re-run on device (read-only; no APK) |
| **Missing** | Fresh logcat watch on next APK (tracker next action) |
| **Timing** | Before VC40: reuse VC39 evidence · After VC40: smoke again |
| **Next action** | Watch logcat on next APK |

---

### P6-02 — ANR / freeze on core path

| Field | Detail |
|-------|--------|
| **Status** | **NOT VERIFIED** |
| **Evidence** | Tracker **OPEN** — not formally scored |
| **Tests** | **TEST MISSING** (no automated ANR suite executed) |
| **Timing** | Requires VC40 / Phase 7 device observation |
| **Next action** | Observe during Phase 7 device run |

---

### P6-03 — Network interruption recovery

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Evidence** | Historically **AD-30 waived** in Level-1 Android suite; tracker OPEN/waived |
| **Tests** | Not re-executed (would need device network tooling) |
| **Timing** | Optional Clumsy/mitm if approved (owner) · VC40 optional |
| **Next action** | Keep waived or schedule optional device test |

---

### P6-04 — Secure session / Student 401 policy

| Field | Detail |
|-------|--------|
| **Status** | **PARTIAL** |
| **Source** | `apps/mobile/services/session.ts` — `shouldClearStudentSessionOn401`; `api.ts` Student 401 policy; AuthGate uses `/student/auth/me` |
| **Tests executed** | `node --import tsx apps/mobile/services/session.test.ts` → **ok** |
| **Missing** | Device resume smoke after VC40 |
| **Defect link** | E-VC39-10 |
| **Timing** | Source/unit before VC40 · device after VC40 |
| **Next action** | Device resume smoke |

---

### P6-05 — Student data separation

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** |
| **Source** | Student JWT `actorChildId` / foreign child **403**; certificates foreign **404** |
| **Tests** | Prior + this program’s `student-learning-jwt` suite (foreign 403/404); grade-access isolation |
| **Timing** | Before VC40 (local INT sufficient for this point) |
| **Next action** | Keep in regression |

---

### P6-06 — Secrets not in reports/logs

| Field | Detail |
|-------|--------|
| **Status** | **COMPLETE** |
| **Evidence** | VC39 / audit docs omit secrets; this audit redacts keys |
| **Tests** | Manual doc practice (no automated secret scanner run this pass) |
| **Next action** | Keep scrubbing |

---

### P6-07 — Permissions / external links (essential)

| Field | Detail |
|-------|--------|
| **Status** | **PENDING** |
| **Evidence** | Tracker OPEN — not re-audited this cycle |
| **Tests** | **TEST MISSING** this pass |
| **Timing** | Light check Phase 7 / VC40 |
| **Next action** | Essential permissions + outbound links spot-check |

---

### P6-08 — Child privacy essentials

| Field | Detail |
|-------|--------|
| **Status** | **PENDING** |
| **Evidence** | Tracker OPEN; privacy intake exists (Phase 5 T-PRV supplemental) but not scored as P6-08 |
| **Tests** | Not expanded to full compliance suite this pass |
| **Timing** | Essential spot-check Phase 7 |
| **Next action** | Spot-check only (not full privacy project) |

---

### Authoritative Phase 6 totals (P6-01…P6-08)

| Status | Count | IDs |
|--------|------:|-----|
| **COMPLETE** | **3** | P6-01, P6-05, P6-06 |
| **PARTIAL** | **2** | P6-03, P6-04 |
| **PENDING** | **2** | P6-07, P6-08 |
| **BLOCKED** | **0** | — |
| **NOT VERIFIED** | **1** | P6-02 |

---

## PART B — Supplemental: older roadmap subscription/payment IDs  
*(Not master-tracker Phase 6 — inventory only)*

These IDs were **verified absent** from the master tracker Phase 6 table. Findings below support payment readiness planning; they do **not** renumber Phase 6.

### Shared architecture (inspect-only)

| Layer | Paths |
|-------|--------|
| Models | `Subscription`, `Payment`, `SubscriptionPlan`, `SubscriptionAuditEvent` — `server/prisma/schema.prisma` |
| Migrations (not executed) | `payment_checkout`, `phase10b_academic_subscription_plans`, `dual_payment_provider_fields`, `child_grade_subscription`, parent agreements `receiptNumber` |
| Grade access | `server/src/learning/grade-access.ts` — `LEVEL_1`…`LEVEL_4`, `via: GRADE \| LEGACY_FAMILY \| STAFF` |
| Flags | `server/src/payments/flags.ts` — `PAYMENT_ENABLED`, Razorpay/Cashfree/Google Play flags (defaults **off** in `.env.example`) |
| Routes | `/api/payments`, webhooks, `/api/student/payments`, `/api/subscriptions` |

**Do not assume a provider is enabled because source exists.** Defaults are off; live enablement needs owner flags + keys.

---

### T-PAY-02 — Entitlement Migration → **PARTIAL**

| | |
|--|--|
| **Evidence** | Grade-wise `Subscription.childId` + `levelId`; `LEGACY_FAMILY_CUTOFF` runtime rule; **no** batch migration job |
| **APIs** | `GET /subscriptions/children`; learning 402 without entitlement |
| **Tests** | `grade-purchase` (legacy cutoff), `grade-access` — **PASS** this audit |
| **Missing** | Production one-time family→grade data migration |
| **Before VC40** | Source + INT |
| **Owner approval** | Cutoff value + any DB migration |
| **Next** | Decide legacy cutover policy |

### T-PAY-03 — Subscription Plans → **PARTIAL**

| | |
|--|--|
| **Evidence** | `SubscriptionPlan` duration 1/3/6/12; `levelId` / `assertPlanFitsGrade` |
| **APIs** | Admin academic plans; `GET /payments/plans`; student plans |
| **Tests** | Plans created/used in dual-payment, grade-purchase, student-self-pay — **PASS** |
| **Missing** | Prod catalog/device confirmation |
| **Before VC40** | Local INT |
| **Next** | Confirm published plans per grade in target env |

### T-PAY-04 — Google Play Products → **PARTIAL**

| | |
|--|--|
| **Evidence** | `google-play.ts` product map; `GooglePlaySubscribe.tsx`; verify/restore APIs; disabled → 503 |
| **Tests** | Mocked GP in `dual-payment`, `grade-purchase` — **PASS** |
| **Missing** | Play Console products, service account, real device IAP |
| **Requires VC40** | Billing UI success/fail/cancel/restore |
| **Owner approval** | Console products + `GOOGLE_PLAY_BILLING_ENABLED` |

### T-GP-05 — Google Play Subscription Products → **PARTIAL**

Same stack as T-PAY-04 (not a separate module). Status **PARTIAL**.

### T-PAY-06 — Payment Data and Refunds → **COMPLETE** (local INT)

| | |
|--|--|
| **Evidence** | `Payment` retention; Razorpay `refund.processed`; GP voided → REFUNDED; audit events |
| **Tests** | `dual-payment` refunds; `batch10` — **PASS** |
| **Before VC40** | Local INT sufficient for code claim |
| **Staging** | Live merchant refund webhook (optional) |

### T-PAY-07 — Payment Webhooks → **PARTIAL**

| | |
|--|--|
| **Evidence** | Razorpay HMAC; Cashfree signature+timestamp; GP RTDN token + idempotent `providerEventId` |
| **Tests** | `dual-payment` RTDN auth/duplicate/lifecycle; `cashfree` — **PASS** |
| **Missing** | Public HTTPS webhook delivery to staging/prod |
| **Requires staging** | Live webhook delivery |
| **Owner approval** | Tokens/URLs |

### T-PAY-08 — Subscription Lifecycle → **PARTIAL**

| | |
|--|--|
| **Evidence** | ACTIVE/GRACE/PAST_DUE/CANCELLED/EXPIRED; RTDN renew/cancel/grace/hold/expire; grade-grant/expire admin |
| **Tests** | `dual-payment` RTDN lifecycle; `grade-access` expire blocks — **PASS** |
| **Missing** | Device Play cancel/manage UX |
| **Requires VC40** | Store-managed cancel UX |

### T-PAY-09 — Payment Receipts and Tax → **PARTIAL**

| | |
|--|--|
| **Evidence** | `receiptNumber` `LW-…`; `taxPaise` / `TAX_RATE_BPS`; mobile `receipt/[id].tsx` |
| **Tests** | `student-self-pay` receipt — **PASS** |
| **Missing** | Formal GST invoice / GSTIN (not found) |
| **Owner approval** | Legal GST format if required |

### T-PAY-10 — Web Checkout → **PARTIAL**

| | |
|--|--|
| **Evidence** | Razorpay/Cashfree orders+verify; Student self-pay routes; iOS store-billing block; agreements gate |
| **Tests** | `batch10`, `cashfree`, `student-self-pay`, `dual-payment` — **PASS** |
| **Missing** | Live merchant UI / device full checkout |
| **Requires staging + owner** | Live keys; **VC40** for Android web vs GP UX |

### Supplemental older-roadmap totals

| Status | Count | IDs |
|--------|------:|-----|
| COMPLETE (local INT) | **1** | T-PAY-06 |
| PARTIAL | **8** | T-PAY-02, 03, 04, 07, 08, 09, 10, T-GP-05 |
| PENDING / BLOCKED / NOT VERIFIED | **0** as sole status (gaps folded into PARTIAL) |

---

## PART C — Grade-wise verification (G1–G4)

| Check | Grade 1 | Grade 2 | Grade 3 | Grade 4 |
|-------|---------|---------|---------|---------|
| Plan/level mapping in code | Yes (`LEVEL_1`) | Yes | Yes | Yes |
| Child-specific entitlement | Yes | Yes | Yes | Yes |
| One grade ≠ unlock another | **PASS** INT | **PASS** INT | Covered by same gate | Covered by same gate |
| Renewal changes grade | No (levelId fixed on row) | Same | Same | Same |
| Expiry / grace | Eligible until expiry/graceEndsAt | Same | Same | Same |
| History | Payment + subscription admin/parent APIs | Same | Same | Same |
| Device entitlement | **NOT VERIFIED** (VC40) | Locked by design for G1 pilots | Same | Same |

**Production content:** Audit did **not** alter Grade 1’s 750 words / 10 categories.

**Tests executed for grade isolation:** `grade-access` **15/15 PASS**; `content-grade-gate` **5/5 PASS**; `grade-purchase` **PASS**.

---

## PART D — Payment provider verification (no live transactions)

| Provider | Code present | Default enabled | Local INT | Live / device |
|----------|--------------|-----------------|-----------|---------------|
| Google Play Billing | Yes | Off (`.env.example`) | Mock verify/RTDN **PASS** | **NOT VERIFIED** |
| Razorpay web | Yes | Off unless flags | Stub/HMAC **PASS** | **NOT VERIFIED** |
| Cashfree web | Yes | Off unless flags | **PASS** this audit | **NOT VERIFIED** |
| Success / fail / cancel | Server paths | — | `batch10` cancel/fail **PASS** | Device GP UI **NOT VERIFIED** |
| Duplicate protection | rawEventId / audit / acknowledge once | — | **PASS** | Device double-tap **NOT VERIFIED** |
| Test ≠ prod entitlement | Live keys gated; stubs | — | Enforced in code | Owner must keep live flags off for QA |

---

## PART E — Classification timing (summary)

| Bucket | What |
|--------|------|
| **A. Before VC40** | Master P6-01, P6-05, P6-06; P6-04 unit; all local payment INT above; grade entitlement regression |
| **B. Staging** | Webhook delivery URLs; sandbox merchant verify; staging API with payment flags |
| **C. VC40 / Android** | P6-02, P6-04 device, P6-07; GP UI purchase/fail/cancel/restore; grade entitlement on device |
| **D. Owner approval** | Play Console products; real charges; staging/prod deploy; migrations; pricing/plan publish; enable live flags |

---

## PART F — Required tests (executed this audit)

Working directory for Vitest: `server/`

```text
node ../node_modules/vitest/vitest.mjs run ^
  tests/dual-payment.test.ts ^
  tests/grade-purchase.test.ts ^
  tests/grade-access.test.ts ^
  tests/content-grade-gate.test.ts ^
  tests/batch10-payments.test.ts ^
  tests/admin-revenue.test.ts
```
**Result: 6 files / 46 tests PASS · 0 FAIL**

```text
node ../node_modules/vitest/vitest.mjs run tests/cashfree.test.ts tests/student-self-pay.test.ts
```
**Result: 2 files / 11 tests PASS · 0 FAIL**

```text
node --import tsx apps/mobile/services/session.test.ts
node --import tsx apps/mobile/services/subscription-entry.test.ts
node --import tsx apps/mobile/services/student-self-pay-routing.test.ts
```
**Result: all PASS / ok**

### Mapping to requested checklist

| # | Topic | Executed? | Result |
|---|-------|-----------|--------|
| 1 | Grade-specific plan mapping | Yes (`grade-purchase`, plans in dual-payment) | **PASS** |
| 2 | Grade-specific entitlement | Yes (`grade-access`, `grade-purchase`) | **PASS** |
| 3 | Grade 1–4 access restrictions | Yes (`grade-access`, `content-grade-gate`) | **PASS** |
| 4 | Subscription renewal | Yes (GP RTDN renew in `dual-payment`) | **PASS** |
| 5 | Expiry and grace | Yes (RTDN + expire grant) | **PASS** |
| 6 | Duplicate payment prevention | Yes (GP acknowledge once, webhook duplicate) | **PASS** |
| 7 | Webhook signature / replay | Yes (RTDN token 401; duplicate messageId) | **PASS** |
| 8 | Refund processing | Yes (`dual-payment` Razorpay/GP void) | **PASS** |
| 9 | Payment record retention | Yes (payment rows + admin revenue filter) | **PASS** |
| 10 | Receipt and tax data | Yes (`student-self-pay` receipt) | **PASS** (GST formal invoice **not** claimed) |
| 11 | Google Play product-to-grade | Yes (GP verify with `childId` → grade row) | **PASS** (mock) |
| 12 | Checkout success/fail/cancel | Yes (`batch10` cancel/fail; dual-payment success) | **PASS** (server); **device GP UI NOT VERIFIED** |

**Failed tests:** none in suites above.

---

## Release blockers (payment / Phase 6)

1. **Master Phase 6 incomplete** — P6-02, P6-07, P6-08 still open; P6-04 needs device confirm.  
2. **Google Play live path** — products, billing flag, device IAP not verified.  
3. **Provider enablement** — live keys / webhooks need owner approval (do not enable casually).  
4. **Legacy entitlement migration** — runtime cutoff only; no batch migration.

---

## Confirmation — no unsafe actions

- No application source modifications.  
- No master tracker modifications.  
- No pricing/plan changes, payment transactions, Play Console edits.  
- No DB writes/migrations/seeds; no deploy/API restart; no VC40 build/install.  
- No commit/push; no secrets exposed.  
- Created only: `docs/PHASE_6_SUBSCRIPTION_PAYMENT_AUDIT.md`.

**STOP** — awaiting owner review. No fixes or external actions without explicit approval.
