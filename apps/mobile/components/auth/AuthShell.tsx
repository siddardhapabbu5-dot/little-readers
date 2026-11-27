import { useEffect, useState, type ReactNode } from "react";
import {
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScroll } from "../keyboard";
import { authLook } from "./authLook";

type Props = {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  preferFitScreen?: boolean;
  bounces?: boolean;
};

/** Plain auth shell — soft solid gradient, no scene art. */
export function AuthShell({
  children,
  contentStyle,
  preferFitScreen = false,
  bounces = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const availableH = winH - insets.top - insets.bottom;
  const short = availableH < 760;
  const veryShort = availableH < 680;
  const exceptionalShort = availableH < 600;
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showEvt = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hideEvt = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      showEvt.remove();
      hideEvt.remove();
    };
  }, []);

  const allowScroll = !preferFitScreen || keyboardOpen || exceptionalShort;
  const topPad = insets.top + (preferFitScreen ? 8 : veryShort ? 12 : short ? 16 : 24);
  const bottomPad = Math.max(insets.bottom, 8) + (preferFitScreen ? 8 : 16);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[authLook.pageTop, authLook.pageBottom]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <KeyboardAwareScroll
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topPad,
            paddingBottom: bottomPad,
            ...(preferFitScreen && !keyboardOpen
              ? { flexGrow: 1, minHeight: availableH }
              : { flexGrow: 1 }),
          },
          contentStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={allowScroll}
        scrollEnabled={allowScroll}
        bounces={bounces && allowScroll}
        overScrollMode="never"
      >
        {children}
      </KeyboardAwareScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: authLook.pageTop },
  scroll: { flex: 1, width: "100%" },
  content: {
    paddingHorizontal: 20,
    width: "100%",
    alignItems: "center",
  },
});
