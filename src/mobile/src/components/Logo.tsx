import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../theme/tokens";
import { PathwayMark } from "./illustrations/PathwayMark";

interface LogoProps {
  size?: "md" | "lg";
}

export function Logo({ size = "md" }: LogoProps) {
  const markSize = size === "lg" ? 56 : 38;
  const fontSize = size === "lg" ? 32 : 22;

  return (
    <View style={styles.row}>
      <PathwayMark size={markSize} />
      <Text style={[styles.wordmark, { fontSize }]}>
        IDENTIFY
        <Text style={styles.wordmarkAccent}>Hub</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wordmark: {
    fontFamily: fonts.headlineExtraBold,
    fontWeight: "800",
    letterSpacing: 0.3,
    color: colors.textPrimary,
  },
  wordmarkAccent: {
    color: colors.gold,
  },
});
