# Learn Wise — Student End-to-End Flow (from chat)

**App:** VC38 · `com.littlereaders.app` · versionCode **38**  
**API:** `https://api.siwiapp.shop/api`  
**Priority:** Student ID + password login first. Learning-nav fixes stay deferred where noted.

Use this as the live checklist for students (e.g. ANNA2014, SIWIAINA).

---

## Flow map

```text
1. Open Learn Wise (VC38)
        ↓
2. Student tab  ← always (never Parent/Admin for Student ID)
        ↓
3a. First login (temp password)          3b. Returning login (new password)
   Student ID + TEMP password               Student ID + NEW password
        ↓                                         ↓
4. Change password (forced if temp)              │
   Current = TEMP                                  │
   New / Confirm = NEW password                    │
        ↓                                          │
5. Auto: Student login (ID prefilled) ← VC38       │
   Enter NEW password → Log In                     │
        ↓←─────────────────────────────────────────┘
6. Branch by entitlement
   ├─ Paid / has seat → HOME (Hi, name! · Grade 1)
   └─ Unpaid Admin-created → SUBSCRIPTION (no Parent PIN)
        “Subscribe on the website” → siwiapp.shop/app
        (no Google Play student billing yet)
        ↓ Back to home
7. HOME (may show locked Grade until paid)
        ↓
8. Profile (Student ID · STUDENT · no Parent PIN)
        ↓
9. Learning (only if entitled): Home → Continue Learning
        ↓
10. Force-stop / reopen → session restores (Home or Subscription)
```

---

## Step-by-step

### 1–2. Open app → Student tab
- [ ] Open Learn Wise  
- [ ] Tap **Student** (purple). Do **not** use Parent or Admin for Student ID.

### 3a. First-time / temp password
- [ ] Student ID (e.g. `ANNA2014`)  
- [ ] Temporary password from Admin  
- [ ] **Log In**  
- [ ] App opens **Change password**

### 4. Change password
- [ ] **Current** = temporary password  
- [ ] **New** / **Confirm** = chosen password (8+ chars, letter + number)  
- [ ] **Update password**  
- [ ] VC38: lands on **Student** login with ID filled + “Password updated…”

### 3b / 5. Login with new password
- [ ] Student tab  
- [ ] Student ID + **new** password only  
- [ ] **Log In**  

**Status (chat):** New password login **WORKING**.

### 6. Entitlement branch
**If entitled (e.g. SIWIAINA with seat):**
- [ ] Home: `Hi, <name>!` · Grade 1 · Continue Learning  

**If unpaid (e.g. ANNA2014 without seat):**
- [ ] **Subscription** screen (Student self-pay — **no Parent PIN**)  
- [ ] Copy points to **siwiapp.shop/app** for payment  
- [ ] **Back to home** (learning stays locked until paid)  
- [ ] Do **not** take payment in this audit unless asked  

### 7. Home
- [ ] Greeting / dashboard visible after Back to home  
- [ ] No bounce to Login  

### 8. Profile
- [ ] Bottom tab **Profile** → name, Student ID, STUDENT  
- [ ] **No Parent PIN**  

### 9. Learning (only if entitled)
**Preferred (works):**
- [ ] Home → **Continue Learning** or topic card  
- [ ] Listen → pick picture → Next  

**Deferred (do not block login release):**
- [ ] Learn tab / All topics may clear Student session  
- [ ] Match It topic entry may be unstable  

### 10. Session restore
- [ ] Force-stop / reopen  
- [ ] Still logged in (Home **or** Subscription if unpaid route)  

---

## Role reminder

| Who | Role |
|-----|------|
| **Admin** | Create student + issue **temp** password only. Reset only if intentional. Does **not** complete Student password change. |
| **Student** | Change temp → new password; daily login with Student ID + new password; self-pay on website if unpaid. |
| **Parent** | Not used for Student ID login or Student password change. |

---

## Done vs remaining (this chat)

| Item | Status |
|------|--------|
| VC38 install on S24 | **Done** |
| Post-change → Student tab (not Parent) | **Done** (VC38) |
| Login with new password | **PASS** (ANNA2014) |
| Unpaid → Subscription (no PIN) | **PASS** — “Subscribe on the website”; PIN=false |
| Home after Back to home | **PASS** — `Hi, ANNA!` (Grade locked until paid) |
| Profile | **PASS** — ANNA / ANNA2014 / STUDENT; no PIN |
| Continue Learning | **N/A until paid** for ANNA2014; use SIWIAINA when entitled |
| Session restore | **PASS** (see device run `exports/vc38-student-flow/`) |
| Learn tab / Match It bugs | **Deferred** |
| Real payment / seat grant | **Out of scope** unless asked |
| Google Play upload | Not in this phase |

---

## Quick operator script (live phone)

1. Confirm versionCode **38**  
2. Student login with **new** password  
3. If Subscription → confirm no PIN → Back to home  
4. Profile → confirm Student ID  
5. If entitled → Continue Learning once  
6. Force-stop → reopen → still logged in  

Login + entitlement branch ready for classroom sideload of VC38.
