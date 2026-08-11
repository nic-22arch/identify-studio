import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { useCountUp } from "../hooks/useCountUp";
import { colors, typography } from "../theme/tokens";
import { PATHWAY_META, type Pathway } from "../types/pathway";
import { Card } from "./Card";
import { ProgressBar } from "./ProgressBar";
import { PathwayEmblem } from "./illustrations/PathwayEmblem";

interface PathwayScoreCardProps {
  eyebrow: string;
  pathway: Pathway;
  percentage: number;
  /** "best" adds a gold achievement badge; "growth" tints the card mint and frames it as an opportunity, not a failing grade. */
  accent?: "best" | "growth";
}

export function PathwayScoreCard({ eyebrow, pathway, percentage, accent }: PathwayScoreCardProps) {
  const meta = PATHWAY_META[pathway];
  const animatedPercentage = useCountUp(percentage);

  return (
    <Card
      variant="dark"
      style={[
        styles.card,
        accent === "best" ? styles.bestBorder : null,
        accent === "growth" ? styles.growthBorder : null,
      ]}
    >
      {accent === "best" ? (
        <View style={styles.badge}>
          <Ionicons name="star" size={11} color={colors.navy} />
        </View>
      ) : null}
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <View style={styles.labelRow}>
        <PathwayEmblem pathway={pathway} size={18} />
        <Text style={styles.label} numberOfLines={2}>
          {meta.label}
        </Text>
      </View>
      <Text style={styles.percentage}>{Math.round(animatedPercentage)}%</Text>
      <ProgressBar percentage={animatedPercentage} color={accent === "growth" ? colors.mint : meta.color} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  bestBorder: {
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  growthBorder: {
    borderWidth: 1.5,
    borderColor: "rgba(52,211,153,0.45)",
  },
  badge: {
    position: "absolute",
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  eyebrow: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
    minHeight: 38,
  },
  label: {
    flex: 1,
    color: colors.textInverse,
    fontSize: 15,
    fontWeight: "600",
  },
  percentage: {
    ...typography.display,
    color: colors.textInverse,
    fontSize: 26,
    marginBottom: 10,
  },
});
