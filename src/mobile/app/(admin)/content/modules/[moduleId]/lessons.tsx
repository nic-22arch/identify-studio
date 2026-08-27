import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createLesson, deleteLesson, listLessons } from "../../../../../src/api/adminContent";
import { Card } from "../../../../../src/components/Card";
import { EmptyState } from "../../../../../src/components/EmptyState";
import { EmptyProgress } from "../../../../../src/components/illustrations/EmptyProgress";
import { PrimaryButton } from "../../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../../src/components/Skeleton";
import { TextField } from "../../../../../src/components/TextField";
import { useAuth } from "../../../../../src/hooks/useAuth";
import { colors, spacing } from "../../../../../src/theme/tokens";
import type { Lesson } from "../../../../../src/types/programModule";

export default function AdminModuleLessons() {
  const { moduleId, moduleName } = useLocalSearchParams<{ moduleId: string; moduleName?: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token || !moduleId) return;
    let cancelled = false;
    (async () => {
      const data = await listLessons(moduleId, token);
      if (cancelled) return;
      setLessons(data.sort((a, b) => a.order_index - b.order_index));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, moduleId]);

  const load = useCallback(async () => {
    if (!token || !moduleId) return;
    const data = await listLessons(moduleId, token);
    setLessons(data.sort((a, b) => a.order_index - b.order_index));
  }, [token, moduleId]);

  const handleCreate = async () => {
    if (!token || !moduleId || !title.trim()) return;
    setCreating(true);
    try {
      await createLesson(moduleId, { title: title.trim(), order_index: lessons.length }, token);
      setTitle("");
      await load();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (lessonId: string) => {
    if (!token) return;
    await deleteLesson(lessonId, token);
    await load();
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title={moduleName ? `${moduleName} · Lessons` : "Lessons"} />
      </View>

      <View style={styles.content}>
        <Card style={styles.addCard}>
          <TextField placeholder="Lesson title" value={title} onChangeText={setTitle} />
          <PrimaryButton
            label="Add Lesson"
            onPress={handleCreate}
            loading={creating}
            disabled={!title.trim()}
            size="small"
            style={styles.addSubmit}
          />
        </Card>

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : lessons.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No lessons yet"
              body="Add a lesson above to start building this module."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {lessons.map((lesson, i) => (
                <View key={lesson.id} style={[styles.row, i === lessons.length - 1 && styles.rowLast]}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {lesson.title}
                  </Text>
                  <Pressable onPress={() => handleDelete(lesson.id)} hitSlop={10}>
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
    paddingBottom: 0,
    gap: spacing.lg,
  },
  addCard: {
    gap: spacing.sm,
  },
  addSubmit: {
    alignSelf: "flex-start",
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
});
