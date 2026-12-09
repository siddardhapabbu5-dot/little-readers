import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { apiRequest, ApiError } from "../services/api";
import { routeForRole } from "../services/auth-errors";
import { resolveLoginHrefAfterSessionClear } from "../services/login-intent";
import {
  clearSession,
  ensureClientFreshStart,
  getToken,
  getUser,
  saveLoginIntent,
  saveUser,
} from "../services/secure";
import { colors } from "../theme";

type AuthUser = { id: string; name: string; email: string; role: string };

export default function Index() {
  const [ready, setReady] = useState(false);
  const [href, setHref] = useState("/login");

  useEffect(() => {
    void (async () => {
      await ensureClientFreshStart();
      const token = await getToken();
      const cached = await getUser<AuthUser>();
      if (!token || !cached) {
        setHref(String(await resolveLoginHrefAfterSessionClear(cached?.role)));
        setReady(true);
        return;
      }

      try {
        // Student JWTs are CHILD principals — GET /auth/me only accepts User tokens.
        if (cached.role === "STUDENT") {
          const me = await apiRequest<{
            childId: string;
            studentLoginId: string;
            child?: { displayName?: string | null } | null;
          }>("/student/auth/me", { mobile: false });
          await saveUser({
            id: me.childId,
            email: me.studentLoginId,
            name: me.child?.displayName ?? cached.name,
            role: "STUDENT",
          });
          setHref(routeForRole("STUDENT"));
        } else {
          const me = await apiRequest<AuthUser>("/auth/me", { mobile: false });
          await saveUser(me);
          // Public `/app` entry is Student/Parent login — staff resume via /siwi-ops or /admin.
          if (me.role === "ADMIN" || me.role === "SUPER_ADMIN") {
            setHref("/login");
          } else {
            setHref(routeForRole(me.role));
          }
        }
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          if (cached.role === "STUDENT") {
            await saveLoginIntent({
              mode: "student",
              studentLoginId: cached.email?.trim() || undefined,
            });
          }
          const loginHref = await resolveLoginHrefAfterSessionClear(cached.role);
          await clearSession();
          setHref(String(loginHref));
        } else {
          // Offline / transient: use last verified cached role (still keep /app off Admin hub).
          if (cached.role === "ADMIN" || cached.role === "SUPER_ADMIN") {
            setHref("/login");
          } else {
            setHref(routeForRole(cached.role));
          }
        }
      }
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return <Redirect href={href as any} />;
}
