# LEARN WISE — Group A Final Pre-VC40 Test Evidence

| Field | Value |
|-------|--------|
| **Date** | 2026-11-22 |
| **Mode** | READ-ONLY re-run |
| **Source changes** | None |
| **Deploy / APK / DB** | None |

---

## Commands executed

### Mobile (repo root)

```text
node --import tsx apps/mobile/services/<suite>.test.ts
```

Suites: `student-home-stats`, `challenge-world-visibility`, `session`, `login-intent`, `student-rewards-session`, `accessibility-ui`, `tv-grade-theme`, `grade-home`, `layout`, `avatar-auth`, `auth-errors`, `speech-tts-policy`, `word-audio`

**Result:** **13/13 PASS** · **0 FAIL** · **0 skipped**  
Artifact: `exports/_group_a_final_mobile_results.json`

| Suite | Exit | Last line |
|-------|-----:|-----------|
| student-home-stats.test.ts | 0 | ok |
| challenge-world-visibility.test.ts | 0 | ok |
| session.test.ts | 0 | ok |
| login-intent.test.ts | 0 | ok |
| student-rewards-session.test.ts | 0 | ok |
| accessibility-ui.test.ts | 0 | ok |
| tv-grade-theme.test.ts | 0 | ok |
| grade-home.test.ts | 0 | ok |
| layout.test.ts | 0 | ok |
| avatar-auth.test.ts | 0 | PASS |
| auth-errors.test.ts | 0 | OK |
| speech-tts-policy.test.ts | 0 | ok |
| word-audio.test.ts | 0 | ok |

### Backend Vitest (`server/`)

```text
node ../node_modules/vitest/vitest.mjs run ^
  tests/student-learning-jwt.test.ts ^
  tests/phase2-auth-session-pending.test.ts ^
  tests/grade-access.test.ts ^
  tests/content-grade-gate.test.ts ^
  tests/auth.test.ts ^
  tests/parent-gate-pin.test.ts ^
  tests/server-side-scoring.test.ts ^
  tests/attempt-scoring.test.ts ^
  tests/tv-pairing.test.ts ^
  tests/learning-play.test.ts
```

**Result:** Test Files **10 passed** · Tests **80 passed** · **0 failed** · **0 skipped**  
Log: `exports/_group_a_final_vitest_log.txt`

| File | Tests | Result |
|------|------:|--------|
| student-learning-jwt.test.ts | 13 | PASS |
| phase2-auth-session-pending.test.ts | 8 | PASS |
| grade-access.test.ts | 15 | PASS |
| content-grade-gate.test.ts | 5 | PASS |
| auth.test.ts | 8 | PASS |
| parent-gate-pin.test.ts | 2 | PASS |
| server-side-scoring.test.ts | 9 | PASS |
| attempt-scoring.test.ts | 5 | PASS |
| tv-pairing.test.ts | 9 | PASS |
| learning-play.test.ts | 6 | PASS |

### Combined

| Layer | Executed | PASS | FAIL | Skipped |
|-------|--------:|-----:|-----:|--------:|
| Mobile unit | 13 | 13 | 0 | 0 |
| Backend INT/unit | 80 | 80 | 0 | 0 |
| **Total** | **93** | **93** | **0** | **0** |

### Not executed (by design)

| Item | Why |
|------|-----|
| Staging S0–S8 | Option A deploy **NOT EXECUTED** (dirty worktree sibling load risk) |
| Device / TalkBack / tablet / TV hardware | Requires VC40 + hardware |
| ANR / network fault | No local harness |
| Production API probes | Restricted |

---

## Mapping: suites → checkpoints

| Suite | Supports |
|-------|----------|
| student-home-stats | Phase3-7, P5-04, SP6-06 |
| student-learning-jwt | Phase3-7/8/9, P5-05/06, SP6-06/07/13, P6-05 |
| challenge-world-visibility | Phase3-9, SP6-13, DEF-03 related |
| student-rewards-session | DEF-03, SP7-12 |
| session | SP6-12, P6-04, DEF-03 401 policy |
| login-intent | SP6-11, DEF-02 |
| phase2-auth-session-pending | DEF-01, SP6-10 |
| grade-home / grade-access / content-grade-gate | T-UI-01, P6 grade locks |
| accessibility-ui | T-UI-02 |
| layout | T-UI-03 |
| tv-grade-theme / tv-pairing | T-UI-04 |
| parent-gate-pin / auth | Parent PIN / Email+Password local |
| attempt-scoring / server-side-scoring / learning-play | Scoring support (T-SEC-07 adjacent) |
