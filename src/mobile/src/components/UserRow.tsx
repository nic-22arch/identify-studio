import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/tokens";
import type { AdminUserResponse } from "../types/admin";
import { Badge } from "./Badge";

interface UserRowProps {
  user: AdminUserResponse;
  onPress: () => void;
  isLast?: boolean;
}

export function UserRow({ user, onPress, isLast }: UserRowProps) {
  return (
    <Pressable onPress={onPress} style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {user.full_name ?? user.email}
        </Text>
        <Text style={styles.email} numberOfLines={1}>
          {user.email}
        </Text>
      </View>
      {user.role ? <Badge label={user.role} /> : null}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  info: {
    flex: 1,
  },
  name: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  email: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
});
