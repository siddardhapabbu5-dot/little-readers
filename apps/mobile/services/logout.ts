import { ADMIN_LOGIN_PATH } from "./admin-login-path";
import { apiRequest } from "./api";
import { resolveLoginHrefAfterSessionClear } from "./login-intent";
import {
  clearSession,
  getOrCreateInstallationId,
  getToken,
  getUser,
  saveLastLoginMode,
  saveLoginIntent,
} from "./secure";

/**
 * Best-effort server session revoke, then always clear local credentials.
 * - STUDENT → POST /student/auth/logout (revokes ChildStudentSession)
 * - PARENT → POST /parent/auth/logout (revokes ParentDeviceSession when present)
 * - ADMIN / SUPER_ADMIN → client clear only (stateless User JWT; no server session store)
 *
 * Server failures must not block local logout (offline / already revoked).
 * Returns the login href that preserves Student/Parent tab (DEF-02).
 */
export async function logoutAndClearSession(): Promise<string> {
  let loginHref = "/login";
  try {
    const token = await getToken();
    const user = await getUser<{ role?: string; email?: string }>();
    if (token && user?.role === "STUDENT") {
      const studentLoginId = user.email?.trim() || undefined;
      await saveLoginIntent({ mode: "student", studentLoginId });
      await saveLastLoginMode("student");
      await apiRequest<{ ok: boolean }>("/student/auth/logout", {
        method: "POST",
        body: {},
        timeoutMs: 8_000,
      }).catch(() => null);
      loginHref = await resolveLoginHrefAfterSessionClear("STUDENT");
    } else if (token && user?.role === "PARENT") {
      await saveLastLoginMode("parent");
      const deviceId = await getOrCreateInstallationId();
      await apiRequest<{ ok: boolean }>("/parent/auth/logout", {
        method: "POST",
        body: { deviceId },
        timeoutMs: 8_000,
      }).catch(() => null);
      loginHref = await resolveLoginHrefAfterSessionClear("PARENT");
    } else if (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") {
      await saveLastLoginMode("admin");
      loginHref = ADMIN_LOGIN_PATH;
    }
  } finally {
    await clearSession();
  }
  return loginHref;
}
