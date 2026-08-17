import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getStudentDashboard, getStudentQuizGrades } from "../../../src/api/parent";
import { ApiError } from "../../../src/api/client";
import { Card } from "../../../src/components/Card";
import { EmptyState } from "../../../src/components/EmptyState";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/Skeleton";
import { StudentDashboardView } from "../../../src/components/StudentDashboardView";
import { EmptyProgress } from "../../../src/components/illustrations/EmptyProgress";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing } from "../../../src/theme/tokens";
import type { DashboardResponse } from "../../../src/types/dashboard";
import type { QuizSubmission } from "../../../src/types/quiz";

export default function ParentStudentDetail() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [quizGrades, setQuizGrades] = useState<QuizSubmission[]>([]);

  useEffect(() => {
    if (!token || !studentId) return;
    let cancelled = false;
    (async () => {
      try {
        const [dashboardData, grades] = await Promise.all([
          getStudentDashboard(studentId, token),
          getStudentQuizGrades(studentId, token),
        ]);
        if (cancelled) return;
        setDashboard(dashboardData);
        setQuizGrades(grades);
      } catch (err) {
        if (!cancelled && !(err instanceof ApiError && err.status === 404)) throw err;
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, studentId]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Student Dashboard" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={140} radius={22} />
          <Skeleton height={200} radius={22} style={styles.skeletonGap} />
        </View>
      ) : !dashboard ? (
        <View style={styles.content}>
          <Card>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No progress yet"
              body="This student hasn't completed their placement assessment yet."
            />
          </Card>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <StudentDashboardView dashboard={dashboard} quizGrades={quizGrades} />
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
  skeletonGap: {
    marginTop: spacing.md,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: 140,
  },
});
