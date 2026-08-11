import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { colors, radii, shadows } from "../theme/tokens";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "danger" | "gold";
  size?: "default" | "small";
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  variant = "primary",
  size = "default",
  style,
}: PrimaryButtonProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.02 }],
  }));

  const isDisabled = disabled || loading;
  const isGold = variant === "gold";

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 120 });
      }}
      onPressOut={() => {
        pressed.value = withTiming(0, { duration: 180 });
      }}
      hitSlop={size === "small" ? { top: 8, bottom: 8, left: 8, right: 8 } : undefined}
      style={style}
    >
      <Animated.View
        style={[
          styles.button,
          variant === "danger" && styles.buttonDanger,
          isGold && styles.buttonGold,
          size === "small" && styles.buttonSmall,
          animatedStyle,
          isDisabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={isGold ? colors.navy : colors.textInverse} />
        ) : (
          <Text
            style={[
              styles.label,
              isGold && styles.labelGold,
              size === "small" && styles.labelSmall,
            ]}
          >
            {label}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.navy,
    borderRadius: radii.pill,
    paddingVertical: 16,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.button,
  },
  buttonDanger: {
    backgroundColor: colors.coral,
  },
  buttonGold: {
    backgroundColor: colors.gold,
  },
  buttonSmall: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    minHeight: 36,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    color: colors.textInverse,
    fontWeight: "700",
    fontSize: 16,
  },
  labelGold: {
    color: colors.navy,
  },
  labelSmall: {
    fontSize: 13,
  },
});
