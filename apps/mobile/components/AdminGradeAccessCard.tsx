import { createElement, useState } from "react";
import { Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { Card, SoftButton } from "./ui";
import { apiRequest, ApiError } from "../services/api";
import { colors } from "../theme";

function toIsoDate(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function defaultToDate() {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  d.setDate(d.getDate() - 1);
  return toIsoDate(d);
}

function DatePickerField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <View style={styles.dateField}>
      <Text style={styles.dateLabel}>{label}</Text>
      {Platform.OS === "web" ? (
        createElement("input", {
          type: "date",
          value,
          onChange: (e: { target?: { value?: string } }) => onChange(e?.target?.value ?? ""),
          style: {
            borderWidth: 1,
            borderStyle: "solid",
            borderColor: colors.border,
            borderRadius: 10,
            padding: "8px 10px",
            fontSize: 14,
            color: colors.text,
            backgroundColor: "#fff",
            minWidth: 145,
          },
        })
      ) : (
        <TextInput
          style={styles.dateInput}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textMuted}
          value={value}
          onChangeText={onChange}
          autoCapitalize="none"
          autoCorrect={false}
        />
      )}
    </View>
  );
}

type GradeSub = {
  id: string;
  plan: string;
  status: string;
  startedAt: string | null;
  expiresAt: string;
  eligible: boolean;
  gradeLabel: string | null;
};

/** Admin-facing dates as DD/MM/YYYY (e.g. 09/12/2026). */
function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
type ChildAccess = {
  childId: string;
  displayName: string;
  level: { id: string; code: string };
  gradeLabel: string;
  entitled: boolean;
  via: string | null;
  expiresAt: string | null;
  gradeSubscriptions: GradeSub[];
};

type LookupResult = {
  parent: { name: string; email: string };
  children: ChildAccess[];
  matchedStudentLoginId?: string;
  matchedChildId?: string;
};

