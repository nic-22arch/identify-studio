import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listGradingQueue } from "../../src/api/mentor";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { SubmissionRow } from "../../src/components/SubmissionRow";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";
import type { QuizSubmission } from "../../src/types/quiz";

export default function MentorGrading() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<QuizSubmission[]>([]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listGradingQueue(token, "submitted");
      if (cancelled) return;
      setQueue(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Grading Queue" />

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : queue.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="All caught up"
              body="No quiz submissions are waiting to be graded right now."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {queue.map((submission, i) => (
                <SubmissionRow
                  key={submission.id}
                  submission={submission}
                  isLast={i === queue.length - 1}
                  onPress={() => router.push(`/(mentor)/grading/${submission.id}`)}
                />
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
  emptyCard: {
    paddingVertical: 32,
  },
  listCard: {
    padding: 0,
    paddingHorizontal: spacing.lg,
    overflow: "hidden",
    marginBottom: 140,
  },
  skeletonCard: {
    gap: spacing.md,
  },
  skeletonRow: {
    borderRadius: 12,
  },
});
