import { StyleSheet, Text, View } from "react-native";

import { colors, typography } from "../theme/tokens";
import { PATHWAY_META, type Pathway } from "../types/pathway";
import { Card } from "./Card";
import { ProgressBar } from "./ProgressBar";
import { PathwayEmblem } from "./illustrations/PathwayEmblem";

interface PathwayScoreCardProps {
  eyebrow: string;
  pathway: Pathway;
  percentage: number;
}

export function PathwayScoreCard({ eyebrow, pathway, percentage }: PathwayScoreCardProps) {
  const meta = PATHWAY_META[pathway];

  return (
    <Card variant="dark" style={styles.card}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <View style={styles.labelRow}>
        <PathwayEmblem pathway={pathway} size={18} />
        <Text style={styles.label} numberOfLines={2}>
          {meta.label}
        </Text>
      </View>
      <Text style={styles.percentage}>{Math.round(percentage)}%</Text>
      <ProgressBar percentage={percentage} color={meta.color} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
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
