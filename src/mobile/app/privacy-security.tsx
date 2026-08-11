import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "../src/components/AppModal";
import { ScreenBackground } from "../src/components/ScreenBackground";
import { SectionHeader } from "../src/components/SectionHeader";
import { colors, radii, spacing, typography } from "../src/theme/tokens";

const APP_LOCK_KEY = "identify-studio-engine:app-lock-enabled";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface ActionRow {
  icon: IoniconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}

export default function PrivacySecurity() {
  const [appLock, setAppLock] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [comingSoonFeature, setComingSoonFeature] = useState<string | null>(null);
  const [deleteVisible, setDeleteVisible] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(APP_LOCK_KEY).then((raw) => {
      setAppLock(raw === "true");
      setLoaded(true);
    });
  }, []);

  const toggleAppLock = (value: boolean) => {
    setAppLock(value);
    AsyncStorage.setItem(APP_LOCK_KEY, String(value)).catch(() => undefined);
  };

  const accountRows: ActionRow[] = [
    {
      icon: "key-outline",
      label: "Change Password",
      onPress: () => setComingSoonFeature("Change Password"),
    },
    {
      icon: "download-outline",
      label: "Download My Data",
      onPress: () => setComingSoonFeature("Download My Data"),
    },
    {
      icon: "trash-outline",
      label: "Delete My Account",
      danger: true,
      onPress: () => setDeleteVisible(true),
    },
  ];

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <Text style={styles.title}>Privacy & Security</Text>
          <Text style={styles.subtitle}>Control access to your account and data</Text>

          <View style={styles.infoCard}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.navy} />
            <Text style={styles.infoText}>
              Your assessment results are only visible to your assigned mentor, the
              parent/guardian on your account, and program administrators.
            </Text>
          </View>

          {loaded ? (
            <View style={styles.lockRow}>
              <View style={styles.lockIcon}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.navy} />
              </View>
              <View style={styles.lockText}>
                <Text style={styles.rowLabel}>App Lock</Text>
                <Text style={styles.rowDescription}>Require a passcode to open the app</Text>
              </View>
              <Switch
                value={appLock}
                onValueChange={toggleAppLock}
                trackColor={{ false: colors.trackFill, true: colors.navy }}
                thumbColor={colors.surface}
              />
            </View>
          ) : null}

          <SectionHeader title="Account" />
          <View style={styles.rowsWrap}>
            {accountRows.map((row, i) => (
              <Pressable
                key={row.label}
                onPress={row.onPress}
                style={[styles.row, i === accountRows.length - 1 && styles.rowLast]}
              >
                <View style={[styles.rowIcon, row.danger && styles.rowIconDanger]}>
                  <Ionicons
                    name={row.icon}
                    size={18}
                    color={row.danger ? colors.coral : colors.navy}
                  />
                </View>
                <Text style={[styles.rowLabel, row.danger && styles.rowLabelDanger]}>
                  {row.label}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>

        <AppModal
          visible={comingSoonFeature !== null}
          onClose={() => setComingSoonFeature(null)}
          icon="construct-outline"
          title={comingSoonFeature ?? ""}
          body="This section isn't part of this build yet."
          primaryLabel="Got it"
          onPrimary={() => setComingSoonFeature(null)}
          secondaryLabel="Close"
        />

        <AppModal
          visible={deleteVisible}
          onClose={() => setDeleteVisible(false)}
          icon="trash-outline"
          danger
          title="Delete My Account"
          body="This section isn't part of this build yet. Account deletion will need to go through your mentor once available."
          primaryLabel="Got it"
          onPrimary={() => setDeleteVisible(false)}
          secondaryLabel="Close"
        />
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
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  infoText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  lockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
    marginBottom: spacing.xl,
  },
  lockIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
  },
  lockText: {
    flex: 1,
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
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
  rowIconDanger: {
    backgroundColor: "rgba(226,87,76,0.12)",
  },
  rowLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  rowLabelDanger: {
    color: colors.coral,
  },
  rowDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
});
