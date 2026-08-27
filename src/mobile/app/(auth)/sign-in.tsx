import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "../../src/components/AppModal";
import { Checkbox } from "../../src/components/Checkbox";
import { Logo } from "../../src/components/Logo";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { TextField } from "../../src/components/TextField";
import { useAuth } from "../../src/hooks/useAuth";
import { ApiError } from "../../src/api/client";
import { forgotPassword } from "../../src/api/auth";
import { colors, spacing, typography } from "../../src/theme/tokens";
import { getHomeRouteForRole } from "../../src/utils/roleRouting";

export default function SignIn() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [showForgotPasswordSent, setShowForgotPasswordSent] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      router.replace(getHomeRouteForRole(loggedInUser.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email above first, then tap "Forgot your password?".');
      return;
    }
    setError(null);
    setForgotLoading(true);
    try {
      await forgotPassword(trimmedEmail);
      setShowForgotPasswordSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable
          style={styles.back}
          onPress={() => router.canGoBack() && router.back()}
          hitSlop={12}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <View style={styles.logoWrap}>
            <Logo />
          </View>

          <Text style={styles.title}>Welcome back</Text>

          <TextField
            placeholder="Email"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <TextField
            placeholder="Enter your password"
            icon="lock-closed-outline"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <View style={styles.optionsRow}>
            <Checkbox checked={rememberMe} onToggle={() => setRememberMe((v) => !v)} label="Remember me" />
            <Pressable onPress={handleForgotPassword} disabled={forgotLoading} style={styles.forgotLink}>
              <Text style={styles.link}>{forgotLoading ? "Sending…" : "Forgot your password?"}</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton
            label="Sign In"
            onPress={handleLogin}
            loading={loading}
            disabled={!email || !password}
            style={styles.cta}
          />

          <View style={styles.signupRow}>
            <Text style={styles.signupText}>Don&apos;t have an account? </Text>
            <Pressable onPress={() => router.push("/sign-up-role")} hitSlop={8}>
              <Text style={styles.link}>Sign Up</Text>
            </Pressable>
          </View>
        </View>

        <AppModal
          visible={showForgotPasswordSent}
          onClose={() => setShowForgotPasswordSent(false)}
          icon="mail-outline"
          title="Check your email"
          body={`If an account exists for ${email.trim()}, we've sent a link to reset your password.`}
          primaryLabel="Got it"
          onPrimary={() => setShowForgotPasswordSent(false)}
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
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  logoWrap: {
    alignSelf: "center",
    marginBottom: 24,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 30,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  optionsRow: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    alignItems: "center",
    rowGap: 8,
    marginTop: spacing.md,
    marginBottom: 4,
  },
  forgotLink: {
    marginLeft: "auto",
  },
  link: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "700",
    flexShrink: 1,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  cta: {
    width: "100%",
    marginTop: spacing.xl,
  },
  signupRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  signupText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
});
