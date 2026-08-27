import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getResult } from "../../../src/api/shsAssessment";
import { ApiError } from "../../../src/api/client";
import { Card } from "../../../src/components/Card";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, radii, spacing, typography } from "../../../src/theme/tokens";
import { SHS_TRACK_META } from "../../../src/types/shsAssessment";
import type { SHSAssessmentResult } from "../../../src/types/shsAssessment";

export default function SHSAssessmentReveal() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const { token } = useAuth();
  const [result, setResult] = useState<SHSAssessmentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId || !token) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await getResult(attemptId, token);
        if (!cancelled) setResult(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Couldn't load your result.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attemptId, token]);

  if (error) {
    return (
      <SafeAreaView style={styles.fill}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!result) {
    return (
      <SafeAreaView style={styles.fill}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.navy} />
        </View>
      </SafeAreaView>
    );
  }

  const primary = SHS_TRACK_META[result.primary_track];

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Your recommended SHS course pathway</Text>

        <Card variant="dark" style={[styles.primaryCard, { borderColor: primary.color }]}>
          <View style={[styles.colorDot, { backgroundColor: primary.color }]} />
          <Text style={styles.primaryLabel}>{primary.label}</Text>
          <Text style={styles.primaryDescription}>{primary.description}</Text>
        </Card>

        {result.secondary_strengths.length > 0 ? (
          <View style={styles.secondarySection}>
            <Text style={styles.secondaryTitle}>Also worth exploring</Text>
            {result.secondary_strengths.map((track) => {
              const meta = SHS_TRACK_META[track];
              return (
                <View key={track} style={styles.secondaryRow}>
                  <View style={[styles.colorDotSmall, { backgroundColor: meta.color }]} />
                  <Text style={styles.secondaryLabel}>{meta.label}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <PrimaryButton
          label="Go to my dashboard"
          variant="gold"
          onPress={() => router.replace("/home")}
          style={styles.cta}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  eyebrow: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  primaryCard: {
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 2,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  colorDotSmall: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  primaryLabel: {
    ...typography.h1,
    color: colors.textInverse,
    textAlign: "center",
  },
  primaryDescription: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  secondarySection: {
    gap: spacing.sm,
  },
  secondaryTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  secondaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
  },
  secondaryLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  cta: {
    marginTop: spacing.md,
    width: "100%",
  },
  errorText: {
    color: colors.coral,
    fontSize: 15,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
  },
});
