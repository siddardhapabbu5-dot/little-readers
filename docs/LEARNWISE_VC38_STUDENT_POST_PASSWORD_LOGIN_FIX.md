# Learn Wise VC38 — Student post–password-change login fix

**Date:** 2026-11-21 (IST)  
**Issue:** After forced password change, “Go to Student Login” opened `/login` which **defaults to Parent**, so students saw email login and thought the new password failed.  
**Fix:** After change, navigate to Student tab with Student ID prefilled + guidance message.

## Changes

| File | Change |
|------|--------|
| `apps/mobile/app/student-change-password.tsx` | After success → `/login?mode=student&passwordUpdated=1&studentLoginId=…` |
| `apps/mobile/app/login.tsx` | Honor `mode`, `studentLoginId`, `passwordUpdated` query params |

## APK

| Item | Value |
|------|--------|
| File | `exports/android-production-apk-level1-vc38-2026-11-21/LearnWise-1.0.0-vc38-student-login-fix-production-https.apk` |
| Package | `com.littlereaders.app` |
| versionCode / versionName | **38** / `1.0.0` |
| SHA-256 | `CEEEA9109874B54E2221DF73E3B1A6B751337BBC9600971536A528A3BEDCF3ED` |
| Cert SHA-256 | `6d283c941deb3a2823ea1c11d9dd5c2e7b8ba9e044dbaf0de00e878c32e2707a` |
| API | `https://api.siwiapp.shop/api` |

## Install (when phone connected)

```text
adb install -r exports/android-production-apk-level1-vc38-2026-11-21/LearnWise-1.0.0-vc38-student-login-fix-production-https.apk
```

## Student steps after install

1. Student tab → Student ID + **temporary** password  
2. Change password → Update  
3. App opens **Student** login with ID prefilled and message: “Password updated…”  
4. Enter **new** password → Log In → Home  

Admin is not required for steps 2–4.
