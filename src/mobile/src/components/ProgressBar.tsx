import { StyleSheet, View } from "react-native";

import { colors } from "../theme/tokens";

interface ProgressBarProps {
  percentage: number;
  color?: string;
}

export function ProgressBar({ percentage, color = colors.navy }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));

  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.trackFill,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
