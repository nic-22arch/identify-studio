import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getAdminDashboard } from "../../src/api/admin";
import { Card } from "../../src/components/Card";
import { NotificationBell } from "../../src/components/NotificationBell";
import { SectionHeader } from "../../src/components/SectionHeader";
import { Skeleton } from "../../src/components/Skeleton";
import { useAuth } from "../../src/hooks/useAuth";
import { useUnreadNotificationCount } from "../../src/hooks/useUnreadNotificationCount";
import { colors, radii, spacing, typography } from "../../src/theme/tokens";
import type { AdminDashboardSummary } from "../../src/types/admin";

const ROLE_LABEL: Record<string, string> = {
  student: "Students",
  parent: "Parents",
  mentor: "Mentors",
  admin: "Admins",
  unassigned: "Unassigned",
};

export default function AdminOverview() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const unreadCount = useUnreadNotificationCount();

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await getAdminDashboard(token);
      if (cancelled) return;
      setSummary(data);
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
          <SectionHeader title="Overview" />
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push("/(admin)/announcements")}
              hitSlop={10}
              style={styles.iconBtn}
            >
              <Ionicons name="megaphone-outline" size={20} color={colors.navy} />
            </Pressable>
            <NotificationBell unreadCount={unreadCount} onPress={() => router.push("/notifications")} />
          </View>
        </View>

        {loading || !summary ? (
          <View style={styles.skeletonWrap}>
            <View style={styles.tileRow}>
              <Skeleton height={90} radius={radii.lg} style={styles.tileSkeleton} />
              <Skeleton height={90} radius={radii.lg} style={styles.tileSkeleton} />
            </View>
            <Skeleton height={140} radius={radii.lg} />
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <View style={styles.tileRow}>
              <StatTile
                icon="checkmark-done-outline"
                label="Pending Grading"
                value={String(summary.pending_quiz_grading)}
                color={colors.gold}
                tint={colors.goldSoft}
              />
              <StatTile
                icon="calendar-outline"
                label="Upcoming Sessions"
                value={String(summary.upcoming_sessions)}
                color={colors.mint}
                tint={colors.mintSoft}
              />
            </View>

            <Card variant="dark" style={styles.sectionCard}>
              <Text style={styles.sectionTitleDark}>Users by Role</Text>
              {Object.entries(summary.user_counts_by_role).map(([role, count]) => (
                <View key={role} style={styles.roleRow}>
                  <Text style={styles.roleLabel}>{ROLE_LABEL[role] ?? role}</Text>
                  <Text style={styles.roleValue}>{count}</Text>
                </View>
              ))}
            </Card>

            <Text style={styles.groupTitle}>Recent Signups</Text>
            <Card style={styles.groupCard}>
              {summary.recent_signups.length === 0 ? (
                <Text style={styles.emptyText}>No signups yet.</Text>
              ) : (
                summary.recent_signups.map((user, i) => (
                  <View
                    key={user.id}
                    style={[styles.signupRow, i === summary.recent_signups.length - 1 && styles.rowLast]}
                  >
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {user.full_name ?? user.email}
                    </Text>
                    <Text style={styles.rowMeta}>{user.role ?? "unassigned"}</Text>
                  </View>
                ))
              )}
            </Card>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

function StatTile({
  icon,
  label,
  value,
  color,
  tint,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
  tint: string;
}) {
  return (
    <Card style={[styles.statTile, { backgroundColor: tint, borderColor: "transparent" }]}>
      <View style={[styles.statIcon, { backgroundColor: colors.surface }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
  scroll: {
    gap: spacing.lg,
    paddingBottom: 140,
  },
  tileRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  tileSkeleton: {
    flex: 1,
  },
  statTile: {
    flex: 1,
    padding: spacing.md,
    alignItems: "flex-start",
    gap: 6,
    borderWidth: 1,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: "800",
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  sectionCard: {
    gap: spacing.sm,
  },
  sectionTitleDark: {
    color: colors.textInverse,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  roleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  roleLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 14,
  },
  roleValue: {
    color: colors.textInverse,
    fontSize: 14,
    fontWeight: "700",
  },
  groupTitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  groupCard: {
    padding: 0,
    overflow: "hidden",
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    padding: spacing.lg,
  },
  signupRow: {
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
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    textTransform: "capitalize",
  },
});
