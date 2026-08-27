import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listAdminQuizzes, updateAdminQuiz } from "../../../../../src/api/adminContent";
import { ApiError } from "../../../../../src/api/client";
import { Badge } from "../../../../../src/components/Badge";
import { Card } from "../../../../../src/components/Card";
import { PrimaryButton } from "../../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../../src/components/Skeleton";
import { TextField } from "../../../../../src/components/TextField";
import { useAuth } from "../../../../../src/hooks/useAuth";
import { colors, spacing } from "../../../../../src/theme/tokens";
import type { Quiz, QuizQuestion } from "../../../../../src/types/quiz";

export default function EditQuiz() {
  const { quizId } = useLocalSearchParams<{ quizId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [maxAttempts, setMaxAttempts] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [newPrompt, setNewPrompt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!token || !quizId) return;
    let cancelled = false;
    (async () => {
      const quizzes = await listAdminQuizzes(token);
      if (cancelled) return;
      const found = quizzes.find((q) => q.id === quizId) ?? null;
      setQuiz(found);
      setTitle(found?.title ?? "");
      setInstructions(found?.instructions ?? "");
      setMaxAttempts(found?.max_attempts != null ? String(found.max_attempts) : "");
      setQuestions(found?.questions ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, quizId]);

  const addQuestion = () => {
    if (!newPrompt.trim()) return;
    setQuestions((prev) => [
      ...prev,
      { id: `q-${prev.length + 1}`, prompt: newPrompt.trim(), question_type: "short_answer", options: null },
    ]);
    setNewPrompt("");
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleSave = async () => {
    if (!token || !quiz) return;
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await updateAdminQuiz(
        quiz.id,
        {
          title: title.trim(),
          instructions: instructions.trim() || null,
          max_attempts: maxAttempts.trim() ? Number(maxAttempts) : null,
          questions,
        },
        token,
      );
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the quiz. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Edit Quiz" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={200} radius={22} />
        </View>
      ) : !quiz ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>This quiz couldn&apos;t be found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.formCard}>
            <TextField placeholder="Title" value={title} onChangeText={setTitle} />
            <TextField placeholder="Instructions (optional)" value={instructions} onChangeText={setInstructions} />
            <TextField
              placeholder="Max attempts (leave blank for unlimited)"
              value={maxAttempts}
              onChangeText={setMaxAttempts}
              keyboardType="numeric"
            />
          </Card>

          <Card style={styles.questionsCard}>
            <Text style={styles.label}>Questions ({questions.length})</Text>
            {questions.map((question) => (
              <View key={question.id} style={styles.questionRow}>
                <Text style={styles.questionPrompt} numberOfLines={2}>
                  {question.prompt}
                </Text>
                <Pressable onPress={() => removeQuestion(question.id)} hitSlop={10}>
                  <Ionicons name="close-circle" size={20} color={colors.coral} />
                </Pressable>
              </View>
            ))}
            <View style={styles.addQuestionRow}>
              <TextField placeholder="New question prompt" value={newPrompt} onChangeText={setNewPrompt} />
              <Badge label="Add Question" showDot={false} onPress={addQuestion} />
            </View>
          </Card>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton
            label={saved ? "Saved" : "Save Quiz"}
            onPress={handleSave}
            loading={saving}
            disabled={!title.trim()}
            style={styles.saveBtn}
          />
        </ScrollView>
      )}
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
  formCard: {
    gap: 4,
  },
  questionsCard: {
    gap: spacing.sm,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  questionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  questionPrompt: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
  },
  addQuestionRow: {
    gap: 8,
    alignItems: "flex-start",
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
  saveBtn: {
    marginTop: 4,
  },
});
