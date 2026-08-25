import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeInRight } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMyLatestResult } from "../../src/api/assessments";
import {
  getMyProgram,
  PROGRAM_ACCENT,
  PROGRAM_ICON,
  PROGRAM_STATUS_COLOR,
  PROGRAM_TYPE_LABEL,
  type ProgramItem,
  type ProgramItemStatus,
} from "../../src/api/program";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { PathwayDonutChart } from "../../src/components/PathwayDonutChart";
import { PathwayTile } from "../../src/components/PathwayTile";
import { ProgressBar } from "../../src/components/ProgressBar";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { useAuth } from "../../src/hooks/useAuth";
import { useCountUp } from "../../src/hooks/useCountUp";
import { colors, radii, shadows, spacing, typography } from "../../src/theme/tokens";
import type { AssessmentResult } from "../../src/types/pathway";

export default function Progress() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [program, setProgram] = useState<ProgramItem[]>([]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const [resultData, programData] = await Promise.all([
        getMyLatestResult(token),
        getMyProgram(),
      ]);
      if (cancelled) return;
      setResult(resultData);
      setProgram(programData);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const hasData = Boolean(result) || program.length > 0;

  const sortedScores = result ? [...result.scores].sort((a, b) => b.percentage - a.percentage) : [];
  const bestScore = sortedScores[0];
  const growthScore = sortedScores[sortedScores.length - 1];
  const overallScore = result
    ? result.scores.reduce((sum, s) => sum + s.percentage, 0) / result.scores.length
    : 0;
  const overallAnimated = useCountUp(overallScore);

  const completed = program.filter((item) => (item.status ?? "upcoming") === "completed").length;
  const missed = program.filter((item) => item.status === "missed").length;
  const concluded = completed + missed;
  const completionRate = concluded > 0 ? (completed / concluded) * 100 : 0;

  const nextUpId = program.find((item) => (item.status ?? "upcoming") === "upcoming")?.id;

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Your Progress" />

        {loading ? (
          <ProgressSkeleton />
        ) : !hasData ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No progress yet"
              body="Once you're enrolled in a program, your performance metrics and session history will show up here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {result ? (
              <>
                <Animated.View entering={FadeInRight.duration(400).easing(Easing.out(Easing.cubic))}>
                  <Card variant="dark" style={[styles.overallCard, shadows.hero]}>
                    <View style={styles.overallEyebrowRow}>
                      <Ionicons name="sparkles" size={13} color={colors.mint} />
                      <Text style={styles.overallEyebrow}>Overall Score</Text>
                    </View>
                    <Text style={styles.overallValue}>{Math.round(overallAnimated)}%</Text>
                    <ProgressBar percentage={overallAnimated} color={colors.mint} />
                    <Text style={styles.overallHint}>Average across all four pathways</Text>
                  </Card>
                </Animated.View>

                <Animated.View
                  entering={FadeInRight.delay(80).duration(400).easing(Easing.out(Easing.cubic))}
                  style={styles.pairRow}
                >
                  {bestScore ? (
                    <PathwayTile label="Best Pathway" pathway={bestScore.pathway} percentage={bestScore.percentage} />
                  ) : null}
                  {growthScore ? (
                    <PathwayTile
                      label="Growth Opportunity"
                      pathway={growthScore.pathway}
                      percentage={growthScore.percentage}
                    />
                  ) : null}
                </Animated.View>

                <Animated.View entering={FadeInRight.delay(160).duration(400).easing(Easing.out(Easing.cubic))}>
                  <Card variant="dark" style={styles.sectionCard}>
                    <Text style={styles.sectionTitleDark}>Pathway Breakdown</Text>
                    <PathwayDonutChart scores={result.scores} />
                  </Card>
                </Animated.View>
              </>
            ) : null}

            {program.length > 0 ? (
              <>
                <Animated.View entering={FadeInRight.delay(220).duration(400).easing(Easing.out(Easing.cubic))}>
                  <SectionHeader title="Session Metrics" />
                </Animated.View>
                <Animated.View
                  entering={FadeInRight.delay(240).duration(400).easing(Easing.out(Easing.cubic))}
                  style={styles.metricsRow}
                >
                  <MetricTile
                    icon="checkmark-circle"
                    color={colors.mint}
                    tint={colors.mintSoft}
                    label="Completed"
                    value={String(completed)}
                  />
                  <MetricTile
                    icon="close-circle"
                    color={colors.coral}
                    tint={colors.coralSoft}
                    label="Missed"
                    value={String(missed)}
                  />
                  <MetricTile
                    icon="trending-up"
                    color={colors.gold}
                    tint={colors.goldSoft}
                    label="Completion"
                    value={`${Math.round(completionRate)}%`}
                  />
                </Animated.View>

                <Animated.View entering={FadeInRight.delay(280).duration(400).easing(Easing.out(Easing.cubic))}>
                  <SectionHeader title="Session History" />
                </Animated.View>
                <View style={styles.timeline}>
                  {program.map((item, i) => (
                    <Animated.View
                      key={item.id}
                      entering={FadeInRight.delay(300 + i * 40).duration(350).easing(Easing.out(Easing.cubic))}
                    >
                      <TimelineRow
                        item={item}
                        isLast={i === program.length - 1}
                        isNext={item.id === nextUpId}
                      />
                    </Animated.View>
                  ))}
                </View>
              </>
            ) : null}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

function ProgressSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <View style={styles.skeletonOverall}>
        <Skeleton width={90} height={11} style={styles.skeletonMb} />
        <Skeleton width={80} height={30} style={styles.skeletonMb} />
        <Skeleton height={8} radius={999} />
      </View>

      <View style={styles.pairRow}>
        <Skeleton height={100} radius={radii.lg} style={styles.skeletonTile} />
        <Skeleton height={100} radius={radii.lg} style={styles.skeletonTile} />
      </View>

      <Skeleton height={180} radius={radii.lg} />

      <View style={styles.metricsRow}>
        <Skeleton height={80} radius={radii.md} style={styles.skeletonTile} />
        <Skeleton height={80} radius={radii.md} style={styles.skeletonTile} />
        <Skeleton height={80} radius={radii.md} style={styles.skeletonTile} />
      </View>

      <View style={styles.timeline}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.skeletonTimelineRow}>
            <Skeleton width={14} height={14} radius={7} />
            <View style={styles.rowContent}>
              <Skeleton width="60%" height={14} style={styles.skeletonMb} />
              <Skeleton width="40%" height={12} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function MetricTile({
  icon,
  color,
  tint,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  tint: string;
  label: string;
  value: string;
}) {
  return (
    <Card style={[styles.metricTile, { backgroundColor: tint, borderColor: "transparent" }]}>
      <View style={[styles.metricIcon, { backgroundColor: colors.surface }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </Card>
  );
}

function TimelineRow({
  item,
  isLast,
  isNext,
}: {
  item: ProgramItem;
  isLast: boolean;
  isNext: boolean;
}) {
  const status: ProgramItemStatus = item.status ?? "upcoming";

  return (
    <View style={styles.row}>
      <View style={styles.dotColumn}>
        <View style={[styles.dot, DOT_STYLE[status]]} />
        {!isLast ? <View style={styles.connector} /> : null}
      </View>
      <View style={styles.rowContent}>
        {isNext ? <Text style={styles.rowNextTag}>Up next</Text> : null}
        <Text style={styles.rowTitle}>{item.title}</Text>
        <View style={styles.rowMetaRow}>
          <View style={[styles.rowTypeDot, { backgroundColor: PROGRAM_ACCENT[item.type] }]} />
          <Ionicons name={PROGRAM_ICON[item.type]} size={13} color={colors.textMuted} />
          <Text style={styles.rowMeta}>
            {PROGRAM_TYPE_LABEL[item.type]} · {item.nextDate}
          </Text>
        </View>
      </View>
    </View>
  );
}

const DOT_STYLE = StyleSheet.create({
  completed: {
    backgroundColor: PROGRAM_STATUS_COLOR.completed,
    borderWidth: 0,
  },
  upcoming: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: PROGRAM_STATUS_COLOR.upcoming,
  },
  missed: {
    backgroundColor: PROGRAM_STATUS_COLOR.missed,
    borderWidth: 0,
  },
});

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
    paddingBottom: 0,
    gap: spacing.lg,
  },
  skeletonWrap: {
    flex: 1,
    gap: spacing.lg,
  },
  skeletonOverall: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  skeletonMb: {
    marginBottom: 8,
  },
  skeletonTile: {
    flex: 1,
  },
  skeletonTimelineRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  emptyCard: {
    paddingVertical: 32,
  },
  scroll: {
    gap: spacing.lg,
    paddingBottom: 140,
  },
  overallCard: {
    gap: 6,
  },
  overallEyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  overallEyebrow: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  overallValue: {
    ...typography.display,
    color: colors.textInverse,
  },
  overallHint: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    marginTop: 4,
  },
  pairRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  sectionCard: {},
  sectionTitleDark: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  metricsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  metricTile: {
    flex: 1,
    padding: spacing.md,
    alignItems: "flex-start",
    gap: 6,
    borderWidth: 1,
  },
  metricIcon: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  metricValue: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  metricLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  timeline: {
    gap: 0,
  },
  row: {
    flexDirection: "row",
    gap: spacing.md,
  },
  dotColumn: {
    alignItems: "center",
    width: 14,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  rowContent: {
    flex: 1,
    paddingBottom: spacing.lg,
  },
  rowNextTag: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rowTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  rowMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowTypeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});
