# LEARN WISE — Final 100% Completion Program  
## Pending-Point Execution Plan

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Authority** | `LEARNWISE_7_PHASE_MASTER_TRACKER.md` — preserve all IDs |
| **Rule** | COMPLETE only with correct-environment evidence. Audit ≠ implementation. Staging ≠ production. Prod API ≠ public Android release. |
| **Staging API** | Isolated Option A `http://192.168.1.20:4101/api` |
| **QA device** | Samsung S24 `RZCX42381TM` |
| **QA APKs** | VC40 (vc40) · VC41 DEF-02 (vc41) — staging LAN |

---

## 0. Execution rules

| Do now (no approval) | STOP — explicit owner approval |
|----------------------|--------------------------------|
| Local Vitest / mobile unit | Production Hostinger deploy / restart |
| Staging `:4101` smoke | Production DB migrate / seed / content |
| S24 staging APK tests | Production AAB build |
| Doc reconcile to existing evidence | Play Console upload / public distribution |
| Root-cause fixes + staging rebuild | Live payment keys |
| P5-12 / P7-11 **prep packages** | Git commit / push |

---

## 1. Already COMPLETE (do not reopen)

| Bucket | IDs | Env |
|--------|-----|-----|
| Phase 1 install board | 1–7 | S24 / closed |
| Phase 2 Auth/Session | 1–9 | Local + VC39 |
| P1-01…04, 06, 08…10 | Login matrix | S24 / Vitest |
| P2-01…07 | Nav | VC39 S24 |
| P5-01…03, 07…11 | Backend | Local + `:4101` |
| P7-01…06, 09…10 | Device/release staging | VC40 S24 + `:4101` |
| DEF-01, DEF-02, DEF-03 | Defects | VC40 / VC41 S24 **COMPLETE** |
| Phase3 board 1–6, 10 | Visual | VC39 |
| Phase3-7/8/9 device | Home / Rewards / CW | VC40 `RESULTS.json` (doc lag) |

---

## 2. Stage 1 — Close Phase 1–7 QA (safe)

### 2.A Doc reconciliation (immediate)

Promote to COMPLETE/PASS where S24 evidence already exists; preserve IDs:

| ID | Current (stale) | Target | Evidence |
|----|-----------------|--------|----------|
| Phase3-7 / 8 / 9 | PENDING | COMPLETE | D-S24-01/02/03 |
| P5-04…06 device | PARTIAL (old audit) | PASS | D-S24-01/02 |
| SP6-06…07, 11…13 | PARTIAL | COMPLETE (device) | VC40/VC41 |
| P6-02 | OPEN | PASS | D-ANR-01 |
| P2-10 | OPEN | PASS | D-S24-07 |
| VC40 tracker §4A | PENDING | PASS where evidenced | RESULTS.json |

### 2.B S24 staging — execute remaining

| Priority | ID | Action | APK |
|---------:|----|--------|-----|
| 1 | **P7-07 / P1-07 / D-S24-20** | Full Parent Email+Password login | VC41 preferred |
| 2 | **P7-08 / D-S24-21** | Parent PIN smoke (create/reject/accept) — no product change | VC41 |
| 3 | **P3-07** | One Grade-1 topic to completion | VC41 |
| 4 | **P3-05** | Speak path if exposed | VC41 |
| 5 | **P3-08 / P3-09 / P3-10** | Continue Learning · reopen · Rewards after play | VC41 |
| 6 | **D-S24-10 / 12 / 22 / 23 / 24 / 25** | No-crash note · TTS · grades · permissions · privacy · payment UI (no charge) | VC41 |
| 7 | **P6-03 / D-NET-01** | Upgrade PASS_LIGHT → full network scenarios | VC41 |
| 8 | **T-UI-02 / D-A11Y** | TalkBack + contrast | VC41 |
| 9 | **T-UI-01 / D-G4-01** | Four-grade Home if entitled fixture | VC41 |
| 10 | **T-UI-03 / T-UI-04** | Tablet / TV — run or **BLOCKED (HW)** | HW |
| 11 | **P1-05** | Forgot-password on **staging** demo only | staging |
| 12 | **SP5-5 / SP5-6** | Grade-1 category sweep + Listen spot | VC41 |

### 2.C Local regression (before any rebuild)

- Server: `student-learning-jwt`, `grade-access`, `dual-payment`, `phase2-auth-session-pending`, related.
- Mobile: `login-intent`, `student-rewards-session`, session units.
- Rebuild VC42+ **only if** Stage 1 finds a code defect requiring a new bake.

### 2.D Auth / content safety checks (every S24 session)

- Parent Email+Password / PIN options unchanged.
- Admin login path undisturbed.
- Grades 2–4 remain locked without entitlement.
- No production content writes.

---

## 3. Stage 2 — P5-12 (production backend)

**Status now:** PENDING. Audit ready. **STOP before any Hostinger change.**

### Prep package (safe to draft now)

1. Exact change list (learning.routes Student helpers vs currently running prod).  
2. Backup plan (`pg_dump` / Hostinger snapshot + checksum).  
3. Rollback plan (prior API artifact + DB restore if needed).  
4. Risk assessment (auth, G1 progress, payments off).  
5. Authenticated smoke script (Student / Parent / Admin — QA accounts only).

### After approval only

| Gap | Action |
|-----|--------|
| Live Hostinger env | Verify `NODE_ENV`, no `ALLOW_DEMO` / `OTP_DEV_MODE` |
| Schema compare | `prisma migrate status` / diff |
| Deploy helpers | Ship Student `progressOverviewAccess` |
| Auth smoke | Progress + Rewards + foreign 403 |
| G1–4 entitlement | Prod lock confirm |
| Backup drill | Restore test on copy or documented restore |
| Logging | Ops spot-check |

---

## 4. Stage 3 — P7-11 (production Android)

**Status now:** PENDING. **Depends on P5-12.** **STOP before AAB / Play.**

### Prep package (safe to draft now)

1. Target `versionCode` / `versionName`.  
2. EAS production profile checklist (API URL, demo off, AAB).  
3. Signing verification steps.  
4. Internal-track → S24 prod-binary regression plan (auth, grades, DEF-01/02/03, Parent PIN).  
5. Play Console forms checklist (Data safety, Families, rating, billing policy).

### After approval only

Build AAB → internal distribute → S24 prod regression → policy close → staged public release.

---

## 5. Deliverables (end state)

| File | Update |
|------|--------|
| `LEARNWISE_7_PHASE_MASTER_TRACKER.md` | Status + evidence per ID |
| `LEARNWISE_DEFECT_REGISTER_DEF01_DEF02_DEF03.md` | Keep COMPLETE; note prod RC pending under P7-11 |
| `VC40_COMPLETE_DEVICE_TEST_MATRIX.md` | Preserve name/IDs; fill PASS/FAIL |
| `P5-12_…` / `P7-11_…` / `PRODUCTION_READINESS_MASTER_SUMMARY.md` | Reflect Stage 2/3 progress |
| **New:** `docs/FINAL_100_PERCENT_COMPLETION_REPORT.md` | Counts + remaining + evidence index |

---

## 6. This session — start order

1. ~~Write this plan~~  
2. Reconcile stale COMPLETE rows from existing S24 evidence.  
3. Verify `:4101` health + S24 ADB + installed APK.  
4. Local unit regression.  
5. Execute Stage 1.B device matrix (Parent login/PIN first).  
6. Draft P5-12 / P7-11 approval packages.  
7. **STOP** at production gates; request explicit approval.

**100% is not claimed until every required point passes in its correct environment.**
