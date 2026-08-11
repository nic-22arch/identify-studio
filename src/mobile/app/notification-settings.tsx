import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenBackground } from "../src/components/ScreenBackground";
import { colors, spacing, typography } from "../src/theme/tokens";

const PREFS_KEY = "identify-studio-engine:notification-prefs";

interface NotificationPrefs {
  assessmentResults: boolean;
  sessionReminders: boolean;
  programUpdates: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  assessmentResults: true,
  sessionReminders: true,
  programUpdates: false,
};

interface ToggleRow {
  key: keyof NotificationPrefs;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
}

const ROWS: ToggleRow[] = [
  {
    key: "assessmentResults",
    icon: "trophy-outline",
    label: "Assessment Results",
    description: "When your pathway results are ready",
  },
  {
    key: "sessionReminders",
    icon: "calendar-outline",
    label: "Session Reminders",
    description: "Upcoming coaching and class reminders",
  },
  {
    key: "programUpdates",
    icon: "megaphone-outline",
    label: "Program Updates",
    description: "New lessons and program changes",
  },
];

export default function NotificationSettings() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY).then((raw) => {
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) });
      setLoaded(true);
    });
  }, []);

  const toggle = (key: keyof NotificationPrefs) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => undefined);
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
