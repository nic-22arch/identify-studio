import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  FadeInRight,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { getMyLatestResult } from "../../src/api/assessments";
import {
  getMyProgram,
  PROGRAM_ACCENT,
  PROGRAM_ICON,
  PROGRAM_STATUS_COLOR,
  PROGRAM_TYPE_LABEL,
  type ProgramItem,
  type ProgramItemType,
} from "../../src/api/program";
import { getMyLatestResult as getMySHSLatestResult } from "../../src/api/shsAssessment";
import { AppModal } from "../../src/components/AppModal";
import { Avatar } from "../../src/components/Avatar";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { NotificationBell } from "../../src/components/NotificationBell";
import { PathwayDonutChart } from "../../src/components/PathwayDonutChart";
import { PathwayTile } from "../../src/components/PathwayTile";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { EmptyAssessment } from "../../src/components/illustrations/EmptyAssessment";
import { PathwayEmblem } from "../../src/components/illustrations/PathwayEmblem";
import { useAuth } from "../../src/hooks/useAuth";
import { useCountUp } from "../../src/hooks/useCountUp";
import { useUnreadNotificationCount } from "../../src/hooks/useUnreadNotificationCount";
import { colors, radii, shadows, spacing, typography } from "../../src/theme/tokens";
import { PATHWAY_META, type AssessmentResult } from "../../src/types/pathway";
import { SHS_TRACK_META, type SHSAssessmentResult } from "../../src/types/shsAssessment";

const HEADER_CONTENT_HEIGHT = 64;
const HEADER_BLUR_RANGE = 32;

const NEXT_ACTION_LABEL: Record<ProgramItemType, string> = {
  digital_lesson: "Start lesson",
  live_coaching: "View details",
  physical_class: "View details",
};

function timeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const { user, token } = useAuth();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [shsResult, setShsResult] = useState<SHSAssessmentResult | null>(null);
  const [program, setProgram] = useState<ProgramItem[]>([]);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const unreadCount = useUnreadNotificationCount();
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const headerBlurStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, HEADER_BLUR_RANGE], [0, 1], Extrapolation.CLAMP),
  }));

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const [resultData, programData, shsResultData] = await Promise.all([
        getMyLatestResult(token),
        getMyProgram(),
        user?.proceeding_to_shs ? getMySHSLatestResult(token) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      setResult(resultData);
      setProgram(programData);
      setShsResult(shsResultData);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user?.proceeding_to_shs]);

  const firstName = (user?.full_name ?? "").trim().split(" ")[0] || "there";
  const initial = firstName.charAt(0).toUpperCase() || "S";

  const secondaryPathway = result?.secondary_strengths[0];
  const strengthScore = result?.scores.find((s) => s.pathway === secondaryPathway);

  const growthScore = result?.scores.reduce((lowest, score) =>
    score.percentage < lowest.percentage ? score : lowest,
  );

  const primaryScore = result?.scores.find((s) => s.pathway === result.primary_pathway);
  const primaryAnimated = useCountUp(primaryScore?.percentage ?? 0);

  const nextUp = program.find((item) => (item.status ?? "upcoming") === "upcoming");
  const restOfProgram = program.filter((item) => item.id !== nextUp?.id);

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
              <Text style={styles.greeting}>
                {timeOfDayGreeting()}, {firstName}
              </Text>
              <Text style={styles.greetingSub}>Here&apos;s where you stand today</Text>
            </View>
          </View>
          <NotificationBell unreadCount={unreadCount} onPress={() => router.push("/notifications")} />
        </View>
      </View>

      <Animated.ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + HEADER_CONTENT_HEIGHT + spacing.md }]}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        {loading ? (
          <HomeSkeleton />
        ) : !result ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyAssessment size={96} />}
              title="No results yet"
              body="Take the IDENTIFY Assessment to see your results and get a personalized program."
              ctaLabel="Take the IDENTIFY Assessment"
              onPressCta={() => router.push("/assessment")}
            />
          </Card>
        ) : (
          <>
            <Animated.View entering={FadeInRight.delay(60).duration(400).easing(Easing.out(Easing.cubic))}>
              <Card variant="dark" style={styles.primaryCard}>
                <View style={styles.primaryEyebrowRow}>
                  <Ionicons name="trophy" size={13} color={colors.gold} />
                  <Text style={styles.primaryEyebrow}>Your Career Pathway</Text>
                </View>
                <View style={styles.primaryLabelRow}>
                  <PathwayEmblem pathway={result.primary_pathway} size={24} />
                  <Text style={styles.primaryLabel}>{PATHWAY_META[result.primary_pathway].label}</Text>
                </View>
                <Text style={styles.primaryPercentage}>{Math.round(primaryAnimated)}%</Text>
              </Card>
            </Animated.View>

            {nextUp ? (
              <Animated.View entering={FadeInRight.delay(120).duration(400).easing(Easing.out(Easing.cubic))}>
                <Card style={styles.nextCard}>
                  <View style={styles.nextTopRow}>
                    <View
                      style={[styles.nextIcon, { backgroundColor: `${PROGRAM_ACCENT[nextUp.type]}1a` }]}
                    >
                      <Ionicons name={PROGRAM_ICON[nextUp.type]} size={20} color={PROGRAM_ACCENT[nextUp.type]} />
                    </View>
                    <View style={styles.nextInfo}>
                      <Text style={styles.nextEyebrow}>Up next</Text>
                      <Text style={styles.nextTitle} numberOfLines={2}>
                        {nextUp.title}
                      </Text>
                      <Text style={styles.nextMeta}>
                        {PROGRAM_TYPE_LABEL[nextUp.type]} · {nextUp.nextDate}
                      </Text>
                    </View>
                  </View>
                  <PrimaryButton
                    label={NEXT_ACTION_LABEL[nextUp.type]}
                    size="small"
                    onPress={() => setShowComingSoon(true)}
                    style={styles.nextCta}
                  />
                </Card>
              </Animated.View>
            ) : null}

            <Animated.View
              entering={FadeInRight.delay(180).duration(400).easing(Easing.out(Easing.cubic))}
              style={styles.tileGrid}
            >
              {strengthScore ? (
                <PathwayTile label="Strength" pathway={strengthScore.pathway} percentage={strengthScore.percentage} />
              ) : null}
              {growthScore ? (
                <PathwayTile label="Growth Opportunity" pathway={growthScore.pathway} percentage={growthScore.percentage} />
              ) : null}
            </Animated.View>

            <Animated.View entering={FadeInRight.delay(220).duration(400).easing(Easing.out(Easing.cubic))}>
              <Card variant="dark" style={styles.sectionCard}>
                <Text style={styles.sectionTitleDark}>Pathway Breakdown</Text>
                <PathwayDonutChart scores={result.scores} />
              </Card>
            </Animated.View>

            {restOfProgram.length > 0 ? (
              <>
                <Animated.View entering={FadeInRight.delay(260).duration(400).easing(Easing.out(Easing.cubic))}>
                  <SectionHeader title="Your Program" />
                </Animated.View>
                <Animated.View
                  entering={FadeInRight.delay(300).duration(400).easing(Easing.out(Easing.cubic))}
                  style={styles.programList}
                >
                  {restOfProgram.map((item, i) => {
                    const statusColor = PROGRAM_STATUS_COLOR[item.status ?? "upcoming"];
                    return (
                      <View
                        key={item.id}
                        style={[styles.programRow, i === restOfProgram.length - 1 && styles.programRowLast]}
                      >
                        <View style={[styles.programIcon, { backgroundColor: `${statusColor}1a` }]}>
                          <Ionicons name={PROGRAM_ICON[item.type]} size={20} color={statusColor} />
                        </View>
                        <View style={styles.programInfo}>
                          <Text style={styles.programTitle}>{item.title}</Text>
                          <Text style={styles.programMeta}>
                            {PROGRAM_TYPE_LABEL[item.type]} · {item.nextDate}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </Animated.View>
              </>
            ) : null}
          </>
        )}

        {!loading && user?.proceeding_to_shs ? (
          <Card style={styles.shsCard}>
            {shsResult ? (
              <View style={styles.shsDoneRow}>
                <View
                  style={[
                    styles.shsColorDot,
                    { backgroundColor: SHS_TRACK_META[shsResult.primary_track].color },
                  ]}
                />
                <View style={styles.shsDoneText}>
                  <Text style={styles.shsDoneLabel}>Your SHS Course Pathway</Text>
                  <Text style={styles.shsDoneTrack}>
                    {SHS_TRACK_META[shsResult.primary_track].label}
                  </Text>
                </View>
              </View>
            ) : (
              <EmptyState
                illustration={<EmptyAssessment size={72} />}
                title="SHS Course Pathway"
                body="Take a short assessment to get a recommended SHS elective programme."
                ctaLabel="Take the SHS assessment"
                onPressCta={() => router.push("/shs-assessment/index")}
              />
            )}
          </Card>
        ) : null}
      </Animated.ScrollView>

      <AppModal
        visible={showComingSoon}
        onClose={() => setShowComingSoon(false)}
        icon="construct-outline"
        title="Coming soon"
        body="Session and lesson details aren't available yet."
        primaryLabel="Got it"
        onPrimary={() => setShowComingSoon(false)}
        secondaryLabel="Close"
      />
    </SafeAreaView>
  );
}

function HomeSkeleton() {
  return (
    <>
      <View style={styles.skeletonHero}>
        <Skeleton width={100} height={11} style={styles.skeletonMb} />
        <Skeleton width={160} height={20} style={styles.skeletonMb} />
        <Skeleton width={90} height={32} />
      </View>

      <Card style={styles.nextCard}>
        <View style={styles.nextTopRow}>
          <Skeleton width={40} height={40} radius={radii.md} />
          <View style={styles.nextInfo}>
            <Skeleton width={70} height={10} style={styles.skeletonMb} />
            <Skeleton width="90%" height={14} style={styles.skeletonMb} />
            <Skeleton width={120} height={12} />
          </View>
        </View>
        <Skeleton width={110} height={36} radius={radii.pill} />
      </Card>

      <View style={styles.tileGrid}>
        <Skeleton height={92} radius={radii.lg} style={styles.skeletonTile} />
        <Skeleton height={92} radius={radii.lg} style={styles.skeletonTile} />
      </View>

      <Skeleton height={180} radius={radii.lg} />

      <View>
        <Skeleton width={110} height={16} style={styles.skeletonMb} />
        <View style={styles.programList}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.programRow, i === 2 && styles.programRowLast]}>
              <Skeleton width={40} height={40} radius={radii.md} />
              <View style={styles.programInfo}>
                <Skeleton width="70%" height={14} style={styles.skeletonMb} />
                <Skeleton width="45%" height={12} />
              </View>
            </View>
          ))}
        </View>
      </View>
    </>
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
  primaryEyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  primaryEyebrow: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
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
  nextCard: {
    gap: spacing.md,
  },
  nextTopRow: {
    flexDirection: "row",
    gap: 12,
  },
  nextIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  nextInfo: {
    flex: 1,
  },
  nextEyebrow: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  nextTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 2,
  },
  nextMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  nextCta: {
    alignSelf: "flex-start",
  },
  tileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  sectionCard: {},
  sectionTitleDark: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  programList: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  programRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  programRowLast: {
    borderBottomWidth: 0,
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
  skeletonHero: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  skeletonMb: {
    marginBottom: 8,
  },
  skeletonTile: {
    flexBasis: "47%",
    flexGrow: 1,
  },
  shsCard: {
    marginTop: spacing.md,
  },
  shsDoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  shsColorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  shsDoneText: {
    flex: 1,
  },
  shsDoneLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  shsDoneTrack: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
});
