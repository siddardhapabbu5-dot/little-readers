import * as Application from "expo-application";
import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { clearAvatarCache } from "./avatar-cache";

/** Human-readable phone name (e.g. "Galaxy A14") for device-lock records. */
export function phoneLabel() {
  return Constants.deviceName?.trim() || `${Platform.OS} phone`;
}

const TOKEN_KEY = "lr_access_token";
const REFRESH_KEY = "lr_refresh_token";
const INSTALL_KEY = "lr_installation_id";
const USER_KEY = "lr_user_json";
const CHILD_KEY = "lr_active_child";
const SESSION_REVOKED_MSG_KEY = "lr_session_revoked_msg";
/** Bump when shipping a client “fresh app” so old demo sessions are cleared once. */
const FRESH_BUILD_KEY = "lr_fresh_build_marker";
export const CLIENT_FRESH_BUILD_MARKER = "client-v1";

const memory = new Map<string, string>();

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return globalThis.localStorage?.getItem(key) ?? memory.get(key) ?? null;
    } catch {
      return memory.get(key) ?? null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Keystore/decrypt failures must not crash cold start on Android.
    memory.delete(key);
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      /* ignore */
    }
    return memory.get(key) ?? null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    memory.set(key, value);
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      /* private mode */
    }
    return;
  }
  memory.set(key, value);
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    /* keep in-memory fallback so login can continue */
  }
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    memory.delete(key);
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* private mode */
    }
    return;
  }
  memory.delete(key);
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    /* ignore */
  }
}

function randomId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = `lr_${Platform.OS}_`;
  for (let i = 0; i < 40; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const ANDROID_ID_PREFIX = "lr_android_aid_";

/** Hashed Android ID: stable across app reinstalls on the same phone; changes on factory reset. */
async function androidDeviceId(): Promise<string | null> {
  if (Platform.OS !== "android") return null;
  try {
    const androidId = Application.getAndroidId();
    if (!androidId) return null;
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `learnwise:${androidId}`
    );
    return `${ANDROID_ID_PREFIX}${digest.slice(0, 40)}`;
  } catch {
    return null;
  }
}

export async function getOrCreateInstallationId(): Promise<string> {
  const existing = await getItem(INSTALL_KEY);
  if (existing?.startsWith(ANDROID_ID_PREFIX)) return existing;
  const deviceId = await androidDeviceId();
  if (deviceId) {
    await setItem(INSTALL_KEY, deviceId);
    return deviceId;
  }
  if (existing && existing.length >= 16) return existing;
  const created = randomId();
  await setItem(INSTALL_KEY, created);
  return created;
}

export async function saveToken(token: string) {
  await setItem(TOKEN_KEY, token);
}

export async function getToken() {
  return getItem(TOKEN_KEY);
}

export async function clearToken() {
  await deleteItem(TOKEN_KEY);
}

export async function saveRefreshToken(token: string) {
  await setItem(REFRESH_KEY, token);
}

export async function getRefreshToken() {
  return getItem(REFRESH_KEY);
}

export async function clearRefreshToken() {
  await deleteItem(REFRESH_KEY);
}

export async function saveSessionRevokedMessage(message: string) {
  await setItem(SESSION_REVOKED_MSG_KEY, message);
}

export async function consumeSessionRevokedMessage() {
  const msg = await getItem(SESSION_REVOKED_MSG_KEY);
  await deleteItem(SESSION_REVOKED_MSG_KEY);
  return msg;
}

export async function saveUser(user: unknown) {
  await setItem(USER_KEY, JSON.stringify(user));
}

