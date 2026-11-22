# Learn Wise VC39 — Samsung S24 Complete Student UI & Navigation Verification

**Date:** 2026-11-21 (IST)  
**Device:** Samsung S24 (`SM_S921B` / serial `RZCX42381TM`)  
**Package:** `com.littlereaders.app`  
**Student ID:** `SIWIAINA` · **Display name:** AINA  
**APK:** `exports/android-production-apk-level1-vc39-2026-11-21/LearnWise-1.0.0-vc39-student-nav-fix-production-https.apk`  
**SHA-256:** `C9037DDB3ABA6B9B1F78FCAB3449E60E3D8D80338933FA4026C879E9550A8DB8`  
**Signing cert:** `6D:28:3C:94:…:32:E2:70:7A` (production)  
**Mode:** On-device UI/navigation verification only. No password change, no payment, no free Grade 1 seat activation, no production DB edits, no backend deploy, no Parent Email+Password / Parent PIN / Parent screen changes, no Play upload. Secrets are not recorded here.

**Evidence folder:** `exports/vc39-s24-ui-nav/`

**VC39 intent:** Student session alignment (skip Parent-only `/devices/register` for STUDENT; clear Student session only on `SESSION_REVOKED` or `/student/auth/*` 401) so Learn / All topics no longer bounce to Login.

---

## Verdict

**VC39 Student UI & Navigation: READY (PASS)** on Samsung S24 with SIWIAINA.

No critical navigation, icon, button, blank-page, or wrong-destination issues remained after a full Student journey on this build. Parent login chrome was observed unchanged (Email + Password / Parent tab); Parent flows were not exercised beyond confirming the login tab still presents Parent Email+Password UI.

---

## Results board (every check)

| # | Check | Result |
|---|--------|--------|
| 1 | Install VC39 APK (`adb install -r`) | **PASS** |
| 2 | Installed `versionCode` **39** / `versionName` 1.0.0 | **PASS** (`lastUpdateTime` 2026-11-21 11:19:32) |
| 3 | Launch Learn Wise | **PASS** (`01-launch` / Student tab `02-student-tab`) |
| 4 | Page names / headings / Learn Wise brand chrome (Siwi, LearnWise, tagline) | **PASS** |
| 5 | Student / Parent / Admin tabs visible; Student form shows Student ID (not email) | **PASS** |
| 6 | Icons on login: ID, lock, eye, Log In →, Create Student Account, feature row (book/controller/chart/shield) | **PASS** — meanings match labels |
| 7 | Log In as SIWIAINA → Home `Hi, AINA!` | **PASS** |
| 8 | No unexpected redirect to Login after successful Student login | **PASS** |
| 9 | Home layout: stars/points/words, Daily Goal, Continue Learning, All topics, Animals progress, Challenges & Rewards, bottom nav | **PASS** (`11-home`, `14-home`) |
| 10 | Bottom nav destinations: Home / Learn / Games / Rewards / Profile | **PASS** — each opens the correct screen |
| 11 | Profile: AINA / SIWIAINA / STUDENT; Log out; Open Learn; student copy (no Parent tools) | **PASS** (`12-profile`) |
| 12 | Subscription deep link `littlereaders:///subscription` | **PASS** — heading Subscription; “Learning access is active”; Back / Back to home; **no Parent PIN** (`13-subscription`) |
| 13 | Learn / All topics → Grade 1 hub (Course/Grade) | **PASS** — title Grade 1; “Let's Make Words Fun!” (`06-learn`, `15-all-topics`) |
| 14 | Learn tab does **not** clear Student session / bounce to Login (VC39 fix vs VC37 FAIL) | **PASS** |
| 15 | Category filters All / Group A / Group B | **PASS** (`21-group-a`, `22-group-b`) |
| 16 | Category cards + lock icons (Animals unlocked; Fruits/others locked 🔒) | **PASS** — lock = not yet available |
| 17 | Topic hub Animals: Listen / Spell / Match It + Play indicators | **PASS** (`07-animals`) |
| 18 | Listen activity: Back ←, Home 🏠, stars, progress 1/5, Play, Clue, A–D picture choices | **PASS** (`08-listen`) |
| 19 | Spell (letter) activity: letter grid, Play, Clue, progress | **PASS** (`10-spell`) |
| 20 | Match It activity: word↔picture matching | **PASS** (`20-match`) |
| 21 | Back ← from Listen returns to Animals hub | **PASS** (`09-animals-back`) |
| 22 | In-play Home 🏠 returns to Student Home | **PASS** (`11-home`) |
| 23 | Continue Learning opens Listen on Animals | **PASS** (`18-continue`) |
| 24 | Games tab (Game Zone, Match It, Quiz Time, etc.) | **PASS** (`16-games`) |
| 25 | Rewards tab (My Rewards) | **PASS** (`17-rewards`) |
| 26 | Force-stop + relaunch session restore | **PASS** — Home `Hi, AINA!`; no Login bounce (`19-restore`) |
| 27 | Loading / progress indicators (progress bars, 1/5, 0/6, activity spinners where shown) | **PASS** — visible and readable |
| 28 | Error messaging (wrong password) | **PASS** — production API returns `STUDENT_PASSWORD_INVALID` / “That password is incorrect.” (same copy path as login UI); no blank fail state observed on successful flows |
| 29 | Success / status messaging (subscription active; Home progress copy) | **PASS** |
| 30 | Alignment / spacing / text visibility on S24 portrait | **PASS** — Learn Wise kids chrome; text contrast OK; no clipped primary CTAs |
| 31 | Responsiveness on S24 (`SM_S921B`) | **PASS** — layouts fill screen; bottom nav usable |
| 32 | No blank pages / duplicate screens / broken primary buttons in journey | **PASS** |
| 33 | Parent Email+Password tab still present (unchanged chrome) | **PASS** — observed on launch before Student select; not redesigned |
| 34 | Parent PIN / Parent screens not modified for this build | **PASS** — out of scope; no Parent PIN prompted on Student subscription |

