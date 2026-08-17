import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listSessions } from "../../src/api/mentor";
import { Badge } from "../../src/components/Badge";
import { Card } from "../../src/components/Card";
import { EmptyState } from "../../src/components/EmptyState";
import { EmptyProgress } from "../../src/components/illustrations/EmptyProgress";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing, statusColors } from "../../src/theme/tokens";
import type { MentorSession, SessionStatus } from "../../src/types/mentor";

const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function MentorSessions() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<MentorSession[]>([]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listSessions(token);
      if (cancelled) return;
      data.sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime());
      setSessions(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Sessions" />

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={64} style={styles.skeletonRow} />
            ))}
          </View>
        ) : sessions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No sessions scheduled"
              body="Once an admin schedules a session with you, it'll show up here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {sessions.map((session, i) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  isLast={i === sessions.length - 1}
                  onPress={() => router.push(`/(mentor)/sessions/${session.id}`)}
                />
              ))}
            </Card>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

function SessionRow({
  session,
  isLast,
  onPress,
}: {
  session: MentorSession;
  isLast: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{new Date(session.scheduled_at).toLocaleString()}</Text>
        <Text style={styles.rowMeta}>{session.venue ?? "No venue set"}</Text>
      </View>
      <Badge label={SESSION_STATUS_LABEL[session.status]} color={statusColors[session.status]} />
    </Pressable>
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
