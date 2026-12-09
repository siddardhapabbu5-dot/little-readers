/** Pure helpers for Student/Parent/Admin login deep links (no React Native imports). */

import { ADMIN_LOGIN_PATH } from "./admin-login-path";

export type LoginHrefIntent = {
  mode: "student" | "parent" | "admin";
  studentLoginId?: string;
  passwordUpdated?: boolean;
};

export function loginHrefFromIntent(intent: LoginHrefIntent | null | undefined): string {
  if (!intent) return "/login";
  if (intent.mode === "admin") return ADMIN_LOGIN_PATH;
  if (intent.mode !== "student") return "/login";
  const q = new URLSearchParams();
  q.set("mode", "student");
  if (intent.passwordUpdated) q.set("passwordUpdated", "1");
  const id = intent.studentLoginId?.trim();
  if (id) q.set("studentLoginId", id);
  return `/login?${q.toString()}`;
}

export function loginHrefForRole(lastRole?: string | null): string {
  if (lastRole === "STUDENT") return "/login?mode=student";
  // Admin/staff use unlisted /siwi-ops explicitly — public app root stays Student/Parent.
  return "/login";
}

/**
 * Pure DEF-02 resolution order (no I/O):
 * short-lived student intent → STUDENT role → durable last login mode → Parent default.
 * Public `/app` / cold start never auto-opens Admin staff login (use ADMIN_LOGIN_PATH / logout).
 */
export function resolveLoginHrefParts(opts: {
  intent?: LoginHrefIntent | null;
  lastRole?: string | null;
  lastMode?: string | null;
}): string {
  if (opts.intent?.mode === "student") return loginHrefFromIntent(opts.intent);
  // Explicit admin intent only (e.g. rare deep link) — not lastMode/lastRole from a prior staff session.
  if (opts.intent?.mode === "admin") return ADMIN_LOGIN_PATH;
  if (opts.lastRole === "STUDENT") return loginHrefForRole("STUDENT");
  if (opts.lastMode === "student") return "/login?mode=student";
  return "/login";
}
