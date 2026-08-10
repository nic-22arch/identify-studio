import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getMyProgram,
  PROGRAM_ICON,
  PROGRAM_STATUS_COLOR,
  PROGRAM_TYPE_LABEL,
  type ProgramItem,
  type ProgramItemStatus,
} from "../../src/api/program";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { SectionHeader } from "../../src/components/SectionHeader";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { colors, spacing } from "../../src/theme/tokens";

export default function Progress() {
  const [loading, setLoading] = useState(true);
  const [program, setProgram] = useState<ProgramItem[]>([]);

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

  // Pathway-score trend view plugs in here once historical assessment
  // results exist (src/api/assessments.ts only exposes a single latest
  // result today, not a time series) — navy line, single gold dot on the
  // latest point, dotted navy-10%-opacity gridlines, no area fill.

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Your Progress" />

        {loading ? (
          <ActivityIndicator color={colors.navy} style={styles.loader} />
        ) : program.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No sessions yet"
              body="Once you're enrolled in a program, your session history and progress will show up here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.timeline}>
            {program.map((item, i) => (
              <TimelineRow key={item.id} item={item} isLast={i === program.length - 1} />
            ))}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

function TimelineRow({ item, isLast }: { item: ProgramItem; isLast: boolean }) {
  const status: ProgramItemStatus = item.status ?? "upcoming";

  return (
    <View style={styles.row}>
      <View style={styles.dotColumn}>
        <View style={[styles.dot, DOT_STYLE[status]]} />
        {!isLast ? <View style={styles.connector} /> : null}
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <View style={styles.rowMetaRow}>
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
  loader: {
    marginTop: 60,
  },
  emptyCard: {
    paddingVertical: 32,
  },
  timeline: {
    paddingBottom: 140,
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
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});
