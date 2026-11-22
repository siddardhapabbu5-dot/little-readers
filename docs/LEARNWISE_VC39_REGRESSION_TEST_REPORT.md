# Learn Wise VC39 — Regression Test Report

**Date:** 2026-11-21 (IST)  
**Baseline:** `docs/LEARNWISE_VC39_SAMSUNG_S24_STUDENT_UI_NAVIGATION_VERIFICATION.md`  
**Readiness:** `docs/LEARNWISE_VC39_QA_DEPLOYMENT_READINESS.md`

---

## Verdict

**Automated regression for this fix set: PASS.**  
**On-device VC39 Student UI/nav baseline: PASS (prior — not re-run).**  
**Production API / QA APK deltas: NOT EXECUTED** (awaiting approval).

---

## Executed results

### Mobile unit

| Test | Result |
|------|--------|
| Student login/session policy (`session.test.ts`) | **PASS** |
| Home Stars/Words aggregation (`student-home-stats.test.ts`) | **PASS** |
| Student Rewards / CW navigation gates (`challenge-world-visibility.test.ts`) | **PASS** |
| Avatar / self-pay routing / subscription-entry / auth-errors | **PASS** |

### Server

| Test | Result |
|------|--------|
| Student lessons / certificates / level-1 JWT (`student-learning-jwt.test.ts`) | **10/10 PASS** |
| Student resume/401 policy (session unit + student JWT invalid bearer) | **PASS** |
| Parent Email+Password (`auth.test.ts` login cases) | **8/8 PASS** |
| Parent PIN (`parent-gate-pin.test.ts`) | **2/2 PASS** |
| Grade restrictions (`grade-access` + `content-grade-gate`) | **PASS** (included in **32/32** combined run) |
| Payment suite (`dual-payment.test.ts`) | **12/12 PASS** |

---

## Not executed

| Area | Status |
|------|--------|
| Samsung S24 full VC39 board re-run | Skipped — baseline PASS |
| QA APK Home stats / CW / resume device deltas | Not built |
| Live production Student lessons after deploy | Not deployed |
| Manual Parent Email+Password / PIN on phone | Automated only |
| Entire monorepo Vitest | Targeted suites only |

---

## Confirmed vs risks

| Class | Items |
|-------|--------|
| FIXED + automated evidence | E-VC39-01…10, PAY-DEF-01, CW Rewards residual |
| Pending device/API | Deploy + APK deltas |
| Risks | Student daily goal today count; full achievements API |

---

## Protections

Parent Email+Password / PIN workflows, Grade 1 content, Grades 2–4 locks, payment prices/plans, production DB, deploy, APK publish, commit/push — **not disturbed** beyond test-only PAY-DEF-01 payload.
