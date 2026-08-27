import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMyDashboard } from "../../src/api/dashboard";
import { ApiError } from "../../src/api/client";
import { listMySubmissions, listQuizzesForLesson } from "../../src/api/quizzes";
import { AppModal } from "../../src/components/AppModal";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { GradeBadge } from "../../src/components/GradeBadge";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, radii, spacing, typography } from "../../src/theme/tokens";
import type { EnrollmentLesson } from "../../src/types/dashboard";
import type { QuizSubmission } from "../../src/types/quiz";

export default function Grades() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [lessons, setLessons] = useState<EnrollmentLesson[]>([]);
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [checkingLessonId, setCheckingLessonId] = useState<string | null>(null);
  const [noQuizVisible, setNoQuizVisible] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const [dashboard, mySubmissions] = await Promise.all([
          getMyDashboard(token),
          listMySubmissions(token),
        ]);
        if (cancelled) return;
        setLessons(dashboard.enrollment.modules.flatMap((module) => module.lessons));
        setSubmissions(mySubmissions);
      } catch (err) {
        if (cancelled) return;
        // A 404 here just means "no completed assessment/enrollment yet" —
        // expected, not an error (issue #72). Anything else is a real
        // failure and must be surfaced, not silently swallowed as an
        // unhandled rejection.
        if (!(err instanceof ApiError && err.status === 404)) {
          setLoadError(
            err instanceof ApiError ? err.message : "Couldn't load your grades. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleTakeQuiz = async (lesson: EnrollmentLesson) => {
    if (!token || checkingLessonId) return;
    setCheckingLessonId(lesson.id);
    try {
      const quizzes = await listQuizzesForLesson(lesson.lesson_id, token);
      if (quizzes.length > 0) {
        router.push(`/lessons/${lesson.lesson_id}/quiz/${quizzes[0].id}`);
      } else {
        setNoQuizVisible(true);
      }
    } finally {
      setCheckingLessonId(null);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Grades" />

        {loading ? (
          <GradesSkeleton />
        ) : loadError ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.errorText}>{loadError}</Text>
          </Card>
        ) : lessons.length === 0 && submissions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="Nothing here yet"
              body="Once you're enrolled and lessons have quizzes attached, you'll be able to take them and see your grades here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {lessons.length > 0 ? (
              <>
                <Text style={styles.groupTitle}>Take a Quiz</Text>
                <Card style={styles.groupCard}>
                  {lessons.map((lesson, i) => (
                    <View key={lesson.id} style={[styles.row, i === lessons.length - 1 && styles.rowLast]}>
                      <Text style={styles.rowTitle} numberOfLines={2}>
                        {lesson.title}
                      </Text>
                      <Text
                        style={styles.rowAction}
                        onPress={() => handleTakeQuiz(lesson)}
                        suppressHighlighting={checkingLessonId === lesson.id}
                      >
                        {checkingLessonId === lesson.id ? "Checking…" : "Take Quiz"}
                      </Text>
                    </View>
                  ))}
                </Card>
              </>
            ) : null}

            {submissions.length > 0 ? (
              <>
                <Text style={styles.groupTitle}>Grade History</Text>
                <Card style={styles.groupCard}>
                  {submissions.map((submission, i) => (
                    <View
                      key={submission.id}
                      style={[styles.row, i === submissions.length - 1 && styles.rowLast]}
                    >
                      <View style={styles.rowInfo}>
                        <Text style={styles.rowTitle}>Attempt {submission.attempt_number}</Text>
                        <Text style={styles.rowMeta}>
                          {submission.score !== null ? `Score: ${submission.score}` : "Awaiting grade"}
                        </Text>
                      </View>
                      <GradeBadge status={submission.status} />
                    </View>
                  ))}
                </Card>
              </>
            ) : null}
          </ScrollView>
        )}
      </View>

      <AppModal
        visible={noQuizVisible}
        onClose={() => setNoQuizVisible(false)}
        icon="document-text-outline"
        title="No quiz yet"
        body="This lesson doesn't have a quiz attached yet."
        primaryLabel="Got it"
        onPrimary={() => setNoQuizVisible(false)}
      />
    </SafeAreaView>
  );
}

function GradesSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <Skeleton width={110} height={12} />
      <View style={styles.skeletonCard}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.skeletonRow}>
            <Skeleton width="60%" height={14} />
            <Skeleton width={70} height={14} />
          </View>
        ))}
      </View>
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
  emptyCard: {
    paddingVertical: 32,
  },
  errorText: {
    color: colors.coral,
    fontSize: 14,
    textAlign: "center",
  },
  scroll: {
    gap: spacing.md,
    paddingBottom: 140,
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
  skeletonCard: {
    gap: spacing.md,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  skeletonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  groupTitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  groupCard: {
    padding: 0,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowInfo: {
    flex: 1,
  },
  rowTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  rowAction: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "700",
  },
});
