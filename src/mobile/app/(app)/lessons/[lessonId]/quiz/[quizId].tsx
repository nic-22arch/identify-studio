import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../../../../src/api/client";
import { listQuizzesForLesson, submitQuiz } from "../../../../../src/api/quizzes";
import { AppModal } from "../../../../../src/components/AppModal";
import { Card } from "../../../../../src/components/Card";
import { PrimaryButton } from "../../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../../src/components/Skeleton";
import { TextField } from "../../../../../src/components/TextField";
import { useAuth } from "../../../../../src/hooks/useAuth";
import { colors, radii, spacing, typography } from "../../../../../src/theme/tokens";
import type { Quiz } from "../../../../../src/types/quiz";

export default function QuizTaking() {
  const { lessonId, quizId } = useLocalSearchParams<{ lessonId: string; quizId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successVisible, setSuccessVisible] = useState(false);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    if (!token || !lessonId) return;
    let cancelled = false;
    (async () => {
      const quizzes = await listQuizzesForLesson(lessonId, token);
      if (cancelled) return;
      setQuiz(quizzes.find((q) => q.id === quizId) ?? null);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, lessonId, quizId]);

  const attemptsRemaining =
    quiz?.max_attempts != null ? Math.max(0, quiz.max_attempts - attemptsUsed) : null;

  const handleSubmit = async () => {
    if (!token || !quiz) return;
    setError(null);
    setSubmitting(true);
    try {
      await submitQuiz(quiz.id, answers, token);
      setSuccessVisible(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setExhausted(true);
        setAttemptsUsed((n) => n + 1);
      } else {
        setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const allAnswered = quiz ? quiz.questions.every((q) => (answers[q.id] ?? "").trim().length > 0) : false;

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title={quiz?.title ?? "Quiz"} />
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
