import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../../../../src/api/client";
import { listQuizzesForLesson, startAttempt, submitAttempt } from "../../../../../src/api/quizzes";
import { AppModal } from "../../../../../src/components/AppModal";
import { Card } from "../../../../../src/components/Card";
import { PrimaryButton } from "../../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../../src/components/Skeleton";
import { TextField } from "../../../../../src/components/TextField";
import { useAuth } from "../../../../../src/hooks/useAuth";
import { colors, radii, spacing, typography } from "../../../../../src/theme/tokens";
import type { Quiz, QuizSubmission } from "../../../../../src/types/quiz";

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function QuizTaking() {
  const { lessonId, quizId } = useLocalSearchParams<{ lessonId: string; quizId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [submission, setSubmission] = useState<QuizSubmission | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successVisible, setSuccessVisible] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const autoSubmittedRef = useRef(false);
  const answersRef = useRef<Record<string, string>>({});

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    if (!token || !lessonId || !quizId) return;
    let cancelled = false;
    (async () => {
      try {
        const [quizzes, attempt] = await Promise.all([
          listQuizzesForLesson(lessonId, token),
          startAttempt(quizId, token),
        ]);
        if (cancelled) return;
        setQuiz(quizzes.find((q) => q.id === quizId) ?? null);
        setSubmission(attempt);
        setAnswers(attempt.answers);
      } catch (err) {
        if (!cancelled && err instanceof ApiError && err.status === 409) {
          setExhausted(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, lessonId, quizId]);

  const attemptsRemaining =
    quiz?.max_attempts != null && submission
      ? Math.max(0, quiz.max_attempts - submission.attempt_number + 1)
      : null;

  const doSubmit = useCallback(
    async (currentAnswers: Record<string, string>) => {
      if (!token || !submission) return;
      setError(null);
      setSubmitting(true);
      try {
        await submitAttempt(submission.id, currentAnswers, token);
        setSuccessVisible(true);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
    [token, submission],
  );

  // Countdown, always derived from the server's deadline_at — never a locally
  // stored start time, so the client can't just claim it started later.
  useEffect(() => {
    if (!submission?.deadline_at) return;
    const deadline = new Date(submission.deadline_at).getTime();

    const tick = () => {
      const remaining = deadline - Date.now();
      setRemainingMs(remaining);
      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        doSubmit(answersRef.current);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [submission?.deadline_at, doSubmit]);

  const handleSubmit = () => doSubmit(answers);

  const allAnswered = quiz ? quiz.questions.every((q) => (answers[q.id] ?? "").trim().length > 0) : false;

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title={quiz?.title ?? "Quiz"} />
        {remainingMs !== null ? (
          <Text style={[styles.timer, remainingMs < 60000 && styles.timerUrgent]}>
            {formatRemaining(remainingMs)}
          </Text>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={80} radius={radii.lg} />
          <Skeleton height={80} radius={radii.lg} style={styles.skeletonGap} />
        </View>
      ) : !quiz ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>This quiz couldn&apos;t be found.</Text>
        </View>
      ) : exhausted ? (
        <View style={styles.content}>
          <Card>
            <Text style={styles.notFound}>You&apos;ve used all your attempts for this quiz.</Text>
          </Card>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {quiz.instructions ? <Text style={styles.instructions}>{quiz.instructions}</Text> : null}
          {attemptsRemaining !== null ? (
            <Text style={styles.attemptsHint}>
              {attemptsRemaining} attempt{attemptsRemaining === 1 ? "" : "s"} remaining
            </Text>
          ) : null}

          {quiz.questions.map((question, index) => (
            <Card key={question.id} style={styles.questionCard}>
              <Text style={styles.questionPrompt}>
                {index + 1}. {question.prompt}
              </Text>
              {question.question_type === "multiple_choice" && question.options ? (
                <View style={styles.optionsWrap}>
                  {question.options.map((option) => {
                    const selected = answers[question.id] === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        onPress={() => setAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                        style={[styles.option, selected && styles.optionSelected]}
                      >
                        <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <TextField
                  placeholder="Your answer"
                  value={answers[question.id] ?? ""}
                  onChangeText={(value) => setAnswers((prev) => ({ ...prev, [question.id]: value }))}
                />
              )}
            </Card>
          ))}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {!allAnswered && quiz ? (
            <Text style={styles.answeredHint}>
              {quiz.questions.filter((q) => (answers[q.id] ?? "").trim().length > 0).length} of{" "}
              {quiz.questions.length} answered
            </Text>
          ) : null}

          <PrimaryButton
            label="Submit Quiz"
            onPress={handleSubmit}
            loading={submitting}
            disabled={!allAnswered}
            style={styles.submitBtn}
          />
        </ScrollView>
      )}

      <AppModal
        visible={successVisible}
        onClose={() => router.back()}
        icon="checkmark-circle-outline"
        title="Quiz submitted"
        body="Your answers have been sent to your mentor for grading."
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
  timer: {
    marginLeft: "auto",
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  timerUrgent: {
    color: colors.coral,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  skeletonGap: {
    marginTop: spacing.md,
  },
  notFound: {
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 140,
  },
  instructions: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  attemptsHint: {
    ...typography.caption,
    color: colors.textMuted,
  },
  questionCard: {
    gap: spacing.sm,
  },
  questionPrompt: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  optionsWrap: {
    gap: spacing.sm,
  },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  optionSelected: {
    borderColor: colors.navy,
    backgroundColor: colors.navySoft,
  },
  optionLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "500",
  },
  optionLabelSelected: {
    color: colors.navy,
    fontWeight: "700",
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
  answeredHint: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
