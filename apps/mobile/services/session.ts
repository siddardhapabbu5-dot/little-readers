type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized() {
  unauthorizedHandler?.();
}

/**
 * Stale in-flight 401s must not wipe a newer session (e.g. Admin → logout → Student login).
 * Only clear when the failing bearer is still the active token.
 */
export function shouldClearSessionForUnauthorized(
  requestAuth: string | undefined,
  currentToken: string | null | undefined
): boolean {
  if (!requestAuth) return false;
  if (!currentToken) return false;
  return currentToken === requestAuth;
}

/**
 * Student (CHILD JWT) session clear policy.
 * Parent/Admin keep clearing on any authenticated 401 (except PIN) in api.ts.
 * Students only clear on SESSION_REVOKED or /student/auth/* failures so a
 * Parent-only endpoint 401 cannot bounce them to Login.
 */
export function shouldClearStudentSessionOn401(
  path: string,
  code: string | undefined
): boolean {
  if (code === "SESSION_REVOKED") return true;
  const p = path.split("?")[0] ?? path;
  return p.startsWith("/student/auth/");
}
