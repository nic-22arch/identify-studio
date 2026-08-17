import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenBackground } from "../src/components/ScreenBackground";
import { useAuth } from "../src/hooks/useAuth";
import { colors, spacing, typography } from "../src/theme/tokens";
import type { NotificationPreferences } from "../src/types/user";

const PREFS_KEY = "identify-studio-engine:notification-prefs";

const DEFAULT_PREFS: NotificationPreferences = {
  assessment_results: true,
  session_reminders: true,
  program_updates: false,
};

interface ToggleRow {
  key: keyof NotificationPreferences;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
}

const ROWS: ToggleRow[] = [
  {
    key: "assessment_results",
    icon: "trophy-outline",
    label: "Assessment Results",
    description: "When your pathway results are ready",
  },
  {
    key: "session_reminders",
    icon: "calendar-outline",
    label: "Session Reminders",
    description: "Upcoming coaching and class reminders",
  },
  {
    key: "program_updates",
    icon: "megaphone-outline",
    label: "Program Updates",
    description: "New lessons and program changes",
  },
];

export default function NotificationSettings() {
  const { user, updateUser } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  // Re-sync local state whenever the server-provided preferences change,
  // adjusted during render (React's recommended pattern) rather than in an
  // effect, by tracking the previous value of the thing we're watching.
  const [syncedUserPrefs, setSyncedUserPrefs] = useState(user?.notification_preferences);
  if (user?.notification_preferences !== syncedUserPrefs) {
    setSyncedUserPrefs(user?.notification_preferences);
    if (user?.notification_preferences) {
      setPrefs({ ...DEFAULT_PREFS, ...user.notification_preferences });
      setLoaded(true);
    }
  }

  useEffect(() => {
    if (user?.notification_preferences) return;
    AsyncStorage.getItem(PREFS_KEY).then((raw) => {
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPreferences>) });
      setLoaded(true);
    });
  }, [user?.notification_preferences]);

  const toggle = (key: keyof NotificationPreferences) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
      updateUser({ notification_preferences: next }).catch(() => undefined);
      return next;
    });
  };

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>Choose what you want to hear about</Text>

          {loaded ? (
            <View style={styles.rowsWrap}>
              {ROWS.map((row, i) => (
                <View key={row.key} style={[styles.row, i === ROWS.length - 1 && styles.rowLast]}>
                  <View style={styles.rowIcon}>
                    <Ionicons name={row.icon} size={18} color={colors.navy} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>{row.label}</Text>
                    <Text style={styles.rowDescription}>{row.description}</Text>
                  </View>
                  <Switch
                    value={prefs[row.key]}
                    onValueChange={() => toggle(row.key)}
                    trackColor={{ false: colors.trackFill, true: colors.navy }}
                    thumbColor={colors.surface}
                  />
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  back: {
    marginHorizontal: 20,
    marginTop: 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 24,
    marginBottom: 6,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.xl,
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  rowDescription: {
    color: colors.textSecondary,
    fontSize: 12,
  },
});
