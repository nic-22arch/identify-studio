import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../src/api/client";
import { Logo } from "../../src/components/Logo";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { TextField } from "../../src/components/TextField";
import { useAuth } from "../../src/hooks/useAuth";
import { useKeyboardAwareScroll } from "../../src/hooks/useKeyboardAwareScroll";
import { colors, spacing, typography } from "../../src/theme/tokens";
import { getHomeRouteForRole } from "../../src/utils/roleRouting";

export default function SignUpParent() {
  const { register } = useAuth();
  const { scrollViewRef, scrollToField } = useKeyboardAwareScroll();

  const firstNameRef = useRef<TextInput>(null);
  const lastNameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const isFormValid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 8;

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      const trimmedEmail = email.trim();
      const { user, emailConfirmationRequired } = await register({
        email: trimmedEmail,
        password,
        fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        role: "parent",
      });
      if (emailConfirmationRequired) {
        setSubmittedEmail(trimmedEmail);
      } else {
        router.replace(getHomeRouteForRole(user.role));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (submittedEmail) {
    return (
      <ScreenBackground>
        <SafeAreaView style={styles.fill}>
          <View style={styles.confirmWrap}>
            <View style={styles.logoWrap}>
              <Logo />
            </View>
            <Ionicons name="mail-outline" size={48} color={colors.gold} style={styles.confirmIcon} />
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.subtitle}>
              We sent a confirmation link to {submittedEmail}. Open it to verify your account,
              then sign in.
            </Text>
            <PrimaryButton
              label="Go to Sign In"
              onPress={() => router.replace("/sign-in")}
              style={styles.cta}
            />
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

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

        <ScrollView
          ref={scrollViewRef}
          style={styles.fill}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets
          contentInsetAdjustmentBehavior="automatic"
        >
          <View style={styles.logoWrap}>
            <Logo />
          </View>

          <Text style={styles.title}>Create a parent account</Text>
          <Text style={styles.subtitle}>
            Once you&apos;re signed in, an administrator will link your account to your
            child&apos;s so you can follow their progress.
          </Text>

          <View style={styles.row}>
            <TextField
              ref={firstNameRef}
              placeholder="First name"
              icon="person-outline"
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              style={styles.half}
              onFocus={() => scrollToField(firstNameRef)}
            />
            <TextField
              ref={lastNameRef}
              placeholder="Last name"
              icon="person-outline"
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
              style={styles.half}
              onFocus={() => scrollToField(lastNameRef)}
            />
          </View>

          <TextField
            ref={emailRef}
            placeholder="Email"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            onFocus={() => scrollToField(emailRef)}
          />
          <TextField
            ref={passwordRef}
            placeholder="Password (min. 8 characters)"
            icon="lock-closed-outline"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            onFocus={() => scrollToField(passwordRef)}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton
            label="Sign Up"
            onPress={handleSubmit}
            loading={loading}
            disabled={!isFormValid}
            style={styles.cta}
          />

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <Pressable onPress={() => router.push("/sign-in")} hitSlop={8}>
              <Text style={styles.link}>Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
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
  scroll: {
    paddingHorizontal: 24,
    paddingTop: spacing.md,
    paddingBottom: 120,
  },
  logoWrap: {
    alignSelf: "center",
    marginBottom: 16,
  },
  confirmWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  confirmIcon: {
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 24,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    marginTop: 10,
    textAlign: "center",
  },
  cta: {
    width: "100%",
    marginTop: spacing.xl,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 18,
  },
  loginText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  link: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "700",
  },
});
