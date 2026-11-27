import { useEffect, useRef, useState } from "react";
import {
  Alert,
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
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CountryCode } from "libphonenumber-js";
import { AuthShell } from "../components/auth/AuthShell";
import { SiwiBrand } from "../components/auth/SiwiBrand";
import { CountryCodePicker } from "../components/CountryCodePicker";
import { EmailOtpVerify } from "../components/EmailOtpVerify";
import { apiRequest, ApiError } from "../services/api";
import { isValidEmail, routeForRole } from "../services/auth-errors";
import {
  getOrCreateInstallationId,
  saveRefreshToken,
  saveToken,
  saveUser,
} from "../services/secure";
import { authLook } from "../components/auth/authLook";
import { colors, radii } from "../theme";
import {
  DEFAULT_COUNTRY_ISO,
  findCountry,
  sanitizeNationalInput,
  validateNationalPhone,
} from "../utils/phone";

type PublicPrivacy = {
  published: boolean;
  message: string | null;
  policy: { version: string; title: string; publicUrl?: string | null } | null;
};

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: winH, width: winW } = useWindowDimensions();
  const emailRef = useRef<TextInputType>(null);
  const passwordRef = useRef<TextInputType>(null);
  const mobileRef = useRef<TextInputType>(null);
  const availableH = winH - insets.top - insets.bottom;
  const formMax = Math.min(420, winW - 28);

  const [parentName, setParentName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [countryIso, setCountryIso] = useState<CountryCode>(DEFAULT_COUNTRY_ISO);
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldHint, setFieldHint] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [parentalConsent, setParentalConsent] = useState(false);
  const [privacyMeta, setPrivacyMeta] = useState<PublicPrivacy | null>(null);
  const [emailToken, setEmailToken] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const emailVerified =
    Boolean(emailToken) && verifiedEmail === guardianEmail.trim().toLowerCase();

  useEffect(() => {
    void apiRequest<PublicPrivacy>("/privacy/policy")
      .then(setPrivacyMeta)
      .catch(() =>
        setPrivacyMeta({
          published: false,
          message:
            "Could not load privacy policy status. Registration requires a published policy.",
          policy: null,
        })
      );
  }, []);

  function showBlockingError(message: string) {
    setError(message);
    setFieldHint(null);
    if (Platform.OS !== "web") {
      Alert.alert("Cannot create account", message);
    }
  }

  async function onRegister() {
    if (loading) return;
    setError(null);
    setFieldHint(null);
    setInfo(null);

    const name = parentName.trim();
    const email = guardianEmail.trim();
    if (name.length < 2) {
      showBlockingError("Enter the parent/guardian full name.");
      return;
    }
    if (!email || !isValidEmail(email)) {
      showBlockingError("Enter a valid parent/guardian email.");
      return;
    }
    if (!emailVerified) {
      showBlockingError(
        "Verify your email with the 6-digit code before creating the account."
      );
      return;
    }
    if (!password || password.length < 8) {
      showBlockingError("Password must be at least 8 characters.");
      return;
    }
    if (mobile.trim()) {
      const phone = validateNationalPhone(mobile, countryIso);
      if (!phone.ok) {
        showBlockingError(phone.error);
        return;
      }
    }
    if (!privacyMeta?.published || !privacyMeta.policy?.version) {
      showBlockingError(
        privacyMeta?.message ??
          "Registration is unavailable until the Privacy Policy is published."
      );
      return;
    }
    if (!acceptTerms || !acceptPrivacy || !parentalConsent) {
      showBlockingError(
        "Please review and accept Terms, Privacy Policy, and parental confirmation."
      );
      return;
    }

    setLoading(true);
    try {
      const country = findCountry(countryIso);
      const deviceId = await getOrCreateInstallationId();
      const data = await apiRequest<{
        user: { id: string; name: string; email: string; role: string };
        tokens: { accessToken: string; refreshToken?: string };
      }>("/auth/register", {
        method: "POST",
        mobile: false,
        body: JSON.stringify({
          // Parent account only — add children from Parent Home (name + grade + plan).
          name,
          email,
          password,
          ...(mobile.trim()
            ? { mobile: mobile, countryCode: country.callingCode }
            : {}),
          emailVerificationToken: emailToken,
          deviceId,
          platform: Platform.OS,
          deviceName: `${Platform.OS} device`,
          acceptTerms,
          acceptPrivacy,
          parentalConsent,
          privacyPolicyVersion: privacyMeta.policy.version,
        }),
      });
      await saveToken(data.tokens.accessToken);
      if (data.tokens.refreshToken) {
        await saveRefreshToken(data.tokens.refreshToken);
      }
      await saveUser(data.user);
      router.replace(routeForRole(data.user.role) as never);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "EMAIL_IN_USE") {
          const msg =
            "This email is already registered. Log in, then add another child from Parent Home.";
          setError(msg);
          if (Platform.OS !== "web") {
            Alert.alert("Account already exists", msg, [
              { text: "Go to login", onPress: () => router.replace("/login?mode=parent" as never) },
              { text: "OK" },
            ]);
          }
          return;
        }
        if (err.code === "MOBILE_IN_USE" || /mobile number is already/i.test(err.message)) {
          showBlockingError(
            "This mobile number is already used on another account. Clear Mobile (it is optional) or enter a different number, then try again."
          );
          return;
        }
        // Never rewrite other 409s (policy mismatch, etc.) as "email already registered".
        showBlockingError(err.message);
        return;
      }
      showBlockingError("Student registration failed");
    } finally {
      setLoading(false);
    }
  }

  const inputH = availableH < 700 ? 44 : 46;

  return (
    <AuthShell
      preferFitScreen
      contentStyle={{
        gap: 12,
        maxWidth: formMax,
        alignSelf: "center",
        justifyContent: "flex-start",
      }}
    >
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to login"
          onPress={() => router.replace("/login?mode=parent" as never)}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={20} color={authLook.ink} />
        </Pressable>
        <SiwiBrand dense showSlogan={false} />
        <View style={styles.backSpacer} />
      </View>

      <Text style={styles.title} accessibilityRole="header">
        Create Parent Account
      </Text>

      <View style={[styles.card, { width: "100%", padding: 16, gap: 8 }]}>
        <Text style={styles.label}>Parent / guardian full name</Text>
        <View style={[styles.inputRow, { minHeight: inputH }]}>
          <Ionicons name="person-outline" size={16} color={authLook.muted} />
          <TextInput
            style={styles.input}
            value={parentName}
            onChangeText={setParentName}
            placeholder="Your name"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => emailRef.current?.focus()}
            editable={!loading}
            accessibilityLabel="Parent or guardian full name"
          />
        </View>

        <Text style={styles.label}>Parent / guardian email</Text>
        <View style={[styles.inputRow, { minHeight: inputH }]}>
          <Ionicons name="mail-outline" size={16} color={authLook.muted} />
          <TextInput
            ref={emailRef}
            style={styles.input}
            value={guardianEmail}
            onChangeText={setGuardianEmail}
            placeholder="parent@email.com"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!loading}
            accessibilityLabel="Parent or guardian email"
          />
        </View>

        {emailVerified ? (
          <Text style={styles.verified}>Email verified</Text>
        ) : (
          <EmailOtpVerify
            compact
            email={guardianEmail}
            purpose="REGISTER"
            disabled={loading}
            onVerified={(token) => {
              setEmailToken(token);
              setVerifiedEmail(guardianEmail.trim().toLowerCase());
            }}
            onAccountExists={() => {
              const msg =
                "This email is already registered. Log in, then add another child from Parent Home.";
              setError(msg);
              if (Platform.OS !== "web") {
                Alert.alert("Account already exists", msg, [
                  {
                    text: "Go to login",
                    onPress: () => router.replace("/login?mode=parent" as never),
                  },
                  { text: "OK" },
                ]);
              }
            }}
          />
        )}

        <Text style={styles.label}>Password</Text>
        <View style={[styles.inputRow, { minHeight: inputH }]}>
          <Ionicons name="lock-closed-outline" size={16} color={authLook.muted} />
          <TextInput
            ref={passwordRef}
            style={[styles.input, { paddingRight: 4 }]}
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            placeholderTextColor="#9CA3AF"
            secureTextEntry={!showPassword}
            textContentType="newPassword"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => mobileRef.current?.focus()}
            editable={!loading}
            accessibilityLabel="Password"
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
              size={18}
              color={authLook.muted}
            />
          </Pressable>
        </View>

        <Text style={styles.label}>Mobile (optional)</Text>
        <View style={[styles.inputRow, { minHeight: inputH }]}>
          <CountryCodePicker
            value={countryIso}
            disabled={loading}
            onChange={setCountryIso}
          />
          <TextInput
            ref={mobileRef}
            style={styles.input}
            value={mobile}
            onChangeText={(v) => setMobile(sanitizeNationalInput(v))}
            placeholder="Leave blank if unsure"
            placeholderTextColor="#9CA3AF"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            returnKeyType="done"
            blurOnSubmit={false}
            onSubmitEditing={() => void onRegister()}
            editable={!loading}
            accessibilityLabel="Mobile number (optional)"
          />
        </View>

        <View style={styles.consentBox}>
          {!privacyMeta?.published ? (
            <Text style={styles.consentWarn} numberOfLines={2}>
              {privacyMeta?.message ??
                "Privacy Policy not published yet. Registration is disabled until an administrator publishes an approved policy."}
            </Text>
          ) : null}

          <ConsentRow
            dense
            checked={acceptTerms}
            onToggle={() => setAcceptTerms((v) => !v)}
            disabled={loading || !privacyMeta?.published}
            label="I accept the Terms of Service."
            linkLabel="View"
            onLink={() => router.push({ pathname: "/legal", params: { doc: "terms" } })}
          />
          <ConsentRow
            dense
            checked={acceptPrivacy}
            onToggle={() => setAcceptPrivacy((v) => !v)}
            disabled={loading || !privacyMeta?.published}
            label={`I accept the Privacy Policy${
              privacyMeta?.policy?.version ? ` (v${privacyMeta.policy.version})` : ""
            }.`}
            linkLabel="View"
            onLink={() => router.push({ pathname: "/legal", params: { doc: "privacy" } })}
          />
          <ConsentRow
            dense
            checked={parentalConsent}
            onToggle={() => setParentalConsent((v) => !v)}
            disabled={loading || !privacyMeta?.published}
            label="I am the parent/guardian and consent to manage my child’s account."
          />
        </View>

        {(fieldHint || error || info) && (
          <View
            style={[styles.messageBox, error ? styles.messageBoxError : null]}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
          >
            {fieldHint ? <Text style={styles.hint} numberOfLines={2}>{fieldHint}</Text> : null}
            {error ? <Text style={styles.error} numberOfLines={2}>{error}</Text> : null}
            {info ? <Text style={styles.info} numberOfLines={2}>{info}</Text> : null}
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create parent account"
          disabled={loading || !privacyMeta?.published || !emailVerified}
          onPress={() => void onRegister()}
          style={({ pressed }) => [
            styles.primaryBtn,
            (pressed || loading || !privacyMeta?.published || !emailVerified) && {
              opacity: 0.6,
            },
          ]}
        >
          <Text style={styles.primaryBtnText}>
            {loading ? "Creating…" : "Create parent account"}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to login"
          onPress={() => router.replace("/login?mode=parent" as never)}
          style={styles.softBtn}
        >
          <Text style={styles.softBtnText}>Already registered? Log in</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

function ConsentRow({
  checked,
  onToggle,
  disabled,
  label,
  linkLabel,
  onLink,
  dense,
}: {
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  label: string;
  linkLabel?: string;
  onLink?: () => void;
  dense?: boolean;
}) {
  return (
    <View style={[styles.consentRow, dense && { gap: 8 }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled: !!disabled }}
        disabled={disabled}
        onPress={onToggle}
        style={styles.checkHit}
      >
        <View
          style={[
            styles.checkbox,
            dense && { width: 18, height: 18, borderRadius: 5 },
            checked && styles.checkboxOn,
          ]}
        >
          {checked ? (
            <Text style={[styles.checkMark, dense && { fontSize: 10, lineHeight: 12 }]}>✓</Text>
          ) : null}
        </View>
      </Pressable>
      <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
        <Text style={[styles.consentLabel, dense && { fontSize: 11, lineHeight: 14 }]}>{label}</Text>
        {linkLabel && onLink ? (
          <Pressable onPress={onLink} disabled={disabled} hitSlop={6}>
            <Text style={[styles.consentLink, dense && { fontSize: 11 }]}>{linkLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: authLook.border,
  },
  backSpacer: { width: 36 },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: authLook.ink,
    textAlign: "left",
    width: "100%",
  },
  card: {
    backgroundColor: authLook.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: authLook.border,
  },
  label: {
    fontWeight: "600",
    color: authLook.ink,
    fontSize: 12,
    marginTop: 2,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: authLook.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: authLook.border,
    paddingHorizontal: 10,
    gap: 8,
  },
  input: {
    flex: 1,
    color: authLook.ink,
    fontSize: 14,
    fontWeight: "500",
    paddingVertical: 8,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
  },
  eyeBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  messageBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: authLook.border,
    gap: 2,
  },
  messageBoxError: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  hint: { color: authLook.parent, fontWeight: "600", fontSize: 12 },
  verified: { color: colors.success, fontWeight: "600", fontSize: 13 },
  error: { color: colors.danger, fontWeight: "600", fontSize: 12 },
  info: { color: authLook.muted, fontWeight: "500", fontSize: 12 },
  primaryBtn: {
    marginTop: 4,
    borderRadius: 12,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    backgroundColor: authLook.parent,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  softBtn: {
    alignItems: "center",
    paddingVertical: 6,
    minHeight: 28,
  },
  softBtnText: { color: authLook.parent, fontWeight: "600", fontSize: 13 },
  consentBox: {
    marginTop: 4,
    gap: 8,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: authLook.border,
  },
  consentWarn: { color: colors.danger, fontWeight: "600", fontSize: 12, lineHeight: 16 },
  consentRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  checkHit: { paddingTop: 1 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: authLook.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  checkboxOn: { backgroundColor: authLook.parent, borderColor: authLook.parent },
  checkMark: { color: "#fff", fontWeight: "700", fontSize: 11, lineHeight: 13 },
  consentLabel: { color: authLook.ink, fontSize: 12, lineHeight: 16, fontWeight: "500" },
  consentLink: {
    color: authLook.parent,
    fontWeight: "600",
    fontSize: 12,
    textDecorationLine: "underline",
  },
});
