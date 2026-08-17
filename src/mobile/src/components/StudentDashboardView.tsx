import { StyleSheet, Text, View } from "react-native";

import { colors, shadows, spacing, typography } from "../theme/tokens";
import type { DashboardResponse } from "../types/dashboard";
import type { QuizSubmission } from "../types/quiz";
import { Card } from "./Card";
import { GradeBadge } from "./GradeBadge";
import { PathwayDonutChart } from "./PathwayDonutChart";
import { ProgressBar } from "./ProgressBar";

interface StudentDashboardViewProps {
  dashboard: DashboardResponse;
  quizGrades?: QuizSubmission[];
}

/** Shared read-only rendering of a student's dashboard — reused by the student's
 * own progress screen (eventually) plus parent and mentor student-detail screens. */
export function StudentDashboardView({ dashboard, quizGrades }: StudentDashboardViewProps) {
  const { result, enrollment, progress_percentage: progressPercentage } = dashboard;

  return (
    <View style={styles.wrap}>
      <Card variant="dark" style={styles.overallCard}>
        <Text style={styles.overallEyebrow}>Program Progress</Text>
        <Text style={styles.overallValue}>{Math.round(progressPercentage)}%</Text>
        <ProgressBar percentage={progressPercentage} color={colors.mint} />
      </Card>

      <Card variant="dark" style={styles.sectionCard}>
        <Text style={styles.sectionTitleDark}>Pathway Breakdown</Text>
        <PathwayDonutChart scores={result.scores} />
      </Card>

      <View style={styles.modules}>
        <Text style={styles.groupTitle}>Modules</Text>
        <Card style={styles.groupCard}>
          {enrollment.modules.map((module, i) => (
            <View key={module.id} style={[styles.row, i === enrollment.modules.length - 1 && styles.rowLast]}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {module.module_name}
              </Text>
              <Text style={styles.rowStatus}>{MODULE_STATUS_LABEL[module.status]}</Text>
            </View>
          ))}
        </Card>
      </View>

      {quizGrades && quizGrades.length > 0 ? (
        <View style={styles.modules}>
          <Text style={styles.groupTitle}>Quiz Grades</Text>
          <Card style={styles.groupCard}>
            {quizGrades.map((submission, i) => (
              <View key={submission.id} style={[styles.row, i === quizGrades.length - 1 && styles.rowLast]}>
                <Text style={styles.rowTitle}>Attempt {submission.attempt_number}</Text>
                <View style={styles.rowEnd}>
                  {submission.score !== null ? (
                    <Text style={styles.rowStatus}>{submission.score}</Text>
                  ) : null}
                  <GradeBadge status={submission.status} />
                </View>
              </View>
            ))}
          </Card>
        </View>
      ) : null}
    </View>
  );
}

const MODULE_STATUS_LABEL: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  overallCard: {
    gap: 8,
    ...shadows.hero,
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
  sectionCard: {},
  sectionTitleDark: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  modules: {
    gap: spacing.sm,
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
  rowTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  rowStatus: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  rowEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
