import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../src/api/client";
import { saveRegistrationExtras } from "../../src/api/auth";
import { Checkbox } from "../../src/components/Checkbox";
import { Logo } from "../../src/components/Logo";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { TextField } from "../../src/components/TextField";
import { useAuth } from "../../src/hooks/useAuth";
import { useKeyboardAwareScroll } from "../../src/hooks/useKeyboardAwareScroll";
import { colors, radii, spacing, typography } from "../../src/theme/tokens";

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function SignUp() {
  const { register } = useAuth();
  const { scrollViewRef, scrollToField } = useKeyboardAwareScroll();

  const firstNameRef = useRef<TextInput>(null);
  const lastNameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const parentEmailRef = useRef<TextInput>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [parentEmail, setParentEmail] = useState("");
  const [parentConsent, setParentConsent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) setDob(selectedDate);
  };

  const isFormValid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 8 &&
    dob !== null &&
    parentEmail.trim().length > 0 &&
    parentConsent;

  const handleSubmit = async () => {
    setError(null);

    if (!dob) {
      setError("Please select your date of birth.");
      return;
    }
    if (!parentConsent) {
      setError("A parent/guardian must consent before you can sign up.");
      return;
    }

    setLoading(true);
    try {
      const trimmedEmail = email.trim();
      const { user, emailConfirmationRequired } = await register({
        email: trimmedEmail,
        password,
        fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        role: "student",
        parentEmail: parentEmail.trim(),
        parentalConsent: parentConsent,
      });

      // TODO: backend doesn't persist DOB/phone yet. Swap to RegisterRequest
      // fields (src/backend/app/models/auth.py) once the model supports them.
      await saveRegistrationExtras(user.id, {
        dateOfBirth: dob.toISOString().slice(0, 10),
        phone: phone.trim() || undefined,
        parentEmail: parentEmail.trim(),
        parentConsent,
      });

      if (emailConfirmationRequired) {
        setSubmittedEmail(trimmedEmail);
      } else {
        router.replace("/assessment");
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

            <Text style={styles.title}>Create a student account</Text>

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

            <Pressable style={styles.dateField} onPress={() => setShowDatePicker(true)}>
              <View style={styles.dateFieldLeft}>
                <Ionicons name="calendar-outline" size={19} color={colors.textMuted} />
                <Text style={dob ? styles.dateValue : styles.datePlaceholder}>
                  {dob ? formatDate(dob) : "Date of birth"}
                </Text>
              </View>
            </Pressable>
            {showDatePicker ? (
              <DateTimePicker
                value={dob ?? new Date(2012, 0, 1)}
                mode="date"
                display="default"
                maximumDate={new Date()}
                onChange={handleDateChange}
              />
            ) : null}

            <TextField
              ref={phoneRef}
              placeholder="Phone number (optional)"
              icon="call-outline"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              onFocus={() => scrollToField(phoneRef)}
            />

            <Text style={styles.sectionLabel}>Parent / Guardian</Text>
            <TextField
              ref={parentEmailRef}
              placeholder="Parent/guardian email"
              icon="mail-outline"
              value={parentEmail}
              onChangeText={setParentEmail}
              keyboardType="email-address"
              onFocus={() => scrollToField(parentEmailRef)}
            />

            <View style={styles.consentRow}>
              <Checkbox
                checked={parentConsent}
                onToggle={() => setParentConsent((v) => !v)}
                label="I confirm a parent/guardian has agreed to my use of Identify Studio Engine"
              />
            </View>

            <Text style={styles.legalText}>
              By signing up, you agree to our{" "}
              <Text style={styles.link} onPress={() => router.push("/privacy-policy")}>
                Privacy Policy
              </Text>{" "}
              and{" "}
              <Text style={styles.link} onPress={() => router.push("/terms-of-service")}>
                Terms of Service
              </Text>
              .
            </Text>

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
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 24,
    marginBottom: spacing.md,
    textAlign: "center",
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: spacing.lg,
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
  row: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
  },
  dateField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginVertical: 8,
  },
  dateFieldLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dateValue: {
    color: colors.textPrimary,
    fontSize: 15,
  },
  datePlaceholder: {
    color: colors.textMuted,
    fontSize: 15,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 2,
  },
  consentRow: {
    marginTop: 10,
  },
  legalText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    textAlign: "center",
  },
  link: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "700",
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
});
