import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMySubmission, listAssignedAssignments } from "../../src/api/assignments";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { GradeBadge } from "../../src/components/GradeBadge";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";
import type { AssignmentDetail, AssignmentSubmission } from "../../src/types/assignment";

export default function Assignments() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<AssignmentDetail[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, AssignmentSubmission | null>>({});

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listAssignedAssignments(token);
      if (cancelled) return;
      setAssignments(data);
      const entries = await Promise.all(
        data.map(async (a) => [a.id, await getMySubmission(a.id, token)] as const),
      );
      if (cancelled) return;
      setSubmissions(Object.fromEntries(entries));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const sorted = assignments
    .slice()
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Assignments" />

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={64} style={styles.skeletonRow} />
            ))}
          </View>
        ) : sorted.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No assignments yet"
              body="When your mentor assigns you work, it'll show up here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {sorted.map((assignment, i) => {
                const submission = submissions[assignment.id];
                return (
                  <Pressable
                    key={assignment.id}
                    style={[styles.row, i === sorted.length - 1 && styles.rowLast]}
                    onPress={() => router.push(`/assignments/${assignment.id}`)}
                  >
                    <View style={styles.rowText}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {assignment.title}
                      </Text>
                      <Text style={styles.rowMeta}>
                        Due {new Date(assignment.due_date).toLocaleString()}
                      </Text>
                    </View>
                    {submission ? (
                      <GradeBadge status={submission.status} />
                    ) : (
                      <Text style={styles.notSubmitted}>Not submitted</Text>
                    )}
                  </Pressable>
                );
              })}
            </Card>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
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
  emptyCard: {
    paddingVertical: 32,
  },
  listCard: {
    padding: 0,
    paddingHorizontal: spacing.lg,
    overflow: "hidden",
    marginBottom: 140,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  notSubmitted: {
    color: colors.coral,
    fontSize: 12,
    fontWeight: "700",
  },
  skeletonCard: {
    gap: spacing.md,
  },
  skeletonRow: {
    borderRadius: 12,
  },
});
