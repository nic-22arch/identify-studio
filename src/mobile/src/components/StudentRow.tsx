import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/tokens";
import { Avatar } from "./Avatar";

interface StudentRowProps {
  studentId: string;
  label?: string;
  meta?: string;
  onPress: () => void;
  isLast?: boolean;
}

export function StudentRow({ studentId, label, meta, onPress, isLast }: StudentRowProps) {
  const displayLabel = label ?? studentId;

  return (
    <Pressable onPress={onPress} style={[styles.row, isLast && styles.rowLast]}>
      <Avatar initial={displayLabel.charAt(0).toUpperCase()} size={40} />
      <View style={styles.info}>
        <Text style={styles.label} numberOfLines={1}>
          {displayLabel}
        </Text>
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  info: {
    flex: 1,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
});
