import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getSkillsForPathway } from "../../../src/api/skills";
import { ApiError } from "../../../src/api/client";
import { Badge } from "../../../src/components/Badge";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { colors, gradients, spacing, typography } from "../../../src/theme/tokens";
import { PATHWAY_META } from "../../../src/types/pathway";
import type { Pathway } from "../../../src/types/pathway";
import type { Skill, SkillsDevelopmentResponse } from "../../../src/types/skills";

export default function SkillsDevelopment() {
  const { pathway } = useLocalSearchParams<{ pathway: Pathway }>();
  const [result, setResult] = useState<SkillsDevelopmentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!pathway) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await getSkillsForPathway(pathway);
        if (!cancelled) setResult(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Couldn't load your skills.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pathway, retryKey]);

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
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.eyebrow}>Based on your {PATHWAY_META[pathway].label} pathway</Text>
          <Text style={styles.heading}>Your Skills Development</Text>

          <SkillSection title="Core skills everyone develops" skills={result.core_skills} />

          <View style={styles.pathwaySection}>
            <Text style={styles.sectionTitle}>Skills relevant to your pathway</Text>
            <SkillSection title="Hard skills" skills={result.hard_skills} nested />
            <SkillSection title="Soft skills" skills={result.soft_skills} nested />
          </View>

          <PrimaryButton
            label="Go to my dashboard"
            variant="gold"
            onPress={() => router.replace("/home")}
            style={styles.cta}
          />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function SkillSection({
  title,
  skills,
  nested,
}: {
  title: string;
  skills: Skill[];
  nested?: boolean;
}) {
  if (skills.length === 0) return null;

  return (
    <View style={nested ? styles.nestedSection : styles.section}>
      <Text style={nested ? styles.nestedTitle : styles.sectionTitle}>{title}</Text>
      <View style={styles.chipRow}>
        {skills.map((skill) => (
          <Badge key={skill.id} label={skill.skill_name} showDot={false} inverse />
        ))}
      </View>
    </View>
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
    padding: spacing.xl,
    gap: spacing.lg,
  },
  eyebrow: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heading: {
    ...typography.h1,
    color: colors.textInverse,
  },
  section: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  pathwaySection: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  nestedSection: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textInverse,
  },
  nestedTitle: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  cta: {
    marginTop: spacing.lg,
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
