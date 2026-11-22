import { resolveLoginHrefParts, loginHrefFromIntent } from "./login-href";
import { getLastLoginMode, peekLoginIntent } from "./secure";

export { loginHrefFromIntent } from "./login-href";

/**
 * Prefer (1) short-lived password-change / wipe intent, (2) last JWT role,
 * (3) durable last login tab — never drop a Student onto bare Parent `/login`.
 */
export async function resolveLoginHrefAfterSessionClear(
  lastRole?: string | null
): Promise<string> {
  const intent = await peekLoginIntent();
  const lastMode = await getLastLoginMode();
  return resolveLoginHrefParts({ intent, lastRole, lastMode });
}
