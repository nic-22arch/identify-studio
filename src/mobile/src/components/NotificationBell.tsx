import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { colors } from "../theme/tokens";

interface NotificationBellProps {
  unreadCount?: number;
  onPress?: () => void;
}

export function NotificationBell({ unreadCount = 0, onPress }: NotificationBellProps) {
  return (
    <Pressable style={styles.bell} onPress={onPress} hitSlop={8}>
      <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
      {unreadCount > 0 ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
});
