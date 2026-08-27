import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listMyStudents } from "../../src/api/mentor";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { NotificationBell } from "../../src/components/NotificationBell";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { StudentRow } from "../../src/components/StudentRow";
import { useAuth } from "../../src/hooks/useAuth";
import { useUnreadNotificationCount } from "../../src/hooks/useUnreadNotificationCount";
import { colors, spacing } from "../../src/theme/tokens";
import type { ManagedStudent } from "../../src/types/mentor";

export default function MentorStudents() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<ManagedStudent[]>([]);
  const unreadCount = useUnreadNotificationCount();

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listMyStudents(token);
      if (cancelled) return;
      setStudents(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Your Students" />
          <NotificationBell unreadCount={unreadCount} onPress={() => router.push("/notifications")} />
        </View>

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : students.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No students yet"
              body="Once an admin links a student to you, they'll show up here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {students.map((student, i) => (
                <StudentRow
                  key={student.student_id}
                  studentId={student.student_id}
                  meta={`Linked ${new Date(student.linked_at).toLocaleDateString()}`}
                  isLast={i === students.length - 1}
                  onPress={() => router.push(`/(mentor)/students/${student.student_id}`)}
                />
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
});
