import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Logo } from "../../src/components/Logo";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { colors, radii, shadows, spacing, typography } from "../../src/theme/tokens";

interface RoleOption {
  key: "student" | "parent";
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  route: "/sign-up" | "/sign-up-parent";
}

const OPTIONS: RoleOption[] = [
  {
    key: "student",
    icon: "school-outline",
    title: "I'm a Student",
    description: "Take the IDENTIFY Assessment and get your personalized program.",
    route: "/sign-up",
  },
  {
    key: "parent",
    icon: "people-outline",
    title: "I'm a Parent",
    description: "Follow your child's assessment results, sessions, and progress.",
    route: "/sign-up-parent",
  },
];

export default function SignUpRole() {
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

          <Text style={styles.title}>Create an account</Text>
          <Text style={styles.subtitle}>Tell us who you are so we can set things up right.</Text>

          <View style={styles.options}>
            {OPTIONS.map((option) => (
              <Pressable
                key={option.key}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                onPress={() => router.push(option.route)}
              >
                <View style={styles.iconCircle}>
                  <Ionicons name={option.icon} size={26} color={colors.navy} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{option.title}</Text>
                  <Text style={styles.cardDescription}>{option.description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>

          <Text style={styles.footnote}>
            Mentor and admin accounts are created by an administrator — sign in instead if you
            already have one.
          </Text>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <Pressable onPress={() => router.push("/sign-in")} hitSlop={8}>
              <Text style={styles.link}>Sign In</Text>
            </Pressable>
          </View>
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
    fontSize: 26,
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    marginBottom: spacing.xl,
  },
  options: {
    gap: spacing.md,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  cardPressed: {
    opacity: 0.85,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.navySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  cardDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  footnote: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    marginTop: spacing.xl,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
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
