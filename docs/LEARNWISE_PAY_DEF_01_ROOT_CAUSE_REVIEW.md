# Learn Wise — PAY-DEF-01 Root Cause Review

**Date:** 2026-11-21 (IST)  
**Status:** **FIXED** (test payload only — 2026-11-21)  
**Severity:** P2  
**Restrictions observed:** No payment code changes, no production database changes, no seat grants, no subscription plan/price edits.

---

## Summary

PAY-DEF-01 is **not** a live Cashfree/Razorpay/Google Play pricing or checkout-config defect.  
The failing dual-payment Vitest case creates children **without a Learn Wise grade/level**, which the current `createChildSchema` rejects with **HTTP 400**. Seat capacity logic is never reached for those requests.

---

## Reproduction steps (local test only)

1. Ensure `DATABASE_URL` is set and run:
   ```bash
   cd server
   npx vitest run tests/dual-payment.test.ts -t "shares one entitlement"
   ```
2. Failing assertion lives in `server/tests/dual-payment.test.ts` (~474–507), helper `mk`:
   ```ts
   const res = await request(app).post("/api/children")
     .set("Authorization", `Bearer ${gp.token}`)
     .send({ displayName: name, birthDate: "15/03/2021" }); // no level / levelId
   expect(res.status).toBe(201);
   ```
3. Contrast with the suite’s working helper `addChild` (~107–113), which **does** send `level: "LEVEL_1"` and expects 201.

**Expected (test author intent):** Three children created (201); seats assigned up to plan capacity; third may be unseated (`hasLearningSeat: false`) but still created.

**Actual:** First `mk()` call returns **400** (validation / `LEVEL_REQUIRED` path). Suite reports AssertionError expecting 201.

Historical wording (“second child”) in `LEVEL1_PAYMENT_ACCEPTANCE.md` / `LEVEL1_DEFECT_REGISTER.md` reflects an earlier report of the same case; with today’s schema, **the first `mk()` child fails** because level is omitted.

---

## Root cause

| Layer | Behaviour |
|-------|-----------|
| Validation | `packages/validation/src/index.ts` `createChildSchema` requires `levelId` **or** `level` (`superRefine`: “Choose a Learn Wise grade (level)”). |
| Service | `createChild` → `resolveLevelAndAgeGroupForCreate` throws `AppError(..., 400, { code: "LEVEL_REQUIRED" })` if both missing. |
| Seats | `tryAssignLearningSeat` returns `false` when capacity exhausted — it does **not** return 400 on create. Child create with seats full is still **201** with `hasLearningSeat: false`. |

Therefore PAY-DEF-01 is **test payload drift** against mandatory grade selection, not a dual-provider entitlement or capacity bug.

---

## Affected records / surfaces

| Item | Impact |
|------|--------|
| Production Parent/Student payments | **None identified** from this defect alone |
| Production child rows | **None** — failure is in automated sandbox Vitest |
| Google Play ↔ Razorpay cross-entitlement checks in the same test | Not reached after create fails |
| Product rule “Parent must choose Grade” | Working as designed |

No production child, payment, or subscription IDs are implicated.

---

## Proposed safe correction (requires separate approval)

**Preferred (test-only, no payment behaviour change):**

1. Update `mk` in `dual-payment.test.ts` to send `level: "LEVEL_1"` (same as `addChild`).
2. Keep assertions:
   - All three creates → **201**
   - `hasLearningSeat` count = `min(3, capacity)`
   - Expiry still clears eligibility / capacity without deleting children
3. Re-run `npx vitest run tests/dual-payment.test.ts` locally.
4. Do **not** change `createChildSchema`, seat capacity formulas, plan `includedSeats`, prices, or production data.

**Not recommended without product decision:**

- Softening create-child to allow missing level (would weaken Grade 1–4 picker rules).
- Changing payment verify / RTDN / seat capacity to “fix” a test that never reaches seats.

---

## Disposition options for owner

| Option | Meaning |
|--------|---------|
| **Fix test** | Approve the one-line (level) test payload update above |
| **Waive** | Accept residual P2; Level-1 Razorpay 10-gate remains PASS |
| **Defer** | Leave OPEN until next payment QA cycle |

---

## Correction applied (approved scope: test only)

- `server/tests/dual-payment.test.ts` — `mk` now sends `level: "LEVEL_1"` (same as `addChild`).
- Evidence: `npx vitest run tests/dual-payment.test.ts` → **12/12 PASS**, including “shares one entitlement…”.

## What was not done

- No payment service edits  
- No schema/plan/price edits  
- No production DB mutations  
- No deploy / APK / commit  

---

## Evidence references

- `docs/LEVEL1_DEFECT_REGISTER.md` — historical OPEN note  
- `docs/LEVEL1_PAYMENT_ACCEPTANCE.md` — historical 11 pass / 1 fail  
- `server/tests/dual-payment.test.ts` — corrected `mk` payload  
- `packages/validation/src/index.ts` — `createChildSchema` level requirement  
- `server/src/children/children.service.ts` — `LEVEL_REQUIRED` / seat assign returns boolean  
