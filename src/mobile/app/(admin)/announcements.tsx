import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { broadcastNotification, listUsers } from "../../src/api/admin";
import { ApiError } from "../../src/api/client";
import { Badge } from "../../src/components/Badge";
import { Card } from "../../src/components/Card";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { SectionHeader } from "../../src/components/SectionHeader";
import { TextField } from "../../src/components/TextField";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";
import type { AdminUserResponse } from "../../src/types/admin";
import type { UserRole } from "../../src/types/user";

type TargetMode = "everyone" | "role" | "user";

const ROLES: UserRole[] = ["student", "parent", "mentor", "admin"];

export default function AdminAnnouncements() {
  const { token } = useAuth();
  const [targetMode, setTargetMode] = useState<TargetMode>("everyone");
  const [role, setRole] = useState<UserRole>("student");
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!token || targetMode !== "user") return;
    listUsers(token).then(setUsers);
  }, [token, targetMode]);

  const handleSend = async () => {
    if (!token || !message.trim()) return;
    if (targetMode === "user" && !selectedUserId) return;
    setError(null);
    setSuccess(null);
    setSending(true);
    try {
      const body =
        targetMode === "everyone"
          ? { message: message.trim() }
          : targetMode === "role"
            ? { message: message.trim(), role }
            : { message: message.trim(), user_id: selectedUserId as string };
      const result = await broadcastNotification(body, token);
      setSuccess(`Sent to ${result.recipients_notified} recipient(s).`);
      setMessage("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send the announcement.");
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Announcements" />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.card}>
          <Text style={styles.label}>Send to</Text>
          <View style={styles.chipRow}>
            <Badge
              label="Everyone"
              showDot={false}
              selected={targetMode === "everyone"}
              onPress={() => setTargetMode("everyone")}
            />
            <Badge
              label="A role"
              showDot={false}
              selected={targetMode === "role"}
              onPress={() => setTargetMode("role")}
            />
            <Badge
              label="One user"
              showDot={false}
              selected={targetMode === "user"}
              onPress={() => setTargetMode("user")}
            />
          </View>

          {targetMode === "role" ? (
            <>
              <Text style={styles.label}>Role</Text>
              <View style={styles.chipRow}>
                {ROLES.map((r) => (
                  <Badge
                    key={r}
                    label={r}
                    showDot={false}
                    selected={role === r}
                    onPress={() => setRole(r)}
                  />
                ))}
              </View>
            </>
          ) : null}

          {targetMode === "user" ? (
            <>
              <Text style={styles.label}>User</Text>
              <View style={styles.chipRow}>
                {users.map((u) => (
                  <Badge
                    key={u.id}
                    label={u.full_name ?? u.email}
                    showDot={false}
                    selected={selectedUserId === u.id}
                    onPress={() => setSelectedUserId(u.id)}
                  />
                ))}
                {users.length === 0 ? <Text style={styles.emptyText}>Loading users...</Text> : null}
              </View>
            </>
          ) : null}

          <Text style={styles.label}>Message</Text>
          <TextField placeholder="Announcement message" value={message} onChangeText={setMessage} />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {success ? <Text style={styles.success}>{success}</Text> : null}

          <PrimaryButton
            label="Send Announcement"
            onPress={handleSend}
            loading={sending}
            disabled={!message.trim() || (targetMode === "user" && !selectedUserId)}
            style={styles.sendBtn}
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
  card: {
    gap: spacing.sm,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  success: {
    color: colors.mint,
    fontSize: 13,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  sendBtn: {
    marginTop: spacing.lg,
  },
});
