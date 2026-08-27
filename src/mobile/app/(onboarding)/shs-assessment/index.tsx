import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  finalizeAttempt,
  getCurrentAttempt,
  getQuestions,
  startAttempt,
  submitAnswers,
} from "../../../src/api/shsAssessment";
import { ApiError } from "../../../src/api/client";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { ProgressBar } from "../../../src/components/ProgressBar";
import { QuestionCard } from "../../../src/components/QuestionCard";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing, typography } from "../../../src/theme/tokens";
import type { SHSAnswerSubmission, SHSQuestion } from "../../../src/types/shsAssessment";

export default function SHSAssessment() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [questions, setQuestions] = useState<SHSQuestion[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, SHSAnswerSubmission>>({});

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    (async () => {
      try {
        const [questionList, current] = await Promise.all([
          getQuestions(),
          getCurrentAttempt(token),
        ]);
        if (cancelled) return;

        if (current) {
          const hydrated: Record<string, SHSAnswerSubmission> = {};
          current.answers.forEach((answer) => {
            hydrated[answer.question_id] = answer;
          });
          const firstUnanswered = questionList.findIndex((q) => !hydrated[q.id]);
          setAnswers(hydrated);
          setAttemptId(current.attempt_id);
          setCurrentIndex(firstUnanswered === -1 ? Math.max(0, questionList.length - 1) : firstUnanswered);
        } else {
          const attempt = await startAttempt(token);
          if (cancelled) return;
          setAttemptId(attempt.id);
        }
        setQuestions(questionList);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Couldn't load the assessment.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const question = questions[currentIndex];
  const currentAnswer = question ? answers[question.id] : undefined;
  const isAnswered = Boolean(
    currentAnswer &&
      (currentAnswer.response_value != null || currentAnswer.selected_option_id != null),
  );
  const isLast = currentIndex === questions.length - 1;

  const handleChange = (answer: SHSAnswerSubmission) => {
    setAnswers((prev) => ({ ...prev, [answer.question_id]: answer }));
  };

  const handleNext = async () => {
    if (!token || !attemptId || !question || !currentAnswer) return;
    setSaving(true);
    setError(null);
    try {
      await submitAnswers(attemptId, [currentAnswer], token);
      if (isLast) {
        await finalizeAttempt(attemptId, token);
        router.replace({ pathname: "/shs-assessment/reveal", params: { attemptId } });
      } else {
        setCurrentIndex((index) => index + 1);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save your answer.");
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    setCurrentIndex((index) => Math.max(0, index - 1));
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.fill}>
        <ActivityIndicator color={colors.navy} style={styles.loader} />
      </SafeAreaView>
    );
  }

  if (!question) {
    return (
      <SafeAreaView style={styles.fill}>
        <View style={styles.content}>
          <Text style={styles.errorText}>
            {error ?? "No SHS assessment questions are available right now."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <ProgressBar percentage={(currentIndex / questions.length) * 100} />
        <Text style={styles.stepLabel}>
          Question {currentIndex + 1} of {questions.length}
        </Text>

        <QuestionCard question={question} value={currentAnswer} onChange={handleChange} />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.actions}>
          {currentIndex > 0 ? (
            <Pressable
              style={styles.backCircle}
              onPress={handleBack}
              disabled={saving}
              hitSlop={12}
            >
              <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
            </Pressable>
          ) : (
            <View style={styles.spacer} />
          )}
          {isLast ? (
            <PrimaryButton
              label="See my SHS course pathway"
              onPress={handleNext}
              loading={saving}
              disabled={!isAnswered}
            />
          ) : (
            <Pressable
              style={[styles.nextCircle, (saving || !isAnswered) && styles.nextCircleDisabled]}
              onPress={handleNext}
              disabled={saving || !isAnswered}
              hitSlop={8}
            >
              {saving ? (
                <ActivityIndicator color={colors.navy} />
              ) : (
                <Ionicons name="chevron-forward" size={22} color={colors.navy} />
              )}
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loader: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  stepLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  errorText: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "auto",
  },
  spacer: {
    width: 1,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  nextCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  nextCircleDisabled: {
    opacity: 0.5,
  },
});