/** Test-only grade entitlement: ₹0 admin grant for one child in their own grade; no gateway is called. */
export function AdminGradeAccessCard() {
  const [query, setQuery] = useState("");
  const [parentName, setParentName] = useState<string | null>(null);
  const [matchedStudentId, setMatchedStudentId] = useState<string | null>(null);
  const [matchedChildId, setMatchedChildId] = useState<string | null>(null);
  const [children, setChildren] = useState<ChildAccess[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fromDate, setFromDate] = useState(() => toIsoDate(new Date()));
  const [toDate, setToDate] = useState(() => defaultToDate());

  async function lookup() {
    const trimmed = query.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const data = await apiRequest<LookupResult>(
        `/subscriptions/admin/grade-access?q=${encodeURIComponent(trimmed)}`
      );
      setParentName(`${data.parent.name} · ${data.parent.email}`);
      setMatchedStudentId(data.matchedStudentLoginId ?? null);
      setMatchedChildId(data.matchedChildId ?? null);
      setChildren(data.children);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Lookup failed");
      setChildren([]);
      setParentName(null);
      setMatchedStudentId(null);
      setMatchedChildId(null);
    } finally {
      setBusy(false);
    }
  }

  async function grant(child: ChildAccess, months: number) {
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/subscriptions/admin/grade-grant", {
        method: "POST",
        body: JSON.stringify({ childId: child.childId, levelId: child.level.id, months }),
      });
      setInfo(
        `${child.displayName}: ${child.gradeLabel.split(" – ")[0]} access granted for ${months} month(s).`
      );
      await lookup();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Grant failed");
    } finally {
      setBusy(false);
    }
  }

  async function grantCustomDates(child: ChildAccess) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
      setError("Pick both From and To dates.");
      return;
    }
    if (toDate < fromDate) {
      setError("To (Expiry) date must be on or after From (Activation) date.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/subscriptions/admin/grade-grant", {
        method: "POST",
        body: JSON.stringify({
          childId: child.childId,
          levelId: child.level.id,
          startDate: fromDate,
          endDate: toDate,
        }),
      });
      setInfo(
        `${child.displayName}: access granted from ${formatDate(`${fromDate}T00:00:00`)} to ${formatDate(`${toDate}T00:00:00`)}.`
      );
      await lookup();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Grant failed");
    } finally {
      setBusy(false);
    }
  }

  async function expire(child: ChildAccess, sub: GradeSub) {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/subscriptions/admin/grade-subscriptions/${sub.id}/expire`, {
        method: "POST",
        body: "{}",
      });
      setInfo(`${child.displayName}: ${sub.plan} expired.`);
      await lookup();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Expire failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ gap: 8 }}>
      <Text style={styles.title}>Grade access (test entitlements)</Text>
      <Text style={styles.note}>
        Grants a ₹0 subscription for one child in that child's own grade. No payment gateway is
        used; for local testing and support only. Search by parent email or Student ID (e.g.
        JASON2015). 1 month = activation day through the day before the same date next month
        (e.g. 09/12/2026 to 08/01/2027). Dates are DD/MM/YYYY.
      </Text>
      <TextInput
        style={styles.input}
        placeholder="Parent email or Student ID"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => void lookup()}
        accessibilityLabel="Parent email or Student ID"
      />
      <SoftButton label={busy ? "Loading…" : "Find children"} onPress={() => void lookup()} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}
      {parentName ? <Text style={styles.row}>{parentName}</Text> : null}
      {matchedStudentId ? (
        <Text style={styles.info}>Matched Student ID: {matchedStudentId}</Text>
      ) : null}
      {children.map((c) => {
        const isMatch = matchedChildId === c.childId;
        return (
          <View key={c.childId} style={[styles.child, isMatch && styles.childMatch]}>
            <Text style={styles.name}>
              {c.displayName} · {c.gradeLabel}
              {isMatch ? " · matched" : ""}
            </Text>
            <Text style={c.entitled ? styles.row : styles.error}>
              {c.entitled
                ? `Access via ${
                    c.via === "GRADE"
                      ? "grade subscription"
                      : c.via === "LEGACY_FAMILY"
                        ? "family plan"
                        : "staff"
                  }`
                : "No access to this grade"}
            </Text>
            {c.entitled && c.expiresAt ? (
              <Text style={styles.row}>Access ends: {formatDate(c.expiresAt)}</Text>
            ) : null}
            {c.gradeSubscriptions.map((s) => (
              <View key={s.id} style={styles.subBlock}>
                <Text style={styles.subTitle}>
                  {s.plan} · {s.status}
                  {s.eligible ? "" : " (not active)"}
                </Text>
                <Text style={styles.row}>
                  Access period: {formatDate(s.startedAt)} to {formatDate(s.expiresAt)}
                </Text>
                <Text style={styles.row}>Activation date: {formatDate(s.startedAt)}</Text>
                <Text style={styles.row}>Expiry date: {formatDate(s.expiresAt)}</Text>
                {s.eligible ? (
                  <SoftButton label="Expire now" onPress={() => void expire(c, s)} />
                ) : null}
              </View>
            ))}
            <View style={styles.customBox}>
              <Text style={styles.subTitle}>Manual dates (calendar)</Text>
              <View style={styles.dateRow}>
                <DatePickerField label="From (Activation)" value={fromDate} onChange={setFromDate} />
                <DatePickerField label="To (Expiry)" value={toDate} onChange={setToDate} />
              </View>
              <SoftButton
                label="Grant selected dates"
                onPress={() => void grantCustomDates(c)}
              />
            </View>
            <View style={styles.actions}>
              <SoftButton label="Grant 1 month" onPress={() => void grant(c, 1)} />
              <SoftButton label="Grant 12 months" onPress={() => void grant(c, 12)} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontWeight: "800", fontSize: 16, color: colors.text },
  note: { color: colors.textMuted, fontSize: 13 },
  row: { color: colors.textMuted, fontSize: 13 },
  name: { fontWeight: "800", color: colors.text },
  info: { color: colors.primary, fontSize: 13 },
  error: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  child: { gap: 4, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
  childMatch: { backgroundColor: colors.primarySoft, borderRadius: 10, padding: 8 },
  subBlock: { gap: 2, paddingTop: 4 },
  subTitle: { fontWeight: "700", color: colors.text, fontSize: 13 },
  customBox: { gap: 8, paddingTop: 8 },
  dateRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  dateField: { gap: 4 },
  dateLabel: { fontSize: 12, fontWeight: "700", color: colors.textMuted },
  dateInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: colors.text,
    backgroundColor: "#fff",
    minWidth: 130,
  },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", paddingTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: colors.text,
    backgroundColor: "#fff",
  },
});
