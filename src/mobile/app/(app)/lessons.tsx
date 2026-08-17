import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getMyProgram,
  PROGRAM_ACCENT,
  PROGRAM_ICON,
  PROGRAM_TYPE_LABEL,
  type ProgramItem,
  type ProgramItemType,
} from "../../src/api/program";
import { AppModal } from "../../src/components/AppModal";
import { Avatar } from "../../src/components/Avatar";
import { Badge } from "../../src/components/Badge";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { SecondaryButton } from "../../src/components/SecondaryButton";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { EmptyLessons } from "../../src/components/illustrations/EmptyLessons";
import { colors, radii, shadows, spacing, typography } from "../../src/theme/tokens";

const GROUP_ORDER: ProgramItemType[] = ["digital_lesson", "live_coaching", "physical_class"];
const FILTERS: Array<{ key: ProgramItemType | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "digital_lesson", label: "Digital Lesson" },
  { key: "live_coaching", label: "Live Coaching" },
  { key: "physical_class", label: "Physical Class" },
];

export default function Lessons() {
  const [loading, setLoading] = useState(true);
  const [program, setProgram] = useState<ProgramItem[]>([]);
  const [filter, setFilter] = useState<ProgramItemType | "all">("all");
  const [comingSoon, setComingSoon] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await getMyProgram();
      if (cancelled) return;
      setProgram(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const nextSession = program[0];

  const groups = useMemo(() => {
    const filtered = filter === "all" ? program : program.filter((item) => item.type === filter);
    return GROUP_ORDER.map((type) => ({
      type,
      items: filtered.filter((item) => item.type === type),
    })).filter((group) => group.items.length > 0);
  }, [program, filter]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Lessons" />

        {loading ? (
          <LessonsSkeleton />
        ) : program.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyLessons size={96} />}
              title="No lessons yet"
              body="Once you're enrolled in a program, your digital lessons, coaching, and classes will show up here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <View style={styles.filterRow}>
              {FILTERS.map((f) => (
                <Badge
                  key={f.key}
                  label={f.label}
                  showDot={false}
                  selected={filter === f.key}
                  onPress={() => setFilter(f.key)}
                />
              ))}
            </View>

            {nextSession ? (
              <Card variant="dark" style={styles.nextCard}>
                <View style={styles.nextTimeBadge}>
                  <Text style={styles.nextTimeText}>{nextSession.nextDate}</Text>
                </View>
                <Avatar initial={nextSession.title.charAt(0).toUpperCase()} size={44} />
                <Text style={styles.nextTitle}>{nextSession.title}</Text>
                <Text style={styles.nextMeta}>{PROGRAM_TYPE_LABEL[nextSession.type]} · Next session</Text>
                <SecondaryButton
                  label="View details"
                  variant="gold"
                  onPress={() => setComingSoon(true)}
                  style={styles.nextCta}
                />
              </Card>
            ) : null}

            <View style={styles.groupsSheet}>
              <View style={styles.groups}>
                {groups.map((group) => (
                  <View key={group.type} style={styles.group}>
                    <Text style={styles.groupTitle}>{PROGRAM_TYPE_LABEL[group.type]}</Text>
                    <View style={styles.groupRows}>
                      {group.items.map((item, i) => (
                        <LessonRow
                          key={item.id}
                          item={item}
                          isLast={i === group.items.length - 1}
                          onPressJoin={() => setComingSoon(true)}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        )}
      </View>

      <AppModal
        visible={comingSoon}
        onClose={() => setComingSoon(false)}
        icon="construct-outline"
        title="Coming soon"
        body="Session details and join links aren't part of this build yet."
        primaryLabel="Got it"
        onPrimary={() => setComingSoon(false)}
        secondaryLabel="Close"
      />
    </SafeAreaView>
  );
}

function LessonsSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <View style={styles.filterRow}>
        <Skeleton width={48} height={30} radius={radii.pill} />
        <Skeleton width={100} height={30} radius={radii.pill} />
        <Skeleton width={100} height={30} radius={radii.pill} />
      </View>

      <View style={styles.skeletonNextCard}>
        <Skeleton width={44} height={44} radius={22} style={styles.skeletonMb} />
        <Skeleton width="70%" height={16} style={styles.skeletonMb} />
        <Skeleton width={140} height={12} />
      </View>

      {[0, 1].map((groupIndex) => (
        <View key={groupIndex} style={styles.group}>
          <Skeleton width={110} height={12} style={styles.skeletonMb} />
          <View style={styles.groupRows}>
            {[0, 1].map((i) => (
              <View key={i} style={[styles.row, i === 1 && styles.rowLast]}>
                <Skeleton width={40} height={40} radius={radii.md} />
                <View style={styles.rowInfo}>
                  <Skeleton width="60%" height={14} style={styles.skeletonMb} />
                  <Skeleton width="35%" height={12} />
                </View>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function LessonRow({
  item,
  isLast,
  onPressJoin,
}: {
  item: ProgramItem;
  isLast: boolean;
  onPressJoin: () => void;
}) {
  const accent = PROGRAM_ACCENT[item.type];

  return (
    <View style={[styles.row, isLast && styles.rowLast]}>
      <View style={[styles.rowIcon, { backgroundColor: `${accent}1a` }]}>
        <Ionicons name={PROGRAM_ICON[item.type]} size={20} color={accent} />
      </View>
      <View style={styles.rowInfo}>
        <Text style={[styles.rowTitle, item.locked && styles.rowTitleLocked]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.rowMeta}>{item.nextDate}</Text>
      </View>
      {item.locked ? (
        <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
      ) : (
        <PrimaryButton label="Join" variant="gold" size="small" onPress={onPressJoin} />
      )}
    </View>
  );
}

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
  skeletonNextCard: {
    backgroundColor: colors.navy,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  skeletonMb: {
    marginBottom: 8,
  },
  emptyCard: {
    paddingVertical: 32,
  },
  scroll: {
    paddingBottom: 140,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: spacing.lg,
  },
  nextCard: {
    zIndex: 2,
    ...shadows.hero,
    gap: 8,
  },
  nextTimeBadge: {
    position: "absolute",
    top: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  nextTimeText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "700",
  },
  nextTitle: {
    ...typography.h2,
    color: colors.textInverse,
    marginTop: spacing.sm,
  },
  nextMeta: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
  },
  nextCta: {
    alignSelf: "flex-start",
    marginTop: spacing.sm,
  },
  groupsSheet: {
    marginTop: -spacing.lg,
    zIndex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingTop: spacing.lg + spacing.md,
  },
  groups: {
    gap: spacing.lg,
  },
  group: {
    gap: spacing.sm,
  },
  groupTitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  groupRows: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  rowInfo: {
    flex: 1,
  },
  rowTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 4,
  },
  rowTitleLocked: {
    color: colors.textMuted,
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});