export async function getUser<T>() {
  const raw = await getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function clearUser() {
  await deleteItem(USER_KEY);
}

export async function saveActiveChild(child: unknown) {
  await setItem(CHILD_KEY, JSON.stringify(child));
}

export async function getActiveChild<T>() {
  const raw = await getItem(CHILD_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function clearActiveChild() {
  await deleteItem(CHILD_KEY);
}

const TV_CODE_KEY = "lr_pending_tv_code";
const TV_CODE_TTL_MS = 5 * 60 * 1000;

/** Remembers a scanned TV code across the login screen (TV codes expire after 5 minutes). */
export async function savePendingTvCode(code: string) {
  await setItem(TV_CODE_KEY, JSON.stringify({ code, at: Date.now() }));
}

export async function consumePendingTvCode(): Promise<string | null> {
  const raw = await getItem(TV_CODE_KEY);
  if (!raw) return null;
  await deleteItem(TV_CODE_KEY);
  try {
    const { code, at } = JSON.parse(raw) as { code: string; at: number };
    return Date.now() - at < TV_CODE_TTL_MS ? code : null;
  } catch {
    return null;
  }
}

export async function hasPendingTvCode() {
  return Boolean(await getItem(TV_CODE_KEY));
}

/** Android TV build: opaque TV access token from parent approval (not a parent login). */
const TV_ACCESS_KEY = "lr_tv_access";
const TV_SOUND_KEY = "lr_tv_sound";

export function getTvAccessToken() {
  return getItem(TV_ACCESS_KEY);
}

export function saveTvAccessToken(token: string) {
  return setItem(TV_ACCESS_KEY, token);
}

export function clearTvAccessToken() {
  return deleteItem(TV_ACCESS_KEY);
}

export async function getTvSoundOn() {
  return (await getItem(TV_SOUND_KEY)) !== "off";
}

export function saveTvSoundOn(on: boolean) {
  return setItem(TV_SOUND_KEY, on ? "on" : "off");
}

/**
 * Survives clearSession — used after Student password change / session wipe so
 * re-entry lands on the Student tab (not Parent default).
 */
const LOGIN_INTENT_KEY = "lr_login_intent";
const LOGIN_INTENT_TTL_MS = 30 * 60 * 1000;
/** Durable last login tab — survives clearSession, logout, and app restart (DEF-02). */
const LAST_LOGIN_MODE_KEY = "lr_last_login_mode";

export type LoginIntent = {
  mode: "student" | "parent" | "admin";
  studentLoginId?: string;
  passwordUpdated?: boolean;
  at: number;
};

export type LoginModePreference = "student" | "parent" | "admin";

export async function saveLoginIntent(
  intent: Omit<LoginIntent, "at"> & { at?: number }
): Promise<void> {
  const payload: LoginIntent = {
    mode: intent.mode,
    studentLoginId: intent.studentLoginId?.trim() || undefined,
    passwordUpdated: intent.passwordUpdated === true,
    at: intent.at ?? Date.now(),
  };
  await setItem(LOGIN_INTENT_KEY, JSON.stringify(payload));
  // Mirror into durable preference so cold start after password change still opens Student.
  await saveLastLoginMode(payload.mode);
}

export async function saveLastLoginMode(mode: LoginModePreference): Promise<void> {
  await setItem(LAST_LOGIN_MODE_KEY, mode);
}

export async function getLastLoginMode(): Promise<LoginModePreference | null> {
  const raw = (await getItem(LAST_LOGIN_MODE_KEY))?.trim().toLowerCase();
  if (raw === "student" || raw === "parent" || raw === "admin") return raw;
  return null;
}

export async function peekLoginIntent(): Promise<LoginIntent | null> {
  const raw = await getItem(LOGIN_INTENT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as LoginIntent;
    if (!parsed?.mode || Date.now() - (parsed.at ?? 0) > LOGIN_INTENT_TTL_MS) {
      await deleteItem(LOGIN_INTENT_KEY);
      return null;
    }
    return parsed;
  } catch {
    await deleteItem(LOGIN_INTENT_KEY);
    return null;
  }
}

/** Read once and clear (login screen applies Student tab + ID). */
export async function consumeLoginIntent(): Promise<LoginIntent | null> {
  const intent = await peekLoginIntent();
  await deleteItem(LOGIN_INTENT_KEY);
  return intent;
}

export async function clearSession() {
  await clearToken();
  await clearRefreshToken();
  await clearUser();
  await clearActiveChild();
  clearAvatarCache();
  // Intentionally keep INSTALL_KEY so reinstall-without-secure-wipe still binds,
  // and logout does not release device registration.
  // Keep LOGIN_INTENT_KEY + LAST_LOGIN_MODE_KEY so Student tab survives wipe/restart (DEF-02).
}

let freshStartPromise: Promise<boolean> | null = null;

/**
 * One-time wipe of login/session when delivering a fresh client build.
 * Keeps installation id (device lock). Safe to call on every cold start.
 */
export function ensureClientFreshStart() {
  if (!freshStartPromise) {
    freshStartPromise = (async () => {
      const marker = await getItem(FRESH_BUILD_KEY);
      if (marker === CLIENT_FRESH_BUILD_MARKER) return false;
      await clearSession();
      await setItem(FRESH_BUILD_KEY, CLIENT_FRESH_BUILD_MARKER);
      return true;
    })();
  }
  return freshStartPromise;
}
