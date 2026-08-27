import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listMyAssignments } from "../../src/api/assignments";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";
import type { Assignment } from "../../src/types/assignment";

export default function MentorAssignments() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listMyAssignments(token);
      if (cancelled) return;
      setAssignments(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Assignments" />
          <Pressable
            style={styles.newButton}
            onPress={() => router.push("/(mentor)/assignments/new")}
            hitSlop={8}
          >
            <Ionicons name="add" size={20} color={colors.textInverse} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={64} style={styles.skeletonRow} />
            ))}
          </View>
        ) : assignments.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No assignments yet"
              body="Create an assignment and assign it to your students."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {assignments.map((assignment, i) => (
                <Pressable
                  key={assignment.id}
                  style={[styles.row, i === assignments.length - 1 && styles.rowLast]}
                  onPress={() => router.push(`/(mentor)/assignments/${assignment.id}`)}
                >
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {assignment.title}
                    </Text>
                    <Text style={styles.rowMeta}>
                      Due {new Date(assignment.due_date).toLocaleString()}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  newButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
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
    marginRight: spacing.sm,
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
  skeletonCard: {
    gap: spacing.md,
  },
  skeletonRow: {
    borderRadius: 12,
  },
});
