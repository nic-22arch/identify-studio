import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, spacing, typography } from "../theme/tokens";
import { PrimaryButton } from "./PrimaryButton";

interface EmptyStateProps {
  illustration: ReactNode;
  title: string;
  body: string;
  ctaLabel?: string;
  onPressCta?: () => void;
}

export function EmptyState({ illustration, title, body, ctaLabel, onPressCta }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      {illustration}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {ctaLabel && onPressCta ? (
        <PrimaryButton label={ctaLabel} onPress={onPressCta} style={styles.cta} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    paddingVertical: 8,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: 6,
  },
  body: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  cta: {
    width: "100%",
    marginTop: spacing.lg,
  },
});
