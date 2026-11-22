/** Pure helpers for Student/Parent/Admin login deep links (no React Native imports). */

export type LoginHrefIntent = {
  mode: "student" | "parent" | "admin";
  studentLoginId?: string;
  passwordUpdated?: boolean;
};

export function loginHrefFromIntent(intent: LoginHrefIntent | null | undefined): string {
  if (!intent || intent.mode !== "student") return "/login";
  const q = new URLSearchParams();
  q.set("mode", "student");
  if (intent.passwordUpdated) q.set("passwordUpdated", "1");
  const id = intent.studentLoginId?.trim();
  if (id) q.set("studentLoginId", id);
  return `/login?${q.toString()}`;
}

export function loginHrefForRole(lastRole?: string | null): string {
  if (lastRole === "STUDENT") return "/login?mode=student";
  return "/login";
}

/**
 * Pure DEF-02 resolution order (no I/O):
 * short-lived student intent → STUDENT role → durable last login mode → Parent default.
 */
export function resolveLoginHrefParts(opts: {
  intent?: LoginHrefIntent | null;
  lastRole?: string | null;
  lastMode?: string | null;
}): string {
  if (opts.intent?.mode === "student") return loginHrefFromIntent(opts.intent);
  if (opts.lastRole === "STUDENT") return loginHrefForRole("STUDENT");
  if (opts.lastMode === "student") return "/login?mode=student";
  return loginHrefForRole(opts.lastRole);
}
