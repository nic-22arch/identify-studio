import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/tokens";
import type { QuizSubmission } from "../types/quiz";
import { GradeBadge } from "./GradeBadge";

interface SubmissionRowProps {
  submission: QuizSubmission;
  onPress: () => void;
  isLast?: boolean;
}

export function SubmissionRow({ submission, onPress, isLast }: SubmissionRowProps) {
  return (
    <Pressable onPress={onPress} style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.info}>
        <Text style={styles.title}>Student {submission.student_id}</Text>
        <Text style={styles.meta}>
          Attempt {submission.attempt_number} · {new Date(submission.submitted_at).toLocaleDateString()}
        </Text>
      </View>
      <GradeBadge status={submission.status} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
});
