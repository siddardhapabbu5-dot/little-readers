# Level-1 / Grade-1 — Defect Register

**Date (UTC):** 2026-11-18  
**Audit:** Read-only production acceptance  
**Status key:** OPEN · ACCEPTED RISK · BLOCKED VERIFICATION  

No production fixes applied in this audit.

---

## Defects

### D-L1-001 — No stored audio for Grade-1 vocabulary
| Field | Value |
|-------|--------|
| Severity | **P1** (product honesty / quality) → closed as accepted design |
| Status | **ACCEPTED** (2026-11-21) — Android on-device TTS is the approved Grade 1 voice solution |
| Area | Content / Speak-Listen |
| Finding | Grade-1 does not ship a recorded MP3 library. Listen / learning pronunciation uses **`expo-speech`** (`speakWord` / kid profile). Optional recorded-`audioUrl` path remains in client for a **future** phase if needed. |
| Decision | Paid AI / studio MP3 generation is **not required** for current children’s learning requirements. **Do not** generate or upload 750 MP3 files for this release. |
| Impact | Pronunciation quality depends on the device English voice pack; disclose TTS (not studio audio) in parent/store copy as needed (`LEVEL1_TTS_DISCLOSURE.md`). |
| Evidence | Owner approval 2026-11-21; `speech.ts` KID rate 0.78 / pitch 1.35; `play.tsx` + `word-audio` TTS path; prior VC37/VC39 Listen Play TTS on S24; inventory 750 speakable words |
| Future note | Recorded audio may be introduced later under a separate approved content release without removing TTS fallback. |

---

### D-L1-002 — Android device acceptance not completed in this audit
| Field | Value |
|-------|--------|
| Severity | **P1** (release gate) |
| Status | **CLOSED (device suite)** — VC27 staging LAN APK on SM-S921B; **32 PASS / 0 FAIL / 0 BLOCKED / 1 WAIVED (AD-30)** (2026-11-19) |
| Area | Android |
| Finding | Owner-approved staging LAN APK (`LearnWise-1.0.0-vc27-staging-lan.apk`, SHA `FAF5190F…FFEAA`) installed with `-r` (no clear). Local staging API `:4100` + dedicated parent/child closed AD-06/07/13/14/19/23/28/32/33. **AD-30 WAIVED** — no Clumsy/mitmproxy/approved shaper. |
| Impact | Android Grade-1 physical acceptance complete except slow-network waiver + residual TTS client sign-off (D-L1-001). |
| Evidence | `LEVEL1_ANDROID_DEVICE_ACCEPTANCE.md`; `LEVEL1_ANDROID_BLOCKED_TEST_COMPLETION_REPORT.md`; `exports/android-device-acceptance-2026-11-19/` |
| Suggested fix (not executed) | Optional: approve Clumsy/mitmproxy and re-run AD-30 only. |

---

### D-L1-003 — Live payment / expiry / admin mutate paths not verified
| Field | Value |
|-------|--------|
| Severity | **P2** |
| Status | **CLOSED (staging scope)** — local sandbox/staging executed 2026-11-18; production still untouched |
| Area | Subscription / Admin |
| Finding | Originally blocked by read-only rules. Controlled local run completed: Razorpay stub + `rzp_test_`; admin throwaway `qa_handover_*`. |
| Impact | Residual risk reduced for Level-1 payment/admin gates; production live-key purchase still not exercised (by design). |
| Evidence | `LEVEL1_PAYMENT_ACCEPTANCE.md`, `LEVEL1_ADMIN_ACCEPTANCE.md`, `LEVEL1_FINAL_ACCEPTANCE_EXECUTION_REPORT.md` |
| Suggested fix (not executed) | Optional live Razorpay test parent on non-prod only if client requires UI checkout evidence beyond stubs. |

### PAY-DEF-01 — Dual-payment second child create returns 400
| Field | Value |
|-------|--------|
| Severity | **P2** |
| Status | **CLOSED** (2026-11-21) — test payload missing `level`; fixed with `level: "LEVEL_1"` only |
| Area | Dual payment / seats (test drift) |
| Finding | `tests/dual-payment.test.ts` entitlement/seats case failed: `POST /api/children` → 400 (expected 201). Root cause: `mk` omitted required `level`/`levelId`. |
| Impact | Was residual only; Razorpay gates already PASS. |
| Evidence | `dual-payment.test.ts` **12/12 PASS** after payload fix; see `docs/LEARNWISE_PAY_DEF_01_ROOT_CAUSE_REVIEW.md` |
| Fix | Test-only; no payment/seat/plan code or production data changes. |

---

## Non-defects / cleared items

| Item | Notes |
|------|--------|
| Missing categories | Cleared — 10/10 present |
| Word count shortfall | Cleared — 750/750 |
| Duplicate words | Cleared — 0 |
| Broken image sample | Cleared — 60/60 OK |
| Level-1 unpublished | Cleared — published |
| Login auth outage | Cleared — owner admin/parent PASS post login-only deploy |

---

## Priority summary

| Priority | Count | Notes |
|----------|------:|-------|
| P0 | 0 | |
| P1 | 0 open | D-L1-001 **ACCEPTED** (Android TTS); D-L1-002 closed; AD-30 waived |
| P2 | 1 open + 1 waived note | PAY-DEF-01 open; AD-30 slow-network waived |

**No P0 content-integrity defects** found for Grade-1 vocabulary completeness or image availability.
