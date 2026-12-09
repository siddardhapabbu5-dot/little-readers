import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInput as TextInputType,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthShell } from "../components/auth/AuthShell";
import { SiwiBrand } from "../components/auth/SiwiBrand";
import { apiRequest, LOGIN_REQUEST_TIMEOUT_MS } from "../services/api";
import {
  friendlyAuthError,
  isRateLimitedAuthError,
  isValidEmail,
  routeForRole,
  shouldBindParentDeviceSession,
} from "../services/auth-errors";
import { ADMIN_LOGIN_PATH } from "../services/admin-login-path";
import {
  consumeLoginIntent,
  consumeSessionRevokedMessage,
  getLastLoginMode,
  getOrCreateInstallationId,
  hasPendingTvCode,
  saveActiveChild,
  saveLastLoginMode,
  saveRefreshToken,
  saveToken,
  saveUser,
} from "../services/secure";
import { buildActiveChildAfterStudentLogin } from "../services/student-active-child";
import { authLook } from "../components/auth/authLook";
import { colors, radii } from "../theme";

/** Public login: Student ID + Parent email only. Admin uses unlisted ADMIN_LOGIN_PATH. */
type LoginMode = "student" | "parent";

function parseLoginMode(raw: unknown): LoginMode | null {
  const v = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (v === "student" || v === "parent") return v;
  return null;
}

function isAdminLoginHint(raw: unknown): boolean {
  return String(raw ?? "").trim().toLowerCase() === "admin";
}

