import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { gradeSubmission, listGradingQueue } from "../../../src/api/mentor";
import { ApiError } from "../../../src/api/client";
import { AppModal } from "../../../src/components/AppModal";
import { Card } from "../../../src/components/Card";
import { GradeBadge } from "../../../src/components/GradeBadge";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/Skeleton";
import { TextField } from "../../../src/components/TextField";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing } from "../../../src/theme/tokens";
import type { QuizSubmission } from "../../../src/types/quiz";

export default function GradeSubmission() {
  const { submissionId } = useLocalSearchParams<{ submissionId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submission, setSubmission] = useState<QuizSubmission | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successVisible, setSuccessVisible] = useState(false);

  useEffect(() => {
    if (!token || !submissionId) return;
    let cancelled = false;
    (async () => {
      const queue = await listGradingQueue(token);
      if (cancelled) return;
      setSubmission(queue.find((s) => s.id === submissionId) ?? null);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, submissionId]);

  const handleSubmit = async () => {
    if (!token || !submission) return;
    const numericScore = Number(score);
    if (Number.isNaN(numericScore)) {
      setError("Enter a valid numeric score.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await gradeSubmission(
        submission.id,
        { score: numericScore, feedback: feedback.trim() || undefined },
        token,
      );
      setSuccessVisible(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Grade Submission" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={140} radius={22} />
        </View>
      ) : !submission ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>This submission couldn&apos;t be found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.infoCard}>
            <GradeBadge status={submission.status} />
            <Text style={styles.infoTitle}>Student {submission.student_id}</Text>
            <Text style={styles.infoMeta}>
              Attempt {submission.attempt_number} · Submitted{" "}
              {new Date(submission.submitted_at).toLocaleString()}
            </Text>
          </Card>

          <Card style={styles.answersCard}>
            <Text style={styles.groupTitle}>Answers</Text>
            {Object.entries(submission.answers).map(([questionId, answer]) => (
              <View key={questionId} style={styles.answerRow}>
                <Text style={styles.answerQuestion}>{questionId}</Text>
                <Text style={styles.answerText}>{answer}</Text>
              </View>
            ))}
          </Card>

          {submission.status === "graded" ? (
            <Card>
              <Text style={styles.groupTitle}>Already Graded</Text>
              <Text style={styles.infoMeta}>
                Score: {submission.score} · {submission.feedback || "No feedback left"}
              </Text>
            </Card>
          ) : (
            <Card style={styles.formCard}>
              <Text style={styles.groupTitle}>Score &amp; Feedback</Text>
              <TextField
                placeholder="Score (e.g. 8.5)"
                value={score}
                onChangeText={setScore}
                keyboardType="numeric"
              />
              <TextField placeholder="Feedback (optional)" value={feedback} onChangeText={setFeedback} />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <PrimaryButton
                label="Submit Grade"
                onPress={handleSubmit}
                loading={submitting}
                disabled={!score.trim()}
                style={styles.submitBtn}
              />
            </Card>
          )}
        </ScrollView>
      )}

      <AppModal
        visible={successVisible}
        onClose={() => router.back()}
        icon="checkmark-circle-outline"
        title="Grade submitted"
        body="The student has been notified of their grade."
        primaryLabel="Done"
        onPrimary={() => router.back()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  notFound: {
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: 140,
  },
  infoCard: {
    gap: 8,
    alignItems: "flex-start",
  },
  infoTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    marginTop: 4,
  },
  infoMeta: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  answersCard: {
    gap: spacing.sm,
  },
  groupTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  answerRow: {
    gap: 2,
  },
  answerQuestion: {
    color: colors.textMuted,
    fontSize: 12,
  },
  answerText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  formCard: {
    gap: 4,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
