import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { colors, radii } from "../theme/tokens";

interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: "navy" | "gold";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Outlined pill button — transparent fill, 1px border. Pairs with PrimaryButton
 * wherever a screen needs a non-primary action (e.g. "Join" / "Details"). */
export function SecondaryButton({ label, onPress, variant = "navy", disabled, style }: SecondaryButtonProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.02 }],
  }));

  const isGold = variant === "gold";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 120 });
      }}
      onPressOut={() => {
        pressed.value = withTiming(0, { duration: 180 });
      }}
      style={style}
    >
      <Animated.View
        style={[
          styles.button,
          isGold ? styles.buttonGold : styles.buttonNavy,
          animatedStyle,
          disabled && styles.disabled,
        ]}
      >
        <Text style={[styles.label, isGold ? styles.labelGold : styles.labelNavy]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.pill,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 20,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  buttonNavy: {
    borderColor: colors.navy,
  },
  buttonGold: {
    borderColor: colors.gold,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontWeight: "700",
    fontSize: 14,
  },
  labelNavy: {
    color: colors.navy,
  },
  labelGold: {
    color: colors.gold,
  },
});
