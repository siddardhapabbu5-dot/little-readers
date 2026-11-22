# Learn Wise VC37 — Grade 1 Complete Learning Journey Audit

**Date:** 2026-11-21 (IST)  
**Device:** Samsung S24 (`SM_S921B` / `RZCX42381TM`)  
**APK:** existing install `com.littlereaders.app` · `versionCode` **37** · `versionName` 1.0.0  
**Student:** SIWIAINA (AINA) · active Grade 1 entitlement  
**Mode:** Audit only — no seat activation, payment, password reset, auth changes, content/DB edits, source changes, APK rebuild/install, or deploy.  
**Evidence:** `exports/vc37-g1-journey/`

---

## Results board

| # | Step | Result |
|---|------|--------|
| 1 | Open Grade 1 dashboard | **PASS** |
| 2 | Verify published categories | **PASS** (via Games → Match It picker; Learn tab **BLOCKED**) |
| 3 | Open a published topic | **PASS** (Animals via Home → Continue Learning) |
| 4 | Verify images and audio | **PASS** |
| 5 | Test Listen functionality | **PASS** |
| 6 | Test Speak functionality | **NOT VERIFIED** on-device (topic Speak UI not reached); TTS replay in Listen/Letter **PASS** |
| 7 | “I said it!” is manual confirmation, not speech recognition | **PASS** (source); on-device control **NOT VERIFIED** |
| 8 | Test Understand activities | **PASS** (Listen MCQ + meaning clues) |
| 9 | Test Play activities | **PASS** (Listen/Letter play loop); Match It start **BLOCKED** (session cleared) |
| 10 | Complete the topic | **NOT VERIFIED** (full Animals 75 words not finished); multi-word session **PASS** |
| 11 | Verify completion status and progress | **PASS** (9/75 · 12% on Home) |
| 12 | Exit and resume the topic | **PASS** |
| 13 | Force-stop and reopen the app | **PASS** |
| 14 | Verify progress persistence | **PASS** (still 9/75 · 12% after restore) |

**Overall:** Learning journey on VC37 is largely workable from Home → Continue Learning. **Learn tab** (and Match It topic start) clears the Student session — blocking the normal category hub and topic Speak (“I said it!”) screen on this build.

---

## Environment

| Item | Value |
|------|--------|
| Package | `com.littlereaders.app` |
| versionCode / versionName | **37** / `1.0.0` |
| Account | SIWIAINA · Grade 1 entitled |
| Restrictions | All complied (no payment/seat/password/auth/content/code/APK/deploy) |

---

## 1. Grade 1 dashboard — PASS

After Student login, Home showed:

- `Hi, AINA!`
- `Grade 1 · Let's learn something new!`
- Continue Learning · Animals

Screenshot: `07-after-login.png`, `10-home.png`, `26-home-progress.png`

---

## 2. Published categories — PASS (with Learn BLOCKED)

**Working path — Games → Match It — choose your words** (`34-match-categories.png` / `35-match-play.png`):

Published topics listed (Animals unlocked; others locked pending earlier Learn completion):

- Animals (unlocked)
- Fruits and Vegetables
- Colors and Shapes
- Body Parts
- School and Classroom
- Household Objects
- Food and Drinks
- Nature and Environment
- Action Words (Verbs)
- Family and People

Copy shown: “Finish earlier topics in Learn to unlock more.”

**Blocked path — Learn / All topics:** Navigating to Learn (Home “All topics” → `/(tabs)/learn`) immediately returned to Login (“Session expired”).  
Likely cause (code observation only; no fix applied): Learn calls `POST /devices/register`, which is Parent/Admin-only on the API; Student JWT gets **401**, and the client unauthorized handler clears the session.

---

## 3. Open published topic — PASS

Home → **▶ Continue Learning** opened Animals Listen/Spell play (`11-continue-or-activity.png`):

- Title: Animals  
- Mode: `1/5 · Listen`  
- Prompt: “Listen, then tap the right picture!”

---

## 4. Images and audio — PASS

| Check | Evidence |
|-------|----------|
| Picture choices | Emoji/image tiles A–D on Listen (`11-continue-or-activity.png`, `19-after-answers.png`) |
| Illustrations | e.g. horse image on Letter round (`25-journey-state.png`) |
| Audio control | `Play the word` / `🔊 Play` content-desc; Clue available |
| Replay | Play control present on Listen and Letter rounds |

Audio was exercised by tapping Play before answers (device TTS; no waveform capture).

---

## 5. Listen — PASS

Listen MCQ flow verified:

1. Play word audio  
2. Optional Clue (meaning tip, e.g. “an animal that flies”)  
3. Tap Answer A–D  
4. Feedback: “🎉 Great job! ⭐⭐ +5” + **Next**

Progressed through multiple Listen items (Bird, Fish, Cow, Pig, Sheep, Goat, Horse, …). Stars in-session rose (e.g. 0 → 53).

Screenshots: `11-continue-or-activity.png`, `19-after-answers.png`, `23-*.png`

---

