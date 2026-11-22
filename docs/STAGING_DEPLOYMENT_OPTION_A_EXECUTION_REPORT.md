# LEARN WISE — Staging Deployment Option A Execution Report

| Field | Value |
|-------|--------|
| **Timestamp** | 2026-11-22 07:57 IST (approx; backup folder stamp `20261122-075712`) |
| **Authorized scope** | Option A — minimal — `learning.routes.ts` only |
| **Final status** | **NOT EXECUTED** |
| **Reason** | Safeguard stop: cannot restart staging API without loading **unapproved** dirty/untracked server modules from the same worktree |

---

## Exact target

| Item | Value | Verified |
|------|--------|----------|
| API | `http://127.0.0.1:4100/api` | Yes (local staging) |
| Phone LAN | `http://192.168.1.20:4100/api` | Documented; not used this pass |
| Service | `little-readers-api` | Health body `service":"little-readers-api"` |
| Production / EAS | **Not targeted** | Isolation gates local `:5437` + `PORT=4100` |

---

## Branch and HEAD

| Item | Expected | Actual | Match |
|------|----------|--------|-------|
| Branch | `feature/student-id-login` | `feature/student-id-login` | **Yes** |
| HEAD | `0d1cac609b1b46d54e6b989b3c3442d4605a3a38` | `0d1cac609b1b46d54e6b989b3c3442d4605a3a38` | **Yes** |

---

## Exact file and hashes

| Artifact | SHA-256 |
|----------|---------|
| **Proposed on-disk** `server/src/learning/learning.routes.ts` | `0C7913BC8081C1299FF7BA4F15597F2038B4BC1C65D47EB50CAD9FFAA8A3070D` |
| **Backup copy** (same content) | `0C7913BC8081C1299FF7BA4F15597F2038B4BC1C65D47EB50CAD9FFAA8A3070D` |
| **HEAD version** (rollback source) `learning.routes.HEAD_0d1cac6.ts` | `34AE4F577DB9F13BF1D8F24F54162BBA0A31FDB870EA64A6CD3C3758A5A93702` |
| **Git blob** `HEAD:server/src/learning/learning.routes.ts` | `fc1e9154f011312be5ce9523e0f8ab5cd7a931d2` (git object id; differs from content SHA-256) |

**Diff vs HEAD (authorized file only):** `66 insertions(+), 15 deletions(-)` — `progressOverviewAccess`, Student `actor*` helpers; history/weak-words remain `progressReadRoles`.

**Overlay content check:** No payment / student-pay / email / TV symbols introduced inside `learning.routes.ts` diff.

---

## Worktree overlay review

| Check | Result |
|-------|--------|
| Authorized file dirty vs HEAD | **Yes** — expected Option A overlay |
| Overlay limited to Student progress/actor helpers | **Yes** |
| Unrelated changes **inside** `learning.routes.ts` | **None found** |
| Other dirty server files present on disk | **Yes** — block restart (see below) |

### Unapproved files that would load on `npm run dev` restart

| Path | Status |
|------|--------|
| `server/src/payments/payment.service.ts` | **M** (excluded) |
| `server/src/payments/student-payment.routes.ts` | **??** (excluded) |
| `server/src/payments/student-payment.service.ts` | **??** (excluded) |
| `server/src/lib/email.ts` | **M** (excluded) |
| `server/src/tv/tv.routes.ts` | **M** (excluded) |
| `server/src/routes/index.ts` | **M** (excluded) |
| `server/src/student-auth/student-auth.*.ts` | **M** (excluded from Option A) |
| `server/src/learning/learning.service.ts` | **M** (excluded from Option A) |

**Safeguard 4–5:** Cannot confirm “excluded from deployment” if the process is restarted from this worktree — Node/tsx loads the full tree. Owner also forbade changing other source files (so temporary `git checkout` of siblings was not performed).

---

## Backup location and rollback command

| Item | Value |
|------|--------|
| **Backup dir** | `exports/_backup_learning_routes_optionA_20261122-075712/` |
| **Files** | `learning.routes.ts` (proposed), `learning.routes.ON_DISK_PROPOSED.ts`, `learning.routes.HEAD_0d1cac6.ts` |
| **Backup readable** | **Yes** (non-empty; hash matches on-disk proposed) |

**Rollback command (routes file only):**

```powershell
Copy-Item "C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\exports\_backup_learning_routes_optionA_20261122-075712\learning.routes.HEAD_0d1cac6.ts" `
  "C:\Users\harsh\OneDrive\Documents\Desktop\SIWI-login-auth-only\server\src\learning\learning.routes.ts" -Force
# Then restart little-readers-api on :4100 (only when a deploy restart is authorized)
```

Rollback was **not** applied (no deploy restart occurred).

---

## Service PID and health

| Moment | PID | Health |
|--------|-----|--------|
| **Before** (safeguard) | **47068** listening `:4100` | **200** `status=ok` |
| **After deploy restart** | **N/A** — restart **not performed** | Unchanged |

---

## S0–S8 smoke results

| ID | Test | Result | Evidence |
|----|------|--------|----------|
| S0 | Health | **NOT RUN** (post-deploy) | Pre-stop health 200 only |
| S1 | Student login | **NOT RUN** | Deploy stopped |
| S2 | Progress own + daily IST + achievements | **NOT RUN** | — |
| S3 | Progress foreign 403 | **NOT RUN** | — |
| S4 | Daily-challenge own | **NOT RUN** | — |
| S5 | History Student blocked | **NOT RUN** | — |
| S6 | Challenges overview blocked | **NOT RUN** | — |
| S7 | Parent + PIN | **NOT RUN** | — |
| S8 | Grade 2+ locked | **NOT RUN** | — |

---

## Database / migrations

| Check | Result |
|-------|--------|
| Prisma schema dirty | **No** |
| Migration/seed required for Option A | **No** |
| DB modified this pass | **No** |

---

## Explicit exclusions (honored — no restart)

- Production / `api.siwiapp.shop`
- EAS staging profile
- `payment.service.ts` / student-pay modules
- `email.ts` / TV routes / student-auth overlays (Option A)
- Mobile / VC40 APK
- Commit / push
- Secrets not printed

---

## Rollback result

**N/A** — deployment restart not executed; running process left as found (PID 47068).

---

## Final status

# **NOT EXECUTED**

### What completed
- Branch/HEAD verification  
- Overlay review of `learning.routes.ts`  
- Timestamped backup + hashes + readable rollback artifact  
- Isolation gates (local DB/port)  
- Pre-restart PID/health record  

### What did not run
- API restart  
- Post-deploy health  
- S0–S8  
- Any source edits beyond backup copies under `exports/`  

### Unblock options (owner choose one)

1. **Authorize temporary sibling revert** from HEAD for excluded server files for the restart window (then restore worktree) — conflicts with “do not change other source files” unless explicitly waived.  
2. **Authorize isolated run directory** (export HEAD server tree + overlay only `learning.routes.ts`, run `:4100` from that tree).  
3. **Expand approval** beyond Option A to include specific additional server files.  

Master / audit tracker IDs: **unchanged**.

**STOP** — awaiting owner direction; no VC40; no production.
