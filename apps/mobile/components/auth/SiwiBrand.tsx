import { StyleSheet, Text, View } from "react-native";
import { authLook } from "./authLook";

type Props = {
  dense?: boolean;
  compact?: boolean;
  showSlogan?: boolean;
  brandSize?: number;
  learnWiseSize?: number;
  inline?: boolean;
};

function SiwiLetters({ size }: { size: number }) {
  return (
    <Text style={[styles.siwi, { fontSize: size }]}>
      <Text style={{ color: authLook.siwiS }}>S</Text>
      <Text style={{ color: authLook.siwiI1 }}>i</Text>
      <Text style={{ color: authLook.siwiW }}>w</Text>
      <Text style={{ color: authLook.siwiI2 }}>i</Text>
    </Text>
  );
}

/** Plain brand mark — text only, no ribbons or cards. */
export function SiwiBrand({
  dense = false,
  compact = false,
  showSlogan = !dense,
  brandSize = dense ? 28 : compact ? 34 : 40,
  learnWiseSize = dense ? 13 : compact ? 14 : 15,
  inline = true,
}: Props) {
  return (
    <View
      style={[styles.wrap, compact && styles.wrapCompact, dense && styles.wrapDense]}
      accessibilityRole="header"
      accessibilityLabel="Siwi LearnWise. Read, Spell, Learn, Succeed."
    >
      <View style={[styles.row, !inline && styles.col]}>
        <SiwiLetters size={brandSize} />
        <Text style={[styles.learnWise, { fontSize: learnWiseSize }]}>LearnWise</Text>
      </View>
      {showSlogan ? (
        <Text style={styles.sloganText}>Read · Spell · Learn · Succeed</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 4,
  },
  wrapCompact: { gap: 3 },
  wrapDense: { gap: 0 },
  row: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  col: {
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  siwi: {
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  learnWise: {
    color: authLook.purple,
    fontWeight: "700",
  },
  sloganText: {
    color: authLook.muted,
    fontWeight: "500",
    fontSize: 12,
  },
});
