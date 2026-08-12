import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../src/api/client";
import { getProfile } from "../src/api/users";
import { AppModal } from "../src/components/AppModal";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { ScreenBackground } from "../src/components/ScreenBackground";
import { SectionHeader } from "../src/components/SectionHeader";
import { TextField } from "../src/components/TextField";
import { useAuth } from "../src/hooks/useAuth";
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
  const { user, token, updateUser, changePassword, deleteAccount } = useAuth();

  const [appLock, setAppLock] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [lockUnsupported, setLockUnsupported] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  useEffect(() => {
    if (user) {
      setAppLock(Boolean(user.app_lock_enabled));
      setLoaded(true);
      return;
    }
    AsyncStorage.getItem(APP_LOCK_KEY).then((raw) => {
      setAppLock(raw === "true");
      setLoaded(true);
    });
  }, [user]);

  const toggleAppLock = async (value: boolean) => {
    if (value) {
      const [hasHardware, isEnrolled] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
      ]);
      if (!hasHardware || !isEnrolled) {
        setLockUnsupported(true);
        return;
      }
    }
    setAppLock(value);
    AsyncStorage.setItem(APP_LOCK_KEY, String(value)).catch(() => undefined);
    updateUser({ app_lock_enabled: value }).catch(() => undefined);
  };

  const isPasswordFormValid =
    currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  const handleChangePassword = async () => {
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords don't match.");
      return;
    }
    setChangingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
      setPasswordSaved(true);
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDownloadData = async () => {
    if (!token || downloading) return;
    setDownloading(true);
    try {
      const profile = await getProfile(token);
      const file = new File(Paths.cache, `identifyhub-my-data-${Date.now()}.json`);
      file.write(JSON.stringify(profile, null, 2));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "application/json",
          dialogTitle: "Your IDENTIFYHub data",
        });
      } else {
        setDownloadError(true);
      }
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      router.replace("/sign-in");
    } catch {
      setDeleting(false);
      setDeleteVisible(false);
      setDeleteError(true);
    }
  };

  const accountRows: ActionRow[] = [
    {
      icon: "key-outline",
      label: "Change Password",
      onPress: () => setShowPasswordForm((v) => !v),
    },
    {
      icon: "download-outline",
      label: downloading ? "Preparing…" : "Download My Data",
      onPress: handleDownloadData,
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

          {showPasswordForm ? (
            <View style={styles.passwordCard}>
              <TextField
                placeholder="Current password"
                icon="lock-closed-outline"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry
              />
              <TextField
                placeholder="New password (min. 8 characters)"
                icon="key-outline"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />
              <TextField
                placeholder="Confirm new password"
                icon="key-outline"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />
              {passwordError ? <Text style={styles.error}>{passwordError}</Text> : null}
              <PrimaryButton
                label="Update Password"
                onPress={handleChangePassword}
                loading={changingPassword}
                disabled={!isPasswordFormValid}
                style={styles.cta}
              />
            </View>
          ) : null}
        </View>

        <AppModal
          visible={lockUnsupported}
          onClose={() => setLockUnsupported(false)}
          icon="alert-circle-outline"
          title="App Lock unavailable"
          body="This device doesn't have a passcode/biometric method set up, so App Lock can't be enabled."
          primaryLabel="Got it"
          onPrimary={() => setLockUnsupported(false)}
        />

        <AppModal
          visible={passwordSaved}
          onClose={() => setPasswordSaved(false)}
          icon="checkmark-circle-outline"
          title="Password updated"
          body="Your password has been changed."
          primaryLabel="Done"
          onPrimary={() => setPasswordSaved(false)}
        />

        <AppModal
          visible={downloadError}
          onClose={() => setDownloadError(false)}
          icon="alert-circle-outline"
          title="Download failed"
          body="We couldn't prepare your data for download. Please try again."
          primaryLabel="Got it"
          onPrimary={() => setDownloadError(false)}
        />

        <AppModal
          visible={deleteVisible}
          onClose={() => setDeleteVisible(false)}
          icon="trash-outline"
          danger
          title="Delete My Account"
          body="This permanently deletes your account and all of your data. This can't be undone."
          primaryLabel="Delete"
          onPrimary={handleDeleteAccount}
          primaryLoading={deleting}
        />

        <AppModal
          visible={deleteError}
          onClose={() => setDeleteError(false)}
          icon="alert-circle-outline"
          title="Couldn't delete account"
          body="Something went wrong. Please try again."
          primaryLabel="Got it"
          onPrimary={() => setDeleteError(false)}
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
  passwordCard: {
    marginTop: spacing.lg,
  },
  cta: {
    width: "100%",
    marginTop: spacing.sm,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
  },
});
