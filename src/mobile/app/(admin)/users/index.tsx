import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listUsers } from "../../../src/api/admin";
import { Badge } from "../../../src/components/Badge";
import { Card } from "../../../src/components/Card";
import { EmptyState } from "../../../src/components/EmptyState";
import { EmptyProgress } from "../../../src/components/illustrations/EmptyProgress";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/Skeleton";
import { UserRow } from "../../../src/components/UserRow";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing } from "../../../src/theme/tokens";
import type { AdminUserResponse } from "../../../src/types/admin";
import type { UserRole } from "../../../src/types/user";

const FILTERS: { key: UserRole | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "student", label: "Students" },
  { key: "parent", label: "Parents" },
  { key: "mentor", label: "Mentors" },
  { key: "admin", label: "Admins" },
];

export default function AdminUsers() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [filter, setFilter] = useState<UserRole | "all">("all");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listUsers(token, filter === "all" ? undefined : filter);
      if (cancelled) return;
      setUsers(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, filter]);

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Users" />
          <View style={styles.headerActions}>
            <Pressable onPress={() => router.push("/(admin)/links")} hitSlop={10} style={styles.iconBtn}>
              <Ionicons name="link-outline" size={20} color={colors.navy} />
            </Pressable>
            <Pressable onPress={() => router.push("/(admin)/users/new")} hitSlop={10} style={styles.addBtn}>
              <Ionicons name="add" size={22} color={colors.textInverse} />
            </Pressable>
          </View>
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <Badge
              key={f.key}
              label={f.label}
              showDot={false}
              selected={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </View>

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : users.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No users found"
              body="No users match this filter yet."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {users.map((user, i) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isLast={i === users.length - 1}
                  onPress={() => router.push(`/(admin)/users/${user.id}/edit`)}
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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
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