## 6. Speak — NOT VERIFIED (on-device topic UI)

| Aspect | Result |
|--------|--------|
| In-play TTS (app speaks the word/letter) | **PASS** (Play control on Listen/Letter) |
| Student Speak / “Say it” topic hub | **NOT VERIFIED** — that UI is on `topic/[id]`; Learn hub logout blocked reaching it from the normal topics list |

No on-device speech-recognition UI was observed in the Listen/Letter play path.

---

## 7. “I said it!” manual confirmation — PASS (source) / NOT VERIFIED (UI)

VC37 source `apps/mobile/app/topic/[id].tsx`:

- “🗣️ I said it!” / “🗣️ Say it” only call local `setSaid(...)`  
- No `SpeechRecognition` / voice-input API  
- Hint: “Listen, then say it out loud yourself.”

On-device confirmation of that button was **not** reached (Learn/session issue).  
**Verdict for product intent:** **PASS** (manual). **On-device control:** **NOT VERIFIED**.

---

## 8. Understand activities — PASS

Understood as Listen comprehension (hear → pick picture), with meaning clues:

- Examples: “an animal that flies”, “an animal that swims”, “a farm animal that gives milk”, “a pink farm animal”, “a woolly farm animal”, “a farm animal with horns”, “an animal people ride”

This is the Understand path exercised on-device.

---

## 9. Play activities — PASS (Listen/Letter) / Match It BLOCKED

**PASS — category play loop (`/play`):**

- Listen rounds  
- Letter rounds (“Tap the first letter”, e.g. B/F/C/P/S/G/H)  
- Optional “Spell with a grown-up →” shown (not fully exercised; no payment/auth change)

**BLOCKED — Games → Match It → Animals:** Selecting Animals from Match It returned to Login (same Student-session clear pattern). Games landing itself was OK (`30-games.png`).

---

## 10. Complete the topic — NOT VERIFIED (full topic)

| Scope | Result |
|-------|--------|
| Full Animals topic (75 words) | **NOT VERIFIED** — not finished in this audit |
| Multi-word Listen/Letter session | **PASS** — many words practised; score advanced |

No end-of-topic “topic completed” / RESULTS trophy screen was captured before exiting to Home.

---

## 11. Completion status and progress — PASS

After practice, Home Continue Learning card:

| Metric | Before (start of audit) | After practice |
|--------|-------------------------|----------------|
| Animals words | 0/75 (earlier) | **9/75 words learned** |
| Percent | 0% | **12% done** |

Screenshot: `26-home-progress.png`

Note: Home header Stars/Points/Words counters still showed **0** while topic progress showed 9/75 — recorded as an observation only (no fix).

---

## 12. Exit and resume — PASS

Left play via Home, then **▶ Continue Learning** again:

- Re-entered Animals play (`RESUME_IN_PLAY=True`)  
- Screenshot: `27-resume-topic.png`

---

## 13–14. Force-stop / reopen / persistence — PASS

| Step | Result |
|------|--------|
| `am force-stop com.littlereaders.app` | OK |
| Relaunch | Session restored as AINA (no Login) |
| Animals progress | Still **9/75** · **12% done** |

Screenshot: `29-after-forcestop.png`

---

## Blocking / notable issues (no fixes applied)

1. **Learn tab / All topics clears Student session** → Login. Blocks published-category hub and topic Speak (“I said it!”) path for SIWIAINA on VC37. Suspected: Student JWT → `POST /devices/register` (Parent-only) → 401 → client session clear.  
2. **Match It → open Animals** also cleared session once during this run.  
3. **Full topic completion** (75/75) not audited.  
4. Brief **incoming phone call** interrupted early automation; ended and continued.

---

## Evidence index

| File | Content |
|------|---------|
| `exports/vc37-g1-journey/07-after-login.png` | Grade 1 Home |
| `exports/vc37-g1-journey/11-continue-or-activity.png` | Animals Listen start |
| `exports/vc37-g1-journey/19-after-answers.png` | Listen + images + Clue |
| `exports/vc37-g1-journey/25-journey-state.png` | Letter/Play + horse image |
| `exports/vc37-g1-journey/26-home-progress.png` | 9/75 · 12% |
| `exports/vc37-g1-journey/27-resume-topic.png` | Resume after exit |
| `exports/vc37-g1-journey/29-after-forcestop.png` | Progress after force-stop |
| `exports/vc37-g1-journey/30-games.png` | Game Zone |
| `exports/vc37-g1-journey/34-match-categories.png` | Published categories (locked/unlocked) |
| `exports/vc37-g1-journey/35-match-play.png` | Match It category grid |

---

## Final verdict

**Partial PASS** for the Grade 1 learning journey on VC37 with SIWIAINA: dashboard, Listen/Understand/Letter play, images/audio, progress, resume, and persistence all verified.  

**Gaps:** Learn hub session logout; topic Speak / “I said it!” UI not exercised on device; full topic completion not reached; Match It topic entry unstable for Student session.

No code, content, payment, seat, password, auth, APK, or deploy changes were made.
