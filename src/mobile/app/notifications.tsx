import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listMyNotifications, markAllRead, markRead } from "../src/api/notifications";
import { Card } from "../src/components/Card";
import { EmptyState } from "../src/components/EmptyState";
import { EmptyProgress } from "../src/components/illustrations/EmptyProgress";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { SectionHeader } from "../src/components/SectionHeader";
import { Skeleton } from "../src/components/Skeleton";
import { useAuth } from "../src/hooks/useAuth";
import { colors, spacing } from "../src/theme/tokens";
import type { Notification } from "../src/types/notification";

export default function Notifications() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [markingAll, setMarkingAll] = useState(false);

  const reload = useCallback(() => {
    if (!token) return;
    listMyNotifications(token)
      .then(setNotifications)
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handlePress = async (notification: Notification) => {
    if (!token || notification.read_at) return;
    const updated = await markRead(notification.id, token);
    setNotifications((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    setMarkingAll(true);
    try {
      await markAllRead(token);
      reload();
    } finally {
      setMarkingAll(false);
    }
  };

  const hasUnread = notifications.some((n) => !n.read_at);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Notifications" />
      </View>

      <View style={styles.content}>
        {hasUnread ? (
          <PrimaryButton
            label="Mark All Read"
            onPress={handleMarkAllRead}
            loading={markingAll}
            variant="gold"
            style={styles.markAllBtn}
          />
        ) : null}

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={64} style={styles.skeletonRow} />
            ))}
          </View>
        ) : notifications.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No notifications yet"
              body="You'll see updates about your account here."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {notifications.map((notification, i) => (
                <Pressable
                  key={notification.id}
                  onPress={() => handlePress(notification)}
                  style={[
                    styles.row,
                    i === notifications.length - 1 && styles.rowLast,
                    !notification.read_at && styles.rowUnread,
                  ]}
                >
                  {!notification.read_at ? <View style={styles.unreadDot} /> : null}
                  <View style={styles.rowText}>
                    <Text style={styles.message}>{notification.message}</Text>
                    <Text style={styles.date}>
                      {new Date(notification.created_at).toLocaleString()}
                    </Text>
                  </View>
                </Pressable>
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
    gap: spacing.md,
  },
  markAllBtn: {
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
    gap: spacing.sm,
  },
  skeletonRow: {
    borderRadius: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowUnread: {
    backgroundColor: colors.backgroundAlt,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.coral,
    marginTop: 6,
  },
  rowText: {
    flex: 1,
  },
  message: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  date: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
