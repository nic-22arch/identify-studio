import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "../../src/api/client";
import { saveRegistrationExtras } from "../../src/api/auth";
import { Checkbox } from "../../src/components/Checkbox";
import { Logo } from "../../src/components/Logo";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { TextField } from "../../src/components/TextField";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, radii, spacing, typography } from "../../src/theme/tokens";

const MIN_AGE = 12;
const MAX_AGE = 18;

function calculateAge(dob: Date): number {
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function SignUp() {
  const { register } = useAuth();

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
    const age = calculateAge(dob);
    if (age < MIN_AGE || age > MAX_AGE) {
      setError(`Identify Studio Engine is built for students aged ${MIN_AGE} to ${MAX_AGE}.`);
      return;
    }
    if (!parentConsent) {
      setError("A parent/guardian must consent before you can sign up.");
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        email: email.trim(),
        password,
        fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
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

      router.replace("/assessment");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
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

        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.logoWrap}>
              <Logo />
            </View>

            <Text style={styles.title}>Create an account</Text>

            <View style={styles.row}>
              <TextField
                placeholder="First name"
                icon="person-outline"
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
                style={styles.half}
              />
              <TextField
                placeholder="Last name"
                icon="person-outline"
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
                style={styles.half}
              />
            </View>

            <TextField
              placeholder="Email"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
            />
            <TextField
              placeholder="Password (min. 8 characters)"
              icon="lock-closed-outline"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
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
              placeholder="Phone number (optional)"
              icon="call-outline"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />

            <Text style={styles.sectionLabel}>Parent / Guardian</Text>
            <TextField
              placeholder="Parent/guardian email"
              icon="mail-outline"
              value={parentEmail}
              onChangeText={setParentEmail}
              keyboardType="email-address"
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
        </KeyboardAvoidingView>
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
    paddingBottom: 40,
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
