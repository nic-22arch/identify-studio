import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  createAdminQuiz,
  deleteAdminQuiz,
  listAdminQuizzes,
  listLessons,
  listProgramModules,
} from "../../../../src/api/adminContent";
import { Card } from "../../../../src/components/Card";
import { EmptyState } from "../../../../src/components/EmptyState";
import { EmptyProgress } from "../../../../src/components/illustrations/EmptyProgress";
import { PrimaryButton } from "../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../src/components/Skeleton";
import { TextField } from "../../../../src/components/TextField";
import { useAuth } from "../../../../src/hooks/useAuth";
import { colors, spacing } from "../../../../src/theme/tokens";
import type { Lesson, ProgramModule } from "../../../../src/types/programModule";
import type { Quiz } from "../../../../src/types/quiz";

export default function AdminQuizzes() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [modules, setModules] = useState<ProgramModule[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [maxAttempts, setMaxAttempts] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listAdminQuizzes(token);
      if (cancelled) return;
      setQuizzes(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const data = await listAdminQuizzes(token);
    setQuizzes(data);
  }, [token]);

  useEffect(() => {
    if (!showAdd || !token || modules.length > 0) return;
    listProgramModules(token).then(setModules);
  }, [showAdd, token, modules.length]);

  const handleSelectModule = async (moduleId: string) => {
    if (!token) return;
    setSelectedModuleId(moduleId);
    setSelectedLessonId(null);
    const data = await listLessons(moduleId, token);
    setLessons(data);
  };

  const handleCreate = async () => {
    if (!token || !title.trim() || !selectedLessonId) {
      setError("Choose a lesson and enter a title.");
      return;
    }
    setError(null);
    setCreating(true);
    try {
      await createAdminQuiz(
        {
          lesson_id: selectedLessonId,
          title: title.trim(),
          questions: [],
          max_attempts: maxAttempts.trim() ? Number(maxAttempts) : null,
        },
        token,
      );
      setTitle("");
      setMaxAttempts("");
      setSelectedModuleId(null);
      setSelectedLessonId(null);
      setShowAdd(false);
      await load();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (quizId: string) => {
    if (!token) return;
    await deleteAdminQuiz(quizId, token);
    await load();
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Quizzes" />
          <Pressable onPress={() => setShowAdd((v) => !v)} hitSlop={10} style={styles.addBtn}>
            <Ionicons name={showAdd ? "close" : "add"} size={22} color={colors.textInverse} />
          </Pressable>
        </View>

        {showAdd ? (
          <ScrollView style={styles.addScroll}>
            <Card style={styles.addCard}>
              <Text style={styles.label}>Module</Text>
              <View style={styles.chipRow}>
                {modules.map((module) => (
                  <Pressable
                    key={module.id}
                    onPress={() => handleSelectModule(module.id)}
                    style={[styles.chip, selectedModuleId === module.id && styles.chipSelected]}
                  >
                    <Text
                      style={[styles.chipLabel, selectedModuleId === module.id && styles.chipLabelSelected]}
                      numberOfLines={1}
                    >
                      {module.module_name}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {selectedModuleId ? (
                <>
                  <Text style={styles.label}>Lesson</Text>
                  <View style={styles.chipRow}>
                    {lessons.map((lesson) => (
                      <Pressable
                        key={lesson.id}
                        onPress={() => setSelectedLessonId(lesson.id)}
                        style={[styles.chip, selectedLessonId === lesson.id && styles.chipSelected]}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            selectedLessonId === lesson.id && styles.chipLabelSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {lesson.title}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}

              <TextField placeholder="Quiz title" value={title} onChangeText={setTitle} />
              <TextField
                placeholder="Max attempts (leave blank for unlimited)"
                value={maxAttempts}
                onChangeText={setMaxAttempts}
                keyboardType="numeric"
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <PrimaryButton
                label="Create Quiz"
                onPress={handleCreate}
                loading={creating}
                disabled={!title.trim() || !selectedLessonId}
                size="small"
                style={styles.addSubmit}
              />
            </Card>
          </ScrollView>
        ) : null}

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : quizzes.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No quizzes yet"
              body="Create a quiz above and attach questions to it."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {quizzes.map((quiz, i) => (
                <View key={quiz.id} style={[styles.row, i === quizzes.length - 1 && styles.rowLast]}>
                  <Pressable
                    style={styles.rowInfo}
                    onPress={() => router.push(`/(admin)/content/quizzes/${quiz.id}/edit`)}
                  >
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {quiz.title}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {quiz.questions.length} question{quiz.questions.length === 1 ? "" : "s"} ·{" "}
                      {quiz.max_attempts != null ? `${quiz.max_attempts} attempts` : "Unlimited attempts"}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => handleDelete(quiz.id)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={18} color={colors.coral} />
                  </Pressable>
                </View>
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
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  addScroll: {
    maxHeight: 460,
  },
  addCard: {
    gap: spacing.sm,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.backgroundAlt,
  },
  chipSelected: {
    backgroundColor: colors.navy,
  },
  chipLabel: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "700",
    maxWidth: 140,
  },
  chipLabelSelected: {
    color: colors.textInverse,
  },
  addSubmit: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
  },
  emptyCard: {
    paddingVertical: 32,
  },
  listCard: {
    padding: 0,
    overflow: "hidden",
    marginBottom: 140,
  },
  skeletonCard: {
    gap: spacing.md,
  },
  skeletonRow: {
    borderRadius: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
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
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
});
