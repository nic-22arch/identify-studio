import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getStudentDashboard, overrideAssessmentResult } from "../../../../src/api/admin";
import { ApiError } from "../../../../src/api/client";
import { Badge } from "../../../../src/components/Badge";
import { Card } from "../../../../src/components/Card";
import { PrimaryButton } from "../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../src/components/Skeleton";
import { TextField } from "../../../../src/components/TextField";
import { useAuth } from "../../../../src/hooks/useAuth";
import { colors, spacing } from "../../../../src/theme/tokens";
import { PATHWAYS, PATHWAY_META, type Pathway } from "../../../../src/types/pathway";

export default function AdminStudentResult() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<Pathway, string>>({
    smet: "0",
    music_and_movement: "0",
    academia: "0",
    creative_art: "0",
  });
  const [primaryPathway, setPrimaryPathway] = useState<Pathway>("smet");
  const [secondaryStrengths, setSecondaryStrengths] = useState<Pathway[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !studentId) return;
    let cancelled = false;
    (async () => {
      try {
        const dashboard = await getStudentDashboard(studentId, token);
        if (cancelled) return;
        setAttemptId(dashboard.result.attempt_id);
        setScores(
          Object.fromEntries(
            dashboard.result.scores.map((s) => [s.pathway, String(s.percentage)]),
          ) as Record<Pathway, string>,
        );
        setPrimaryPathway(dashboard.result.primary_pathway);
        setSecondaryStrengths(dashboard.result.secondary_strengths);
      } catch (err) {
        if (!cancelled && err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, studentId]);

  const toggleSecondary = (pathway: Pathway) => {
    setSecondaryStrengths((prev) =>
      prev.includes(pathway) ? prev.filter((p) => p !== pathway) : [...prev, pathway],
    );
  };

  const handleSave = async () => {
    if (!token || !attemptId) return;
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await overrideAssessmentResult(
        attemptId,
        {
          scores: Object.fromEntries(
            PATHWAYS.map((p) => [p, Number(scores[p])]),
          ) as Partial<Record<Pathway, number>>,
          primary_pathway: primaryPathway,
          secondary_strengths: secondaryStrengths,
        },
        token,
      );
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Assessment Result" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={200} radius={22} />
        </View>
      ) : notFound ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>This student hasn&apos;t completed the IDENTIFY Assessment yet.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.formCard}>
            <Text style={styles.label}>Pathway Scores</Text>
            {PATHWAYS.map((pathway) => (
              <View key={pathway} style={styles.scoreRow}>
                <Text style={styles.scoreLabel}>{PATHWAY_META[pathway].label}</Text>
                <TextField
                  placeholder="0"
                  value={scores[pathway]}
                  onChangeText={(v) => setScores((prev) => ({ ...prev, [pathway]: v }))}
                  keyboardType="numeric"
                  style={styles.scoreInput}
                />
              </View>
            ))}

            <Text style={styles.label}>Primary Pathway</Text>
            <View style={styles.badgeRow}>
              {PATHWAYS.map((pathway) => (
                <Badge
                  key={pathway}
                  label={PATHWAY_META[pathway].label}
                  showDot={false}
                  selected={primaryPathway === pathway}
                  onPress={() => setPrimaryPathway(pathway)}
                />
              ))}
            </View>

            <Text style={styles.label}>Secondary Strengths</Text>
            <View style={styles.badgeRow}>
              {PATHWAYS.filter((p) => p !== primaryPathway).map((pathway) => (
                <Badge
                  key={pathway}
                  label={PATHWAY_META[pathway].label}
                  showDot={false}
                  selected={secondaryStrengths.includes(pathway)}
                  onPress={() => toggleSecondary(pathway)}
                />
              ))}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <PrimaryButton
              label={saved ? "Saved" : "Save Changes"}
              onPress={handleSave}
              loading={saving}
              style={styles.saveBtn}
            />
          </Card>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  notFound: {
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: 140,
  },
  formCard: {
    gap: 4,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: spacing.sm,
    marginBottom: 8,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: 8,
  },
  scoreLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    flex: 1,
  },
  scoreInput: {
    width: 90,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  saveBtn: {
    marginTop: spacing.lg,
  },
});
