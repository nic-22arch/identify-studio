import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { getMyLatestResult } from "../../src/api/assessments";
import {
  getMyProgram,
  PROGRAM_ICON,
  PROGRAM_STATUS_COLOR,
  PROGRAM_TYPE_LABEL,
  type ProgramItem,
} from "../../src/api/program";
import { AppModal } from "../../src/components/AppModal";
import { Avatar } from "../../src/components/Avatar";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { NotificationBell } from "../../src/components/NotificationBell";
import { PathwayDonutChart } from "../../src/components/PathwayDonutChart";
import { PathwayScoreCard } from "../../src/components/PathwayScoreCard";
import { ProgressBar } from "../../src/components/ProgressBar";
import { SectionHeader } from "../../src/components/SectionHeader";
import { EmptyAssessment } from "../../src/components/illustrations/EmptyAssessment";
import { PathwayEmblem } from "../../src/components/illustrations/PathwayEmblem";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, radii, shadows, spacing, typography } from "../../src/theme/tokens";
import { PATHWAY_META, type AssessmentResult } from "../../src/types/pathway";

const HEADER_CONTENT_HEIGHT = 64;
const HEADER_BLUR_RANGE = 32;

const ASSESSMENT_TARGET = 1;

export default function Home() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [program, setProgram] = useState<ProgramItem[]>([]);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const headerBlurStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, HEADER_BLUR_RANGE], [0, 1], Extrapolation.CLAMP),
  }));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [resultData, programData] = await Promise.all([getMyLatestResult(), getMyProgram()]);
      if (cancelled) return;
      setResult(resultData);
      setProgram(programData);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = (user?.full_name ?? "").trim().split(" ")[0] || "there";
  const initial = firstName.charAt(0).toUpperCase() || "S";

  const secondaryPathway = result?.secondary_strengths[0];
  const secondaryScore = result?.scores.find((s) => s.pathway === secondaryPathway);

  const focusScore = result?.scores.reduce((lowest, score) =>
    score.percentage < lowest.percentage ? score : lowest,
  );

  const primaryScore = result?.scores.find((s) => s.pathway === result.primary_pathway);

  return (
    <SafeAreaView style={styles.fill} edges={["bottom", "left", "right"]}>
      <View style={[styles.headerOverlay, { paddingTop: insets.top, height: insets.top + HEADER_CONTENT_HEIGHT }]}>
        <Animated.View style={[StyleSheet.absoluteFill, headerBlurStyle]}>
          <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
        </Animated.View>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Avatar initial={initial} uri={user?.avatar_url} />
            <View>
              <Text style={styles.greeting}>Hi, {firstName}</Text>
              <Text style={styles.greetingSub}>Welcome back</Text>
            </View>
          </View>
          <NotificationBell />
        </View>
      </View>

      <Animated.ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + HEADER_CONTENT_HEIGHT + spacing.md }]}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        {loading ? (
          <ActivityIndicator color={colors.navy} style={styles.loader} />
        ) : !result ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyAssessment size={96} />}
              title="No results yet"
              body="Take the IDENTIFY Assessment to see your results and get a personalized program."
              ctaLabel="Take the IDENTIFY Assessment"
              onPressCta={() => setShowComingSoon(true)}
            />
          </Card>
        ) : (
          <>
            <View style={styles.statCell}>
              <Text style={styles.statLabel}>Assessments</Text>
              <Text style={styles.statValue}>1/{ASSESSMENT_TARGET}</Text>
              <ProgressBar percentage={(1 / ASSESSMENT_TARGET) * 100} color={colors.navy} />
            </View>

            <Card variant="dark" style={styles.primaryCard}>
              <Text style={styles.primaryEyebrow}>Career Pathway</Text>
              <View style={styles.primaryLabelRow}>
                <PathwayEmblem pathway={result.primary_pathway} size={24} />
                <Text style={styles.primaryLabel}>{PATHWAY_META[result.primary_pathway].label}</Text>
              </View>
              <Text style={styles.primaryPercentage}>
                {Math.round(primaryScore?.percentage ?? 0)}%
              </Text>
            </Card>

            <View style={styles.pairRow}>
              {secondaryScore ? (
                <PathwayScoreCard
                  eyebrow="Secondary Strength"
                  pathway={secondaryScore.pathway}
                  percentage={secondaryScore.percentage}
                />
              ) : null}
              {focusScore ? (
                <PathwayScoreCard
                  eyebrow="Focus Area"
                  pathway={focusScore.pathway}
                  percentage={focusScore.percentage}
                />
              ) : null}
            </View>

            <Card variant="dark" style={styles.sectionCard}>
              <Text style={styles.sectionTitleDark}>Pathway Breakdown</Text>
              <PathwayDonutChart scores={result.scores} />
            </Card>

            <SectionHeader title="Your Program" />
            {program.map((item) => {
              const statusColor = PROGRAM_STATUS_COLOR[item.status ?? "upcoming"];
              return (
                <Card key={item.id} style={styles.programCard}>
                  <View style={[styles.programIcon, { backgroundColor: `${statusColor}1a` }]}>
                    <Ionicons name={PROGRAM_ICON[item.type]} size={20} color={statusColor} />
                  </View>
                  <View style={styles.programInfo}>
                    <Text style={styles.programTitle}>{item.title}</Text>
                    <Text style={styles.programMeta}>
                      {PROGRAM_TYPE_LABEL[item.type]} · {item.nextDate}
                    </Text>
                  </View>
                </Card>
              );
            })}
          </>
        )}
      </Animated.ScrollView>

      <AppModal
        visible={showComingSoon}
        onClose={() => setShowComingSoon(false)}
        icon="construct-outline"
        title="Coming soon"
        body="The assessment flow isn't part of this build yet."
        primaryLabel="Got it"
        onPrimary={() => setShowComingSoon(false)}
        secondaryLabel="Close"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    justifyContent: "flex-end",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    overflow: "hidden",
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 140,
    gap: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  greeting: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  greetingSub: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  loader: {
    marginTop: 60,
  },
  emptyCard: {
    paddingVertical: 32,
  },
  primaryCard: {
    ...shadows.hero,
  },
  primaryEyebrow: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  primaryLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  primaryLabel: {
    color: colors.textInverse,
    fontSize: 22,
    fontWeight: "700",
  },
  primaryPercentage: {
    ...typography.display,
    color: colors.textInverse,
  },
  pairRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  statCell: {
    gap: 6,
  },
  statLabel: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  statValue: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: "800",
  },
  sectionCard: {},
  sectionTitleDark: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  programCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  programIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
  },
  programInfo: {
    flex: 1,
  },
  programTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  programMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});
