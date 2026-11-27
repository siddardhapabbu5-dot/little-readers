import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { shadow } from "../../theme";
import { authLook } from "./authLook";

const FEATURES = [
  { key: "learn", label: "Interactive\nLearning", tint: authLook.purple, icon: "book" as const },
  { key: "fun", label: "Fun\nActivities", tint: authLook.student, icon: "game-controller" as const },
  { key: "track", label: "Track\nProgress", tint: "#22C55E", icon: "trophy" as const },
  { key: "safe", label: "Safe for\nChildren", tint: "#FF6BA8", icon: "shield-checkmark" as const },
] as const;

type Props = { maxWidth?: number };

export function AuthFeatureRow({ maxWidth }: Props) {
  return (
    <View style={[styles.row, maxWidth ? { maxWidth, width: "100%" } : null]}>
      {FEATURES.map((f) => (
        <View key={f.key} style={styles.item}>
          <View style={[styles.icon, { backgroundColor: f.tint }]}>
            <Ionicons name={f.icon} size={18} color="#fff" />
          </View>
          <Text style={styles.label}>{f.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
    paddingHorizontal: 2,
  },
  item: { flex: 1, alignItems: "center", gap: 4 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    ...shadow.soft,
  },
  label: {
    textAlign: "center",
    fontSize: 9,
    fontWeight: "800",
    color: authLook.ink,
    lineHeight: 11,
  },
});
