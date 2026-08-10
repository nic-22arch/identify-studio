import type { PropsWithChildren } from "react";
import { StyleSheet, View, type ColorValue } from "react-native";

import { colors } from "../theme/tokens";

interface ScreenBackgroundProps extends PropsWithChildren {
  color?: ColorValue;
}

export function ScreenBackground({ children, color = colors.background }: ScreenBackgroundProps) {
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: color }]}>{children}</View>;
}
