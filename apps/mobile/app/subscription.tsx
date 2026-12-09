import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card, ErrorText, PrimaryButton, SoftButton, Title } from "../components/ui";
import { AuthGate } from "../components/AuthGate";
import { GooglePlaySubscribe } from "../components/GooglePlaySubscribe";
import { RequireParentGate } from "../components/RequireParentGate";
import { RegistrationSteps } from "../components/RegistrationSteps";
import { apiRequest, ApiError } from "../services/api";
import { ROLE_SETS } from "../services/auth-errors";
import { getActiveChild, getUser } from "../services/secure";
import { colors, radii, shadow } from "../theme";

type Plan = {
  purpose: string;
  label?: string;
  name?: string;
  code?: string;
  description?: string | null;
  totalPaise: number;
  amountPaise?: number;
  taxPaise?: number;
  currency: string;
  seatsPurchased?: number;
  includedSeats?: number;
  planId?: string;
  id?: string;
  durationMonths?: number;
  applicableLevel?: string;
};

function durationLabel(months?: number) {
  if (months === 1) return "Monthly";
  if (months === 3) return "3 Months";
  if (months === 6) return "6 Months";
  if (months === 12) return "1 Year";
  if (months && months > 0) return `${months} Months`;
  return "Plan";
}

/** Hide test stamps / raw codes — show a parent-friendly title. */
function planTitle(p: Plan) {
  const raw = (p.label ?? p.name ?? "").trim();
  const stripped = raw
    .replace(/\b\d{10,}\b/g, "")
    .replace(/\bL\d+\b/gi, "")
    .replace(/\b\d+mo\b/gi, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const looksTechnical =
    !stripped ||
    stripped.length < 3 ||
    /renamed/i.test(stripped) ||
    /^\d/.test(stripped);
  if (looksTechnical) return durationLabel(p.durationMonths);
  return stripped;
}

/**
 * Razorpay / Cashfree checkout on web and Android (server allows X-Client-Platform: android).
 * The iPhone app has no purchase path. Google Play remains an optional Android path when enabled.
 */
const WEB_CHECKOUT = Platform.OS !== "ios";

function formatAmount(minor: number, currency: string) {
  if (!currency || currency === "INR") return formatInr(minor);
  if (currency === "PHP") {
    const pesos = minor / 100;
    return `₱${pesos % 1 === 0 ? pesos.toLocaleString("en-PH") : pesos.toFixed(2)}`;
  }
  return `${currency} ${(minor / 100).toFixed(2)}`;
}

type Region = "IN" | "PH";

const REGIONS: { code: Region; label: string }[] = [
  { code: "IN", label: "India (₹)" },
  { code: "PH", label: "Philippines (₱)" },
];

function formatInr(paise: number) {
  const rupees = paise / 100;
  return rupees % 1 === 0
    ? `₹${rupees.toLocaleString("en-IN")}`
    : `₹${rupees.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
}

type Catalog = {
  enabled: boolean;
  plans: Plan[];
  note: string | null;
  dbCatalog?: boolean;
  /** Absent on servers without regional pricing. */
  suggestedRegion?: Region;
  regions?: Region[];
};

/** GET /subscriptions/children — each child's Learn Wise grade and whether it is paid for. */
type ChildGrade = {
  childId: string;
  displayName: string;
  gradeLabel: string;
  entitled: boolean;
  expiresAt: string | null;
  level: { id: string; code: string };
};

type Pay = {
  id: string;
  purpose: string;
  status: string;
  amountCents: number;
  currency: string;
  provider: string;
  seatsPurchased: number;
  createdAt: string;
  paidAt: string | null;
};

function planKey(p: Plan) {
  return p.planId ?? p.id ?? null;
}

/**
 * Students may open this route from Home/Learn/Games when learning is locked.
 * Purchase/management stays Parent-only — never call parent billing APIs with a
 * student JWT (those 401s clear the session via the global unauthorized handler).
 */
export default function SubscriptionScreen() {
  return (
    <AuthGate roles={ROLE_SETS.parentOrStudentBilling}>
      <SubscriptionRoleRouter />
    </AuthGate>
  );
}

function SubscriptionRoleRouter() {
  const [role, setRole] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void getUser<{ role: string }>().then((u) => {
      if (alive) setRole(u?.role ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (role === undefined) {
    return (
      <View style={styles.roleLoading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (role === "STUDENT") {
    return <StudentSubscriptionSafeView />;
  }

  return <ParentFamilySubscriptionScreen />;
}

/**
 * Student self-pay (Admin-created accounts): Grade 1 plans → agreements → web checkout.
 * Uses /student/payments/* only — never Parent billing APIs (those 401s clear the session).
 */
function StudentSubscriptionSafeView() {
  const router = useRouter();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const [access, setAccess] = useState<{
    displayName: string;
    entitled: boolean;
    hasLearningSeat: boolean;
    gradeLabel?: string;
    childId: string;
    level?: { id: string; code: string };
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setLoading(true);
        try {
          const status = await apiRequest<{
            childId: string;
            displayName: string;
            entitled: boolean;
            hasLearningSeat: boolean;
            gradeLabel?: string;
            level?: { id: string; code: string };
          }>("/student/payments/access");
          setAccess(status);
          if (status.entitled || status.hasLearningSeat) {
            setCatalog(null);
            setError(null);
            return;
          }
          if (!WEB_CHECKOUT) {
            setCatalog(null);
            setError(null);
            return;
          }
          const query = new URLSearchParams();
          query.set("region", region ?? "IN");
          const plans = await apiRequest<Catalog>(
            `/student/payments/plans?${query.toString()}`
          ).catch(() => null);
          if (plans && !region && plans.suggestedRegion && plans.suggestedRegion !== "IN") {
            setRegion(plans.suggestedRegion);
          }
          if (plans) {
            setCatalog(plans);
            setSelectedPlanId((cur) =>
              plans.plans.some((p) => planKey(p) === cur) ? cur : null
            );
          }
          setError(null);
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "Could not load subscription");
        } finally {
          setLoading(false);
        }
      })();
    }, [region])
  );

  const entitled = Boolean(access?.entitled || access?.hasLearningSeat);
  const selectedPlan = catalog?.plans?.find((p) => planKey(p) === selectedPlanId) ?? null;

  function continueToAgreements() {
    if (!access?.childId) {
      setError("Could not find your student account.");
      return;
    }
    if (!selectedPlanId) {
      setError("Choose a subscription plan first.");
      return;
    }
    setError(null);
    router.push(
      `/agreements?planId=${encodeURIComponent(selectedPlanId)}&childId=${encodeURIComponent(access.childId)}&region=${region ?? "IN"}`
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <SoftButton
          label="← Back"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(tabs)/home")
          }
        />
        <Title>Subscription</Title>
        <ErrorText>{error}</ErrorText>

        {loading ? <ActivityIndicator color={colors.primary} /> : null}

        {!loading && entitled ? (
          <Card style={{ gap: 12 }}>
            <Text style={styles.studentTitle}>Learning access is active</Text>
            <Text style={styles.note}>
              {access?.displayName ?? "Your"} {access?.gradeLabel ?? "Grade 1"} subscription is
              ready. You can go back to Home and start learning.
            </Text>
            <PrimaryButton
              label="Back to home"
              onPress={() => router.replace("/(tabs)/home")}
            />
          </Card>
        ) : null}

        {!loading && !entitled && !WEB_CHECKOUT ? (
          <Card style={{ gap: 12 }}>
            <Text style={styles.studentTitle}>Subscribe on the website</Text>
            <Text style={styles.note}>
              Open Learn Wise on your phone browser at siwiapp.shop/app, sign in with your Student
              ID, and complete payment there. Google Play billing for students is not available yet.
            </Text>
            <PrimaryButton
              label="Back to home"
              onPress={() => router.replace("/(tabs)/home")}
            />
          </Card>
        ) : null}

        {!loading && !entitled && WEB_CHECKOUT ? (
          <>
            <Card style={{ gap: 8 }}>
              <Text style={styles.studentTitle}>
                Unlock {access?.gradeLabel ?? "Grade 1"} for {access?.displayName ?? "you"}
              </Text>
              <Text style={styles.note}>
                Choose a plan, accept the agreements, and pay securely. No Parent PIN is needed.
              </Text>
            </Card>

            <View style={styles.chipRow}>
              {REGIONS.map((r) => {
                const on = (region ?? "IN") === r.code;
                return (
                  <Pressable
                    key={r.code}
                    onPress={() => setRegion(r.code)}
                    style={[styles.chip, on && styles.chipOn]}
                  >
                    <Text style={[styles.chipTitle, on && styles.chipTitleOn]}>{r.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {catalog?.plans?.length ? (
              <View style={{ gap: 10 }}>
                {catalog.plans.map((p) => {
                  const key = planKey(p);
                  if (!key) return null;
                  const on = selectedPlanId === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setSelectedPlanId(key)}
                      style={[styles.planCard, shadow.soft, on && styles.planCardOn]}
                    >
                      <Text style={styles.planName}>{planTitle(p)}</Text>
                      {p.description ? (
                        <Text style={styles.planDesc}>{p.description}</Text>
                      ) : null}
                      <Text style={styles.price}>
                        {formatAmount(p.totalPaise, p.currency)}
                      </Text>
                      {on ? <Text style={styles.selected}>✓ Selected</Text> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : catalog && !catalog.enabled ? (
              <Text style={styles.note}>
                {catalog.note ?? "Online payments are not open yet. Please try again later."}
              </Text>
            ) : !catalog ? (
              <Text style={styles.note}>No plans available right now.</Text>
            ) : null}

            <PrimaryButton
              label="Continue"
              onPress={continueToAgreements}
              disabled={!selectedPlan}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function ParentFamilySubscriptionScreen() {
  const router = useRouter();
  /** `setup=1` only after first-time Grade + Learning Phone; renewals open `/subscription` without it. */
  const { setup } = useLocalSearchParams<{ setup?: string }>();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [kids, setKids] = useState<ChildGrade[]>([]);
  // A subscription is bought for one child, for that child's current grade.
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  // null until the server suggests one from the parent's mobile number.
  const [region, setRegion] = useState<Region | null>(null);
  const [payments, setPayments] = useState<Pay[]>([]);
  const [adminList, setAdminList] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  /** Only show Google Play UI when the server has billing enabled — avoids a false “not open yet”. */
  const [googlePlayEnabled, setGooglePlayEnabled] = useState(false);
  const [playTester, setPlayTester] = useState<{ eligible: boolean; months: number } | null>(
    null
  );
  const [claimingTester, setClaimingTester] = useState(false);

  const refreshEntitlement = useCallback(async () => {
    const [me, history, childGrades] = await Promise.all([
      apiRequest("/subscriptions/me"),
      apiRequest<Pay[]>("/payments/me").catch(() => []),
      apiRequest<ChildGrade[]>("/subscriptions/children").catch(() => [] as ChildGrade[]),
    ]);
    setData(me);
    setPayments(history);
    setKids(childGrades);
  }, []);

  async function claimPlayTesterAccess() {
    if (!selectedChildId) {
      setError("Choose which child this tester access is for.");
      return;
    }
    setClaimingTester(true);
    setError(null);
    try {
      await apiRequest("/subscriptions/play-tester/claim", {
        method: "POST",
        body: JSON.stringify({ childId: selectedChildId }),
      });
      await refreshEntitlement();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not activate tester access");
    } finally {
      setClaimingTester(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        try {
          const me = await apiRequest("/subscriptions/me");
          setData(me);
          setLoadingCatalog(WEB_CHECKOUT);
          const [childGrades, history, playCfg, tester] = await Promise.all([
            apiRequest<ChildGrade[]>("/subscriptions/children").catch(() => [] as ChildGrade[]),
            apiRequest<Pay[]>("/payments/me").catch(() => []),
            Platform.OS === "android"
              ? apiRequest<{ enabled?: boolean }>("/payments/google-play/config").catch(() => null)
              : Promise.resolve(null),
            apiRequest<{ eligible: boolean; months: number }>("/subscriptions/play-tester/status").catch(
              () => null
            ),
          ]);
          setKids(childGrades);
          setGooglePlayEnabled(Boolean(playCfg?.enabled));
          setPlayTester(tester);
          const child = childGrades.find((c) => c.childId === selectedChildId) ?? childGrades[0];
          if (child && child.childId !== selectedChildId) setSelectedChildId(child.childId);
          const levelId = child?.level.id;
          const query = new URLSearchParams();
          if (levelId) query.set("levelId", levelId);
          query.set("region", region ?? "IN");
          const plans = WEB_CHECKOUT
            ? await apiRequest<Catalog>(`/payments/plans?${query.toString()}`).catch(() => null)
            : null;
          if (plans && !region && plans.suggestedRegion && plans.suggestedRegion !== "IN") {
            // Re-runs this effect with the suggested region's prices.
            setRegion(plans.suggestedRegion);
          }
          if (plans) {
            setCatalog(plans);
            setSelectedPlanId((cur) =>
              plans.plans.some((p) => planKey(p) === cur) ? cur : null
            );
          }
          setPayments(history);
          const user = await getUser<{ role: string }>();
          if (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") {
            setAdminList(await apiRequest("/subscriptions/admin"));
          }
          setError(null);
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "Failed");
        } finally {
          setLoadingCatalog(false);
        }
      })();
    }, [selectedChildId, region])
  );

  const sub = data?.subscription;

  const selectedPlan = catalog?.plans?.find((p) => planKey(p) === selectedPlanId) ?? null;

  function continueToAgreements() {
    if (!selectedChildId) {
      setError("Choose which child this subscription is for.");
      return;
    }
    if (!selectedPlanId) {
      setError("Choose a subscription plan first.");
      return;
    }
    setError(null);
    router.push(
      `/agreements?planId=${encodeURIComponent(selectedPlanId)}&childId=${encodeURIComponent(selectedChildId)}&region=${region ?? "IN"}`
    );
  }

  const selectedChild = kids.find((c) => c.childId === selectedChildId) ?? null;

  return (
      <RequireParentGate>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <SoftButton
            label="← Back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/parent"))}
          />
          {setup ? (
            <RegistrationSteps step={selectedPlanId ? 5 : 4} />
          ) : null}
          <Title>Subscription</Title>
          <ErrorText>{error}</ErrorText>

          <Card style={{ gap: 8 }}>
            {sub ? (
              <>
                <Row label="Plan" value={sub.plan} />
                <Row label="Status" value={sub.status} />
                {sub.management?.label ? <Row label="Billed via" value={sub.management.label} /> : null}
                <Row label="Started" value={new Date(sub.startedAt).toLocaleDateString()} />
                <Row
                  label={sub.renewsAt ? "Renews" : "Access until"}
                  value={new Date(sub.renewsAt ?? sub.expiresAt).toLocaleDateString()}
                />
                <Text
                  style={{
                    marginTop: 8,
                    fontWeight: "800",
                    color: data?.eligible ? colors.success : colors.danger,
                  }}
                >
                  {data?.eligible ? "Eligible for learning" : data?.reason}
                </Text>
              </>
            ) : (
              <Text>No subscription found.</Text>
            )}

            {data?.seats ? (
              <View style={{ gap: 6, marginTop: 8 }}>
                <Text style={styles.section}>Child seats</Text>
                <Row
                  label="Seats used"
                  value={`${data.seats.assigned}/${data.seats.capacity}`}
                />
                <Row label="Included" value={String(data.seats.included)} />
                <Row label="Add-on seats" value={String(data.seats.extra)} />
                <Row label="Available" value={String(data.seats.available)} />
                {(
                  data.seats.children as {
                    id: string;
                    displayName: string;
                    hasLearningSeat: boolean;
                  }[]
                )?.map((c) => (
                  <Text key={c.id} style={{ fontWeight: "700" }}>
                    {c.displayName}: {c.hasLearningSeat ? "Seat active" : "Needs seat"}
                  </Text>
                ))}
              </View>
            ) : null}

            <SoftButton label="Manage children / seats" onPress={() => router.push("/parent")} />
            {sub?.management?.instructions ? (
              <Text style={styles.note}>{sub.management.instructions}</Text>
            ) : null}
            {sub && data?.eligible && sub.status !== "CANCELLED" && sub.management?.canCancelHere ? (
              <SoftButton
                label="Cancel renewal"
                onPress={() => {
                  const run = () => {
                    void (async () => {
                      try {
                        const res = await apiRequest<{ message?: string }>(
                          "/subscriptions/cancel",
                          { method: "POST", body: JSON.stringify({}) }
                        );
                        setError(null);
                        const me = await apiRequest("/subscriptions/me");
                        setData(me);
                        const msg =
                          res.message ??
                          "Access continues until the current period ends.";
                        if (Platform.OS === "web") {
                          globalThis.alert?.(msg);
                        } else {
                          Alert.alert("Subscription cancelled", msg);
                        }
                      } catch (err) {
                        setError(
                          err instanceof ApiError
                            ? err.message
                            : "Could not cancel subscription"
                        );
                      }
                    })();
                  };
                  if (Platform.OS === "web") {
                    if (
                      globalThis.confirm?.(
                        "Cancel renewal? Access continues until expiry."
                      )
                    ) {
                      run();
                    }
                    return;
                  }
                  Alert.alert(
                    "Cancel renewal?",
                    "Access continues until the current period ends.",
                    [
                      { text: "Keep", style: "cancel" },
                      { text: "Cancel renewal", style: "destructive", onPress: run },
                    ]
                  );
                }}
              />
            ) : null}
          </Card>

          {Platform.OS !== "ios" ? (
            <Card style={{ gap: 10 }}>
              <Text style={styles.section}>Who is this subscription for?</Text>
              <Text style={styles.note}>
                Each subscription unlocks one child's current grade.
              </Text>
              {kids.length ? (
                <View style={styles.chipRow}>
                  {kids.map((c) => {
                    const on = c.childId === selectedChildId;
                    return (
                      <Pressable
                        key={c.childId}
                        onPress={() => {
                          setSelectedChildId(c.childId);
                          setSelectedPlanId(null);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        style={[styles.chip, on && styles.chipOn]}
                      >
                        <Text style={[styles.chipTitle, on && styles.chipTitleOn]}>{c.displayName}</Text>
                        <Text style={[styles.chipMeta, on && styles.chipMetaOn]}>
                          {c.gradeLabel.split(" – ")[0]}
                          {c.entitled && c.expiresAt
                            ? ` · until ${new Date(c.expiresAt).toLocaleDateString()}`
                            : c.entitled
                              ? " · active"
                              : ""}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <>
                  <Text style={styles.note}>Add a child first, then choose a plan for them.</Text>
                  <SoftButton label="Add a child" onPress={() => router.push("/parent")} />
                </>
              )}
            </Card>
          ) : null}

          {playTester?.eligible && selectedChild && !selectedChild.entitled ? (
            <Card style={{ gap: 10 }}>
              <Text style={styles.section}>Google Play tester access</Text>
              <Text style={styles.note}>
                This Parent email is on the closed-testing list. Activate free{" "}
                {selectedChild.gradeLabel.split(" – ")[0]} access for {selectedChild.displayName} (
                {playTester.months} months). Paid Razorpay checkout stays available for other
                accounts.
              </Text>
              <PrimaryButton
                label="Activate free tester access"
                onPress={() => void claimPlayTesterAccess()}
                loading={claimingTester}
                disabled={!selectedChildId}
              />
            </Card>
          ) : null}

          {Platform.OS === "android" && googlePlayEnabled ? (
            <GooglePlaySubscribe
              currentProductId={sub?.provider === "google_play" ? sub.productId ?? null : null}
              childId={selectedChildId}
              onEntitlementChanged={refreshEntitlement}
            />
          ) : null}

          {Platform.OS === "ios" ? (
            <Card style={{ gap: 6 }}>
              <Text style={styles.section}>Subscription</Text>
              <Text style={styles.note}>
                Subscriptions can't be purchased in the iPhone app yet. If your family already
                has a subscription, sign in with the same parent account to use it here.
              </Text>
            </Card>
          ) : null}

          {WEB_CHECKOUT ? (
          <Card style={{ gap: 14 }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.section}>Choose a plan</Text>
              <Text style={styles.note}>
                {selectedChild
                  ? `Plans for ${selectedChild.displayName} · ${selectedChild.gradeLabel}.`
                  : "Choose a child above, then select a subscription duration."}
              </Text>
            </View>

            {loadingCatalog ? (
              <Text style={styles.note}>Loading plans…</Text>
            ) : null}

            {catalog?.regions && catalog.regions.length > 1 ? (
              <View style={{ gap: 8 }}>
                <Text style={styles.fieldLabel}>Paying from</Text>
                <View style={styles.chipRow}>
                  {REGIONS.filter((r) => catalog.regions?.includes(r.code)).map((r) => {
                    const on = (region ?? "IN") === r.code;
                    return (
                      <Pressable
                        key={r.code}
                        onPress={() => setRegion(r.code)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        style={[styles.chip, on && styles.chipOn]}
                      >
                        <Text style={[styles.chipTitle, on && styles.chipTitleOn]}>{r.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {catalog?.plans?.length ? (
              <View style={{ gap: 10 }}>
                {[...catalog.plans]
                  .sort(
                    (a, b) =>
                      (a.durationMonths ?? 999) - (b.durationMonths ?? 999)
                  )
                  .map((p) => {
                  const id = planKey(p);
                  const key = id ?? p.code ?? p.purpose;
                  const on = id != null && id === selectedPlanId;
                  const title = planTitle(p);
                  const duration = durationLabel(p.durationMonths);
                  const desc =
                    p.description?.trim() &&
                    p.description.trim().toLowerCase() !== title.toLowerCase()
                      ? p.description.trim()
                      : null;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => id && setSelectedPlanId(id)}
                      disabled={!id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      style={[styles.planCard, shadow.soft, on && styles.planCardOn]}
                    >
                      <View style={styles.planTop}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>{duration}</Text>
                          </View>
                          <Text style={styles.planName}>{title}</Text>
                          {desc ? (
                            <Text style={styles.planDesc} numberOfLines={2}>
                              {desc}
                            </Text>
                          ) : (
                            <Text style={styles.planDesc}>
                              Full access for {duration.toLowerCase()}
                            </Text>
                          )}
                        </View>
                        <View style={styles.priceBlock}>
                          <Text style={styles.price}>{formatAmount(p.totalPaise, p.currency)}</Text>
                          {p.taxPaise && p.taxPaise > 0 ? (
                            <Text style={styles.priceNote}>incl. tax</Text>
                          ) : (
                            <Text style={styles.priceNote}>total</Text>
                          )}
                        </View>
                      </View>
                      {on ? <Text style={styles.selected}>✓ Selected</Text> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.note}>
                {catalog?.note ??
                  "No published subscription plans for this level."}
              </Text>
            )}

            <Text style={styles.checkoutHint}>
              {selectedPlan
                ? `${planTitle(selectedPlan)} · ${formatAmount(selectedPlan.totalPaise, selectedPlan.currency)}. Next: review agreements, then pay securely online.`
                : "Tap a plan to select it."}
            </Text>
            <PrimaryButton
              label="Continue"
              onPress={continueToAgreements}
              disabled={!selectedPlanId || !selectedChildId || catalog?.enabled === false}
            />
            {catalog?.enabled === false ? (
              <Text style={styles.checkoutHint}>Online payments are not open yet.</Text>
            ) : null}
          </Card>
          ) : null}

          <Card style={{ gap: 8 }}>
            <Text style={styles.section}>Payment history</Text>
            {!payments.length ? (
              <Text style={styles.note}>No payments yet.</Text>
            ) : (
              payments.slice(0, 20).map((p) => (
                <View key={p.id} style={styles.payRow}>
                  <Text style={{ fontWeight: "700", flex: 1 }}>
                    {new Date(p.paidAt ?? p.createdAt).toLocaleDateString()} · {p.status} ·{" "}
                    {formatAmount(p.amountCents, p.currency)}
                    {p.provider === "google_play" ? " · Google Play" : ""}
                    {p.seatsPurchased ? ` · +${p.seatsPurchased} seats` : ""}
                  </Text>
                  {p.status === "SUCCEEDED" && (p.provider === "razorpay" || p.provider === "cashfree") ? (
                    <SoftButton label="Receipt" onPress={() => router.push(`/receipt/${p.id}`)} />
                  ) : null}
                </View>
              ))
            )}
          </Card>

          {adminList ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.section}>Admin overview</Text>
              <SoftButton
                label="Open seat grant / revoke"
                onPress={() => router.push("/admin-seats")}
              />
              {adminList.slice(0, 15).map((s) => (
                <Card key={s.id}>
                  <Text style={{ fontWeight: "700" }}>
                    {s.user?.email} · {s.plan} · {s.status}
                  </Text>
                  {s.seats ? (
                    <Text>
                      Seats {s.seats.assigned}/{s.seats.capacity} · extra {s.seats.extra}
                    </Text>
                  ) : null}
                </Card>
              ))}
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
      </RequireParentGate>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  roleLoading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  section: { fontWeight: "800", fontSize: 16, color: colors.text },
  studentTitle: { fontWeight: "800", fontSize: 17, color: colors.text, lineHeight: 24 },
  studentStatus: { fontWeight: "700", color: colors.primaryDark, lineHeight: 22 },
  note: { color: colors.textMuted, lineHeight: 20 },
  fieldLabel: {
    fontWeight: "700",
    fontSize: 13,
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "transparent",
    minWidth: 108,
  },
  chipOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  chipTitle: { fontWeight: "800", color: colors.primaryDark, fontSize: 14 },
  chipTitleOn: { color: "#fff" },
  chipMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  chipMetaOn: { color: "rgba(255,255,255,0.85)" },
  planCard: {
    backgroundColor: "#fff",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  planCardOn: { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.primarySoft },
  selected: { color: colors.primaryDark, fontWeight: "800", marginTop: 8 },
  payRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  planTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.mintSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  badgeText: {
    color: colors.mintDeep,
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.2,
  },
  planName: {
    fontWeight: "800",
    fontSize: 17,
    color: colors.text,
  },
  planDesc: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  priceBlock: { alignItems: "flex-end", minWidth: 88 },
  price: {
    fontWeight: "800",
    fontSize: 20,
    color: colors.primaryDark,
  },
  priceNote: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  checkoutHint: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  label: { color: colors.textMuted, fontWeight: "600" },
  value: { color: colors.text, fontWeight: "800" },
});
