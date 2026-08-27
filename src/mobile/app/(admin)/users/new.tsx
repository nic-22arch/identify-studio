import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createUser } from "../../../src/api/admin";
import { ApiError } from "../../../src/api/client";
import { Badge } from "../../../src/components/Badge";
import { Card } from "../../../src/components/Card";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { TextField } from "../../../src/components/TextField";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing } from "../../../src/theme/tokens";
import type { UserRole } from "../../../src/types/user";

const ROLES: UserRole[] = ["student", "parent", "mentor", "admin"];

export default function NewUser() {
  const { token } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!token) return;
    setError(null);
    setSubmitting(true);
    try {
      await createUser({ email: email.trim(), password, full_name: fullName.trim(), role }, token);
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't create the user. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = email.trim() && password.length >= 8 && fullName.trim();

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="New User" />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.formCard}>
          <TextField placeholder="Full name" value={fullName} onChangeText={setFullName} />
          <TextField
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <TextField
            placeholder="Password (min 8 characters)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Text style={styles.label}>Role</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <Badge key={r} label={r} showDot={false} selected={role === r} onPress={() => setRole(r)} />
            ))}
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton
            label="Create User"
            onPress={handleCreate}
            loading={submitting}
            disabled={!canSubmit}
            style={styles.submitBtn}
          />
        </Card>
      </ScrollView>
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
  scroll: {
    padding: spacing.lg,
    paddingBottom: 140,
  },
  formCard: {
    gap: 4,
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
  submitBtn: {
    marginTop: spacing.lg,
  },
});
