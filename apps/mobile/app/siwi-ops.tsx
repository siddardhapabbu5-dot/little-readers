import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInput as TextInputType,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScroll } from "../components/keyboard";
import { apiRequest, LOGIN_REQUEST_TIMEOUT_MS } from "../services/api";
import {
  friendlyAuthError,
  isRateLimitedAuthError,
  isValidEmail,
  routeForRole,
} from "../services/auth-errors";
import { ADMIN_LOGIN_PATH } from "../services/admin-login-path";
import {
  saveLastLoginMode,
  saveRefreshToken,
  saveToken,
  saveUser,
} from "../services/secure";
import { colors, radii } from "../theme";

type AuthUserPayload = { id: string; name: string; email: string; role: string };
type AuthTokens = { accessToken: string; refreshToken?: string };

/** Unlisted Admin / Super Admin sign-in. Public /login only shows Student + Parent. */
export default function SiwiOpsLoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInputType>(null);
  const requestIdRef = useRef(0);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldHint, setFieldHint] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function clearMessages() {
    setError(null);
    setFieldHint(null);
    setInfo(null);
  }

  async function onLogin() {
    if (loading) return;
    clearMessages();
    const trimmed = email.trim();
    if (!trimmed || !password) {
      setFieldHint("Please enter both email and password.");
      return;
    }
    if (!isValidEmail(trimmed)) {
      setFieldHint("Enter a valid email address.");
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const data = await apiRequest<{
        user: AuthUserPayload;
        tokens: AuthTokens;
      }>("/auth/login", {
        method: "POST",
        mobile: false,
        timeoutMs: LOGIN_REQUEST_TIMEOUT_MS,
        body: JSON.stringify({ email: trimmed, password }),
      });
      if (requestIdRef.current !== requestId) return;
      if (data.user.role !== "ADMIN" && data.user.role !== "SUPER_ADMIN") {
        setError("This page is for Admin accounts only.");
        return;
      }
      await saveLastLoginMode("admin");
      await saveToken(data.tokens.accessToken);
      if (data.tokens.refreshToken) await saveRefreshToken(data.tokens.refreshToken);
      await saveUser(data.user);
      router.replace(routeForRole(data.user.role) as never);
    } catch (err) {
      if (requestIdRef.current !== requestId) return;
      setError(friendlyAuthError(err));
      if (isRateLimitedAuthError(err)) {
        setInfo("Tip: wait a few minutes before trying again.");
      }
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + 16 }]}>
      <KeyboardAwareScroll
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.brand}>Learn Wise</Text>
        <Text style={styles.title}>Staff sign-in</Text>
        <Text style={styles.sub}>Admin access only. Not linked from the public login page.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              clearMessages();
            }}
            placeholder="Admin email"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="username"
            editable={!loading}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            accessibilityLabel="Admin email"
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              ref={passwordRef}
              style={[styles.input, styles.passwordInput]}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                clearMessages();
              }}
              placeholder="Password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showPassword}
              autoComplete="password"
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={() => void onLogin()}
              accessibilityLabel="Password"
            />
            <Pressable
              style={styles.showBtn}
              onPress={() => setShowPassword((s) => !s)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
            >
              <Text style={styles.show}>{showPassword ? "Hide" : "Show"}</Text>
            </Pressable>
          </View>

          {(fieldHint || error || info || loading) && (
            <View style={styles.messageBox} accessibilityRole="alert">
              {loading ? <Text style={styles.info}>Please wait…</Text> : null}
              {fieldHint ? <Text style={styles.hint}>{fieldHint}</Text> : null}
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {info ? <Text style={styles.info}>{info}</Text> : null}
            </View>
          )}

          <Pressable
            style={[styles.cta, loading && styles.ctaDisabled]}
            disabled={loading}
            onPress={() => void onLogin()}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.ctaText}>Sign in</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push("/admin-forgot-password")}
            style={styles.linkWrap}
            accessibilityRole="button"
            accessibilityLabel="Forgot password"
          >
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        </View>

        <Text style={styles.pathHint} selectable>
          Bookmark: {ADMIN_LOGIN_PATH}
        </Text>
      </KeyboardAwareScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F5F3FF" },
  scroll: { paddingHorizontal: 22 },
  brand: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.primary,
    textAlign: "center",
  },
  title: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: "700",
    color: "#312E81",
    textAlign: "center",
  },
  sub: {
    marginTop: 8,
    marginBottom: 20,
    fontSize: 14,
    lineHeight: 20,
    color: "#6B7280",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    padding: 18,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  label: { fontSize: 13, fontWeight: "600", color: "#4B5563", marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },
  passwordRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  passwordInput: { flex: 1 },
  showBtn: { paddingHorizontal: 4, paddingVertical: 8 },
  show: { color: colors.primary, fontWeight: "600", fontSize: 14 },
  messageBox: { marginTop: 4, gap: 4 },
  hint: { color: "#B45309", fontSize: 14 },
  error: { color: "#DC2626", fontSize: 14 },
  info: { color: "#4B5563", fontSize: 14 },
  cta: {
    marginTop: 10,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  ctaDisabled: { opacity: 0.7 },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  linkWrap: { marginTop: 12, alignItems: "center" },
  link: { color: colors.primary, fontWeight: "600", fontSize: 14 },
  pathHint: {
    marginTop: 24,
    textAlign: "center",
    fontSize: 12,
    color: "#9CA3AF",
  },
});
