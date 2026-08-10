import type { PropsWithChildren } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radii, shadows } from "../theme/tokens";

interface CardProps extends PropsWithChildren {
  variant?: "light" | "dark";
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, variant = "light", style }: CardProps) {
  return (
    <View style={[styles.base, variant === "dark" ? styles.dark : styles.light, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.lg,
    padding: 20,
    ...shadows.card,
  },
  light: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dark: {
    backgroundColor: colors.navy,
  },
});
