import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getResult } from "../../../src/api/assessments";
import { ApiError } from "../../../src/api/client";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { PathwayDonutChart } from "../../../src/components/PathwayDonutChart";
import { PathwayEmblem } from "../../../src/components/illustrations/PathwayEmblem";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, gradients, spacing, typography } from "../../../src/theme/tokens";
import { PATHWAY_META } from "../../../src/types/pathway";
import type { AssessmentResult } from "../../../src/types/pathway";

export default function AssessmentReveal() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const { token } = useAuth();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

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
  }, [attemptId, token, retryKey]);

  if (error) {
    return (
      <LinearGradient colors={gradients.navyDepth} style={styles.fill}>
        <SafeAreaView style={styles.fill}>
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <PrimaryButton
              label="Try Again"
              onPress={() => {
                setError(null);
                setRetryKey((key) => key + 1);
              }}
              variant="gold"
              style={styles.retryButton}
            />
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!result) {
    return (
      <LinearGradient colors={gradients.navyDepth} style={styles.fill}>
        <SafeAreaView style={styles.fill}>
          <View style={styles.center}>
            <ActivityIndicator color={colors.textInverse} />
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={gradients.navyDepth} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.content}>
          <Text style={styles.eyebrow}>Your primary pathway</Text>
          <PathwayEmblem pathway={result.primary_pathway} size={72} />
          <Text style={styles.primaryLabel}>{PATHWAY_META[result.primary_pathway].label}</Text>

          <View style={styles.chartWrap}>
            <PathwayDonutChart scores={result.scores} />
          </View>

          {result.secondary_strengths.length > 0 ? (
            <View style={styles.secondarySection}>
              <Text style={styles.secondaryTitle}>Secondary strengths</Text>
              <View style={styles.secondaryRow}>
                {result.secondary_strengths.map((pathway) => (
                  <View key={pathway} style={styles.secondaryItem}>
                    <PathwayEmblem pathway={pathway} size={28} />
                    <Text style={styles.secondaryLabel}>{PATHWAY_META[pathway].label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <PrimaryButton
            label="See your skills"
            variant="gold"
            onPress={() =>
              router.push({
                pathname: "/assessment/skills",
                params: { pathway: result.primary_pathway },
              })
            }
            style={styles.cta}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  eyebrow: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  primaryLabel: {
    ...typography.display,
    color: colors.textInverse,
    textAlign: "center",
  },
  chartWrap: {
    marginTop: spacing.lg,
  },
  secondarySection: {
    marginTop: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  secondaryTitle: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  secondaryRow: {
    flexDirection: "row",
    gap: spacing.lg,
  },
  secondaryItem: {
    alignItems: "center",
    gap: 6,
  },
  secondaryLabel: {
    color: colors.textInverse,
    fontSize: 12,
  },
  cta: {
    marginTop: spacing.xl,
    width: "100%",
  },
  errorText: {
    color: colors.textInverse,
    fontSize: 15,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
  },
  retryButton: {
    marginTop: spacing.lg,
    width: 160,
  },
});
