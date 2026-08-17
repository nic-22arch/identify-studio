import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../src/api/client";
import { resetPassword } from "../../src/api/auth";
import { AppModal } from "../../src/components/AppModal";
import { EmptyState } from "../../src/components/EmptyState";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { TextField } from "../../src/components/TextField";
import { colors, spacing, typography } from "../../src/theme/tokens";

interface RecoveryTokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Supabase's recovery link redirects with access_token/refresh_token/type in
 * the URL *fragment* (identifyhub://reset-password#access_token=...&type=recovery),
 * not the query string, so expo-router's useLocalSearchParams can't see them —
 * parse the raw URL instead.
 */
function parseRecoveryTokens(url: string): RecoveryTokens | null {
  const fragment = url.split("#")[1] ?? url.split("?")[1];
  if (!fragment) return null;

  const params = new URLSearchParams(fragment);
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  const type = params.get("type");

  if (type !== "recovery" || !accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
}

export default function ResetPassword() {
  const [tokens, setTokens] = useState<RecoveryTokens | null | undefined>(undefined);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const applyUrl = (url: string | null) => {
      if (url) setTokens(parseRecoveryTokens(url));
    };

    Linking.getInitialURL().then(applyUrl);
    const subscription = Linking.addEventListener("url", ({ url }) => applyUrl(url));
    return () => subscription.remove();
  }, []);

  const isFormValid = newPassword.length >= 8 && newPassword === confirmPassword;

  const handleSubmit = async () => {
    if (!tokens) return;
    setError(null);
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        newPassword,
      });
      setShowSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        {tokens === undefined ? null : tokens === null ? (
          <View style={styles.content}>
            <EmptyState
              illustration={<Ionicons name="alert-circle-outline" size={64} color={colors.textMuted} />}
              title="Link invalid or expired"
              body="This password reset link no longer works. Request a new one from the sign-in screen."
              ctaLabel="Back to sign in"
              onPressCta={() => router.replace("/sign-in")}
            />
          </View>
        ) : (
          <View style={styles.content}>
            <Text style={styles.title}>Set a new password</Text>
            <Text style={styles.subtitle}>Choose a new password for your account.</Text>

            <TextField
              placeholder="New password (min. 8 characters)"
              icon="lock-closed-outline"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
            <TextField
              placeholder="Confirm new password"
              icon="lock-closed-outline"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <PrimaryButton
              label="Reset Password"
              onPress={handleSubmit}
              loading={loading}
              disabled={!isFormValid}
              style={styles.cta}
            />

            <Pressable onPress={() => router.replace("/sign-in")} hitSlop={8} style={styles.backRow}>
              <Text style={styles.link}>Back to sign in</Text>
            </Pressable>
          </View>
        )}

        <AppModal
          visible={showSuccess}
          onClose={() => router.replace("/sign-in")}
          icon="checkmark-circle-outline"
          title="Password reset"
          body="Your password has been changed. Sign in with your new password."
          primaryLabel="Go to sign in"
          onPrimary={() => router.replace("/sign-in")}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 30,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  cta: {
    width: "100%",
    marginTop: spacing.lg,
  },
  backRow: {
    alignSelf: "center",
    marginTop: spacing.lg,
  },
  link: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "700",
  },
});
