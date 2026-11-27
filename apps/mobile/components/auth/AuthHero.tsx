import { Image, StyleSheet, View } from "react-native";

const BOY = require("../../assets/auth-hero-boy-thumb.jpg");
const FAMILY = require("../../assets/auth-hero-family.jpg");

type Props = {
  variant: "student" | "parent";
  size?: number;
};

/**
 * Character hero in normal flex flow (not absolute) so it cannot cover the form.
 * JPG sits on sky-matching colour so opaque edges blend with the meadow wash.
 */
export function AuthHero({ variant, size = 148 }: Props) {
  return (
    <View style={[styles.wrap, { width: size + 16, height: size + 8 }]}>
      <Image
        source={variant === "student" ? BOY : FAMILY}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
});
