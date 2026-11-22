# Learn Wise — Level 1 VC37 Production APK Preparation Report

**Date:** 2026-11-21  
**Purpose:** Production Android APK with Student self-pay routing after login (Admin-created unpaid accounts)  
**Final assessment:** **PASS** (build + APK verify). S24 install pending (no device attached).

---

## 1. Source included

| Item | In VC37? |
|------|----------|
| Unpaid Student → `/subscription` after login | **Yes** |
| Student subscription UI (`/student/payments/*`) | **Yes** |
| Agreements / receipt Student branch (no Parent PIN) | **Yes** |
| Native checkout | Website CTA (`siwiapp.shop/app`) — Phase 1; Play Student billing later |
| VC36 Student-safe Home / session guard | **Yes** (retained) |

**Held out during build:** `admin-create-student.tsx` → `exports/_prod_apk_holdout_vc37/` (restored after)

---

## 2. Build / APK

| Item | Value |
|------|--------|
| Command | `gradlew.bat assembleRelease` + `release.jks` via `-PLW_UPLOAD_*` |
| Env | `EXPO_PUBLIC_API_URL=https://api.siwiapp.shop/api` |
| APK | `exports/android-production-apk-level1-vc37-2026-11-21/LearnWise-1.0.0-vc37-level1-production-https.apk` |
| Size | 111,640,072 bytes |
| SHA-256 | `2A1A4999D4EEF321D9877D4AD6B4E0E463834BA05A8D0E33433FD7246B48B53E` |
| Package | `com.littlereaders.app` · `1.0.0` · **versionCode 37** |
| Cleartext | **false** (`0x0`) |
| Prod API in bundle | **1** · LAN **0** |
| Cert | `6d283c94…32e2707a` **PASS** |
| Bundle | `student/payments` **2** · ask-parent copy **0** |
| VC34–VC36 | **Unchanged** |

---

## 3. Local restore

- `versionCode` **28**, cleartext **true**, `admin-create-student.tsx` restored  

---

## 4. Install

No Samsung S24 attached at build time (`adb devices` empty). Install when device is connected:

```text
adb install -r exports/android-production-apk-level1-vc37-2026-11-21/LearnWise-1.0.0-vc37-level1-production-https.apk
```

**Note:** Razorpay self-pay completes on phone **web** (`/app`). Native APK routes unpaid Students to Subscription and points them to the website for payment.