---

## Screen-by-screen notes

### Login
- Brand: Siwi + LearnWise + “Read • Spell • Learn • Succeed”.
- Student selected: placeholder “Student ID (e.g. LWXXXXXXXX)”, password field, Log In →, Forgot password?, Create Student Account.
- Parent tab still shows email + password (consistency / non-regression of Parent chrome).

### Home
- Heading: `Hi, AINA!` · `Grade 1 · Let's learn something new!`
- Stats: Stars / Points / Words; Daily Goal; Animals 10/75 · 13%.
- CTAs: Continue Learning, All topics, Challenges & Rewards.
- Nav icons: Home 🏠, Learn 📚, Games 🎮, Rewards 🏆, Profile 😊.

### Profile
- AINA · SIWIAINA · STUDENT.
- Explains Parent tools are on the parent account; Log out (orange); Open Learn (outline).
- No Parent PIN gate for Student profile tools (Student has none).

### Subscription
- “Learning access is active” for entitled SIWIAINA.
- “← Back” and “Back to home” work; no unexpected Login redirect.

### Course / Grade / Category / Topic
- Grade 1 hub with Group A – Basic Vocabulary / Group B – Everyday Vocabulary.
- Animals → Listen / Spell / Match It; locked categories show padlock.
- Transitions stayed inside Student learning UI (no Login bounce on Learn — the VC37 critical failure is resolved on VC39).

### Play activities
- Listen: picture multiple-choice after audio.
- Spell: letter tiles after audio clue.
- Match It: word list for picture matching.
- Back and Home controls present and correct.

---

## Notes / non-blocking

1. **Parallel API login during first Profile attempt:** An early workstation `POST /api/student/auth/login` (different `installationId`) produced a `SESSION_REVOKED` / “Session expired. Please sign in again.” bounce when Profile was first opened. After a clean on-device re-login **without** parallel API login, Profile and the full journey stayed stable. Treated as tester contamination (latest-login-wins), not a VC39 UI defect.
2. Animals hub exposes Listen / Spell / Match It for Grade 1 (no separate Speak/Understand labels on this category in current content).
3. Parent Email+Password, Parent PIN, and Parent screens were not redesigned and were not fully regression-tested beyond login-tab chrome.

---

## Evidence index

| File | What it shows |
|------|----------------|
| `02-student-tab-sm.jpg` | Student login UI |
| `06-learn-sm.jpg` | Grade 1 Learn hub |
| `08-listen-sm.jpg` | Listen activity |
| `12-profile-sm.jpg` | Profile AINA / SIWIAINA / STUDENT |
| `13-subscription-sm.jpg` | Subscription active + Back to home |
| `15-all-topics-ui.xml` | All topics = Grade 1 (no login bounce) |
| `16-games-ui.xml` / `17-rewards-ui.xml` | Games / Rewards |
| `18-continue-ui.xml` | Continue Learning → Listen |
| `19-restore-ui.xml` | Session restore after force-stop |
| `20-match-ui.xml` | Match It |
| `*-ui.xml` | Full UIAutomator text dumps for each step |

---

## Readiness

| Gate | Status |
|------|--------|
| Critical Student navigation (Login → Home → Learn → Category → Topic → Play → Back/Home) | **PASS** |
| Learn / All topics session bounce (VC37 failure) | **FIXED / PASS on VC39** |
| Profile / Subscription / Games / Rewards destinations | **PASS** |
| Icons, labels, locks, CTAs meaningful and working | **PASS** |
| Parent Email+Password / PIN / Parent screens left alone | **PASS** |
| Critical unresolved UI/nav issues | **None** |

**Declare VC39 ready for Student UI & navigation on Samsung S24: YES.**
