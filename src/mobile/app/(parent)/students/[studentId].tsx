import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getAssignedMentor,
  getStudentDashboard,
  getStudentQuizGrades,
  type AssignedMentor,
} from "../../../src/api/parent";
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
  const [mentor, setMentor] = useState<AssignedMentor | null>(null);

  useEffect(() => {
    if (!token || !studentId) return;
    let cancelled = false;
    (async () => {
      try {
        const [dashboardData, grades, assignedMentor] = await Promise.all([
          getStudentDashboard(studentId, token),
          getStudentQuizGrades(studentId, token),
          getAssignedMentor(studentId, token).catch(() => null),
        ]);
        if (cancelled) return;
        setDashboard(dashboardData);
        setQuizGrades(grades);
        setMentor(assignedMentor);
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
          <MentorCard mentor={mentor} />
          <Card>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No progress yet"
              body="This student hasn't completed the IDENTIFY Assessment yet."
            />
          </Card>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <MentorCard mentor={mentor} />
          <StudentDashboardView dashboard={dashboard} quizGrades={quizGrades} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function MentorCard({ mentor }: { mentor: AssignedMentor | null }) {
  return (
    <Card style={styles.mentorCard}>
      <Text style={styles.mentorLabel}>Mentor</Text>
      <Text style={styles.mentorName}>
        {mentor ? (mentor.full_name ?? mentor.email) : "No mentor assigned yet"}
      </Text>
    </Card>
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
  mentorCard: {
    marginBottom: spacing.md,
    gap: 2,
  },
  mentorLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  mentorName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
});
