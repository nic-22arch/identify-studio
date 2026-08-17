import { StyleSheet, Text, View } from "react-native";

import { useCountUp } from "../hooks/useCountUp";
import { colors, radii, spacing } from "../theme/tokens";
import { PATHWAY_META, type Pathway } from "../types/pathway";
import { Card } from "./Card";
import { ProgressBar } from "./ProgressBar";

interface PathwayTileProps {
  label: string;
  pathway: Pathway;
  percentage: number;
}

/** A plain, uncluttered pathway stat: name big and left, score right, a
 * pathway-colored progress bar underneath. No card accent border — the bar
 * and number carry the pathway's color, the shell stays neutral. */
export function PathwayTile({ label, pathway, percentage }: PathwayTileProps) {
  const meta = PATHWAY_META[pathway];
  const animated = useCountUp(percentage);

  return (
    <Card style={styles.tile}>
      <Text style={styles.eyebrow}>{label}</Text>
      <View style={styles.row}>
        <Text style={styles.name} numberOfLines={1}>
          {meta.label}
        </Text>
        <Text style={[styles.percentage, { color: meta.color }]}>{Math.round(animated)}%</Text>
      </View>
      <ProgressBar percentage={animated} color={meta.color} />
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexBasis: "47%",
    flexGrow: 1,
    padding: spacing.md,
    gap: 8,
    borderRadius: radii.lg,
  },
  eyebrow: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  name: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  percentage: {
    fontSize: 17,
    fontWeight: "800",
  },
});
