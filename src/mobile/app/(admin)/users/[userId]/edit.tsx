import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { deactivateUser, listUsers, updateUser } from "../../../../src/api/admin";
import { ApiError } from "../../../../src/api/client";
import { AppModal } from "../../../../src/components/AppModal";
import { Badge } from "../../../../src/components/Badge";
import { Card } from "../../../../src/components/Card";
import { PrimaryButton } from "../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../src/components/Skeleton";
import { TextField } from "../../../../src/components/TextField";
import { useAuth } from "../../../../src/hooks/useAuth";
import { colors, spacing } from "../../../../src/theme/tokens";
import type { AdminUserResponse } from "../../../../src/types/admin";
import type { UserRole } from "../../../../src/types/user";

const ROLES: UserRole[] = ["student", "parent", "mentor", "admin"];

export default function EditUser() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AdminUserResponse | null>(null);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [saving, setSaving] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);

  useEffect(() => {
    if (!token || !userId) return;
    let cancelled = false;
    (async () => {
      const users = await listUsers(token);
      if (cancelled) return;
      const found = users.find((u) => u.id === userId) ?? null;
      setUser(found);
      setFullName(found?.full_name ?? "");
      setRole((found?.role as UserRole) ?? "student");
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, userId]);

  const handleSave = async () => {
    if (!token || !user) return;
    setError(null);
    setSaving(true);
    try {
      await updateUser(user.id, { full_name: fullName.trim(), role }, token);
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!token || !user) return;
    setDeactivating(true);
    try {
      await deactivateUser(user.id, token);
      router.back();
    } finally {
      setDeactivating(false);
      setConfirmVisible(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Edit User" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={200} radius={22} />
        </View>
      ) : !user ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>This user couldn&apos;t be found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.formCard}>
            <Text style={styles.email}>{user.email}</Text>
            <TextField placeholder="Full name" value={fullName} onChangeText={setFullName} />

            <Text style={styles.label}>Role</Text>
            <View style={styles.roleRow}>
              {ROLES.map((r) => (
                <Badge key={r} label={r} showDot={false} selected={role === r} onPress={() => setRole(r)} />
              ))}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <PrimaryButton
              label="Save Changes"
              onPress={handleSave}
              loading={saving}
              disabled={!fullName.trim()}
              style={styles.saveBtn}
            />
            {user.role === "student" ? (
              <PrimaryButton
                label="View Assessment Result"
                onPress={() =>
                  router.push({
                    pathname: "/(admin)/students/[studentId]/result",
                    params: { studentId: user.id },
                  })
                }
                variant="gold"
                style={styles.viewResultBtn}
              />
            ) : null}
            <PrimaryButton
              label="Deactivate User"
              onPress={() => setConfirmVisible(true)}
              variant="danger"
              style={styles.deactivateBtn}
            />
          </Card>
        </ScrollView>
      )}

      <AppModal
        visible={confirmVisible}
        onClose={() => setConfirmVisible(false)}
        icon="ban-outline"
        danger
        title="Deactivate this user?"
        body="They'll be signed out and unable to log back in. This can be reversed later."
        primaryLabel="Deactivate"
        onPrimary={handleDeactivate}
        primaryLoading={deactivating}
      />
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
    paddingBottom: 140,
  },
  formCard: {
    gap: 4,
  },
  email: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: spacing.sm,
    marginBottom: 8,
  },
  roleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  saveBtn: {
    marginTop: spacing.lg,
  },
  viewResultBtn: {
    marginTop: spacing.sm,
  },
  deactivateBtn: {
    marginTop: spacing.sm,
  },
});