type AuthUserPayload = { id: string; name: string; email: string; role: string };
type AuthTokens = { accessToken: string; refreshToken?: string };

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    mode?: string | string[];
    studentLoginId?: string | string[];
    passwordUpdated?: string | string[];
  }>();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const passwordRef = useRef<TextInputType>(null);
  const loginRequestIdRef = useRef(0);

  /**
   * Default Parent (family design). Deep links / post–password-change pass
   * `?mode=student` so Students are not dropped on the email Parent form.
   */
  const [mode, setMode] = useState<LoginMode>("parent");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [studentLoginId, setStudentLoginId] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldHint, setFieldHint] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const availableH = winH - insets.top - insets.bottom;
  const short = availableH < 760;
  const veryShort = availableH < 680;
  const formMax = Math.min(400, winW - 40);

  const layout = useMemo(
    () => ({
      brandSize: veryShort ? 30 : short ? 34 : 38,
      learnWiseSize: veryShort ? 13 : short ? 14 : 15,
      welcomeSize: veryShort ? 18 : short ? 20 : 22,
      cardPad: veryShort ? 16 : 20,
      cardGap: veryShort ? 10 : 12,
      inputMinH: 48,
      modePadV: 10,
      pageGap: veryShort ? 16 : 24,
    }),
    [short, veryShort]
  );

  useEffect(() => {
    void consumeSessionRevokedMessage().then((msg) => {
      if (msg) setInfo(msg);
    });
  }, []);

  useEffect(() => {
    void (async () => {
      // Priority: URL → one-shot intent → durable last-login mode (DEF-02 / cold start).
      const intent = await consumeLoginIntent();
      const lastMode = await getLastLoginMode();
      const modeRaw = Array.isArray(params.mode) ? params.mode[0] : params.mode;

      // Admin is not on public login — send explicit admin deep-links to the unlisted route.
      // Do not redirect solely on lastMode=admin (shared devices may open /login next).
      if (isAdminLoginHint(modeRaw) || intent?.mode === "admin") {
        router.replace(ADMIN_LOGIN_PATH as never);
        return;
      }

      const modeParam =
        parseLoginMode(modeRaw) ??
        (intent?.mode === "student" || intent?.mode === "parent" ? intent.mode : null) ??
        (lastMode === "student" || lastMode === "parent" ? lastMode : null);
      const sidRaw = Array.isArray(params.studentLoginId)
        ? params.studentLoginId[0]
        : params.studentLoginId;
      const sid = String(sidRaw ?? intent?.studentLoginId ?? "").trim();
      const updatedRaw = Array.isArray(params.passwordUpdated)
        ? params.passwordUpdated[0]
        : params.passwordUpdated;
      const passwordUpdated =
        String(updatedRaw ?? "") === "1" ||
        String(updatedRaw ?? "").toLowerCase() === "true" ||
        intent?.passwordUpdated === true;

      if (modeParam) setMode(modeParam);
      if (sid) {
        setStudentLoginId(sid);
        setMode("student");
        setEmail("");
      }
      if (passwordUpdated) {
        setMode("student");
        await saveLastLoginMode("student");
        setInfo("Password updated. Log in with your Student ID and new password.");
        setPassword("");
      }
    })();
  }, [params.mode, params.studentLoginId, params.passwordUpdated, router]);

  function clearMessages() {
    setError(null);
    setFieldHint(null);
    setInfo(null);
  }

  function switchMode(next: LoginMode) {
    if (loading) return;
    setMode(next);
    clearMessages();
    setPassword("");
    setShowPassword(false);
    // Drop the other role's identity so labels/fields match the selected tab.
    if (next === "student") {
      setEmail("");
    } else {
      setStudentLoginId("");
    }
    void saveLastLoginMode(next);
  }

  async function persistSession(user: AuthUserPayload, tokens: AuthTokens) {
    await saveToken(tokens.accessToken);
    if (tokens.refreshToken) await saveRefreshToken(tokens.refreshToken);
    await saveUser(user);
  }

  async function onParentLogin() {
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

    const requestId = ++loginRequestIdRef.current;
    setLoading(true);
    try {
      const bindDevice = shouldBindParentDeviceSession(Platform.OS);
      const deviceId = bindDevice ? await getOrCreateInstallationId() : undefined;
      const data = await apiRequest<{
        user: AuthUserPayload;
        tokens: AuthTokens;
      }>("/auth/login", {
        method: "POST",
        mobile: false,
        timeoutMs: LOGIN_REQUEST_TIMEOUT_MS,
        body: JSON.stringify({
          email: trimmed,
          password,
          ...(deviceId
            ? {
                deviceId,
                platform: Platform.OS,
                deviceName: `${Platform.OS} device`,
              }
            : {}),
        }),
      });
      if (loginRequestIdRef.current !== requestId) return;
      if (data.user.role !== "PARENT") {
        setError("Parent login is for Parent accounts only. Use the Student tab if you have a Student ID.");
        return;
      }
      await saveLastLoginMode("parent");
      await persistSession(data.user, data.tokens);
      if (await hasPendingTvCode()) {
        router.replace("/tv-connect");
        return;
      }
      router.replace(routeForRole("PARENT") as never);
    } catch (err) {
      if (loginRequestIdRef.current !== requestId) return;
      setError(friendlyAuthError(err));
      if (isRateLimitedAuthError(err)) {
        setInfo("Tip: wait a few minutes before trying again.");
      }
    } finally {
      if (loginRequestIdRef.current === requestId) setLoading(false);
    }
  }

  async function onStudentLogin() {
    if (loading) return;
    clearMessages();
    const id = studentLoginId.trim();
    if (!id || !password) {
      setFieldHint("Enter your Student ID and password.");
      return;
    }

    const requestId = ++loginRequestIdRef.current;
    setLoading(true);
    try {
      const installationId = await getOrCreateInstallationId();
      const data = await apiRequest<{
        tokens: AuthTokens;
        student: {
          childId: string;
          displayName: string;
          studentLoginId: string;
          mustChangePassword: boolean;
          levelId?: string | null;
          hasLearningSeat?: boolean;
        };
      }>("/student/auth/login", {
        method: "POST",
        body: JSON.stringify({
          studentLoginId: id,
          password,
          installationId,
          platform: Platform.OS,
          deviceName: `${Platform.OS} Learn Wise`,
        }),
        timeoutMs: LOGIN_REQUEST_TIMEOUT_MS,
        mobile: false,
      });
      if (loginRequestIdRef.current !== requestId) return;
      await saveLastLoginMode("student");
      await saveToken(data.tokens.accessToken);
      if (data.tokens.refreshToken) await saveRefreshToken(data.tokens.refreshToken);
      await saveUser({
        id: data.student.childId,
        email: data.student.studentLoginId,
        name: data.student.displayName,
        role: "STUDENT",
      } as never);
      // Resolve LEVEL_* from access / levelId — never hardcode LEVEL_1 for graded students.
      const activeChild = await buildActiveChildAfterStudentLogin(data.student);
      await saveActiveChild(activeChild);
      if (data.student.mustChangePassword) {
        router.replace("/student-change-password" as never);
      } else if (!activeChild.hasLearningSeat) {
        router.replace("/subscription" as never);
      } else {
        router.replace("/(tabs)/home" as never);
      }
    } catch (err) {
      if (loginRequestIdRef.current !== requestId) return;
      setError(friendlyAuthError(err));
      if (isRateLimitedAuthError(err)) {
        setInfo("Tip: wait a few minutes before trying again.");
      }
    } finally {
      if (loginRequestIdRef.current === requestId) setLoading(false);
    }
  }

  function onLoginPress() {
    if (mode === "student") void onStudentLogin();
    else void onParentLogin();
  }

  function onForgotPress() {
    router.push("/forgot-password");
  }

  function onCreatePress() {
    // Students are provisioned by Admin or Parent — no public self-register route.
    // Keep staff tools off this screen.
    router.push("/register");
  }

  const idPlaceholder =
    mode === "student" ? "Student ID (e.g. LWXXXXXXXX)" : "Enter your email address";

  /** Parent self-serve only. Student IDs are created in Admin, not here. */
  const showCreate = mode === "parent";
  const createLabel = "Create New Account";
  const modeAccent = mode === "student" ? authLook.student : authLook.parent;

  return (
    <AuthShell
      contentStyle={{
        flexGrow: 1,
        justifyContent: short ? "flex-start" : "center",
        gap: layout.pageGap,
      }}
    >
      <SiwiBrand
        compact
        showSlogan={!veryShort}
        brandSize={layout.brandSize}
        learnWiseSize={layout.learnWiseSize}
      />

      <View style={{ width: "100%", maxWidth: formMax, gap: 14 }}>
        <View style={styles.modeRow}>
          {(
            [
              ["student", "Student", "For kids with a Student ID"],
              ["parent", "Parent", "Family email login"],
            ] as const
          ).map(([key, label, hint]) => {
            const on = mode === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityHint={hint}
                onPress={() => switchMode(key)}
                style={({ pressed }) => [
                  styles.modeBtn,
                  { paddingVertical: layout.modePadV },
                  on && styles.modeBtnOn,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={[styles.modeText, on && styles.modeTextOn]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.card,
            { padding: layout.cardPad, gap: layout.cardGap },
          ]}
        >
          <Text style={[styles.welcome, { fontSize: layout.welcomeSize }]}>
            {mode === "student" ? "Student login" : "Parent login"}
          </Text>
          {!veryShort ? (
            <Text style={styles.welcomeSub} numberOfLines={2}>
              {mode === "student"
                ? "Sign in with your Student ID and password."
                : "Sign in with your parent email to manage kids and progress."}
            </Text>
          ) : null}

          {mode === "student" ? (
            <View style={[styles.inputRow, { minHeight: layout.inputMinH }]}>
              <Ionicons name="person-outline" size={18} color={authLook.muted} />
              <TextInput
                style={styles.input}
                value={studentLoginId}
                onChangeText={(v) => {
                  setStudentLoginId(v);
                  clearMessages();
                }}
                placeholder={idPlaceholder}
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!loading}
                accessibilityLabel="Student ID"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>
          ) : (
            <View style={[styles.inputRow, { minHeight: layout.inputMinH }]}>
              <Ionicons name="mail-outline" size={18} color={authLook.muted} />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  clearMessages();
                }}
                placeholder={idPlaceholder}
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!loading}
                accessibilityLabel="Email address"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>
          )}

          <View style={[styles.inputRow, { minHeight: layout.inputMinH }]}>
            <Ionicons name="lock-closed-outline" size={18} color={authLook.muted} />
            <TextInput
              ref={passwordRef}
              style={[styles.input, styles.inputPassword]}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                clearMessages();
              }}
              placeholder="Enter your password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showPassword}
              editable={!loading}
              accessibilityLabel="Password"
              returnKeyType="go"
              onSubmitEditing={onLoginPress}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
              hitSlop={8}
              onPress={() => setShowPassword((s) => !s)}
              style={styles.eyeBtn}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={authLook.muted}
              />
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
            accessibilityRole="button"
            accessibilityLabel="Log In"
            disabled={loading}
            onPress={onLoginPress}
            style={({ pressed }) => [
              styles.loginBtn,
              { backgroundColor: modeAccent },
              (pressed || loading) && { opacity: 0.88 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginBtnText}>Log In</Text>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Forgot password"
            onPress={onForgotPress}
            style={styles.forgotBtn}
          >
            <Text style={[styles.forgotText, { color: modeAccent }]}>Forgot password?</Text>
          </Pressable>

          {showCreate ? (
            <>
              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>or</Text>
                <View style={styles.orLine} />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={createLabel}
                onPress={onCreatePress}
                style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
              >
                <Text style={[styles.createText, { color: modeAccent }]}>{createLabel}</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: "row",
    backgroundColor: "#EEF2F7",
    borderRadius: radii.sm,
    padding: 4,
  },
  modeBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  modeBtnOn: {
    backgroundColor: "#fff",
  },
  modeText: { fontWeight: "600", color: authLook.muted, fontSize: 14 },
  modeTextOn: { color: authLook.ink, fontWeight: "700" },
  card: {
    backgroundColor: authLook.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: authLook.border,
  },
  welcome: {
    fontWeight: "700",
    color: authLook.ink,
    textAlign: "left",
  },
  welcomeSub: {
    textAlign: "left",
    color: authLook.muted,
    fontWeight: "400",
    fontSize: 13,
    lineHeight: 18,
    marginTop: -4,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: authLook.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: authLook.border,
    paddingHorizontal: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: authLook.ink,
    fontWeight: "500",
    paddingVertical: 10,
  },
  inputPassword: { paddingRight: 4 },
  eyeBtn: { paddingHorizontal: 4, paddingVertical: 4 },
  messageBox: { gap: 2 },
  hint: { color: authLook.parent, fontWeight: "600", fontSize: 13 },
  error: { color: colors.danger, fontWeight: "600", fontSize: 13 },
  info: { color: authLook.muted, fontWeight: "500", fontSize: 13 },
  loginBtn: {
    borderRadius: 12,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  loginBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  forgotBtn: { alignItems: "center", paddingVertical: 2 },
  forgotText: { fontWeight: "600", fontSize: 13 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: authLook.border },
  orText: { color: authLook.muted, fontWeight: "500", fontSize: 12 },
  createBtn: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: authLook.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
  },
  createText: { fontWeight: "600", fontSize: 14 },
});
