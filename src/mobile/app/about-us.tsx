import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "../src/components/AppModal";
import { Logo } from "../src/components/Logo";
import { ScreenBackground } from "../src/components/ScreenBackground";
import { colors, spacing, typography } from "../src/theme/tokens";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface LinkRow {
  icon: IoniconName;
  label: string;
  onPress: () => void;
}

export default function AboutUs() {
  const [comingSoonFeature, setComingSoonFeature] = useState<string | null>(null);
  const version = Constants.expoConfig?.version ?? "1.0.0";

  // Drafts live at docs/legal/PRIVACY_POLICY.md and docs/legal/TERMS_OF_SERVICE.md. These
  // rows stay on the "coming soon" modal until those are reviewed and published as a PDF —
  // swap onPress to open that URL once it exists.
  const rows: LinkRow[] = [
    {
      icon: "document-text-outline",
      label: "Privacy Policy",
      onPress: () => setComingSoonFeature("Privacy Policy"),
    },
    {
      icon: "reader-outline",
      label: "Terms of Service",
      onPress: () => setComingSoonFeature("Terms of Service"),
    },
  ];

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <View style={styles.logoWrap}>
            <Logo size="lg" />
          </View>

          <Text style={styles.mission}>
            Identify Studio Engine helps Junior High School students discover their strengths across four
            pathways — SMET, Music & Creative Arts, Movement, and Academic Excellence — and turns
            that into a personalized program of lessons, mentor coaching, and classes.
          </Text>

          <View style={styles.attribution}>
            <Text style={styles.attributionText}>Built for Passionate Potential</Text>
          </View>

          <View style={styles.rowsWrap}>
            {rows.map((row, i) => (
              <Pressable
                key={row.label}
                onPress={row.onPress}
                style={[styles.row, i === rows.length - 1 && styles.rowLast]}
              >
                <View style={styles.rowIcon}>
                  <Ionicons name={row.icon} size={18} color={colors.navy} />
                </View>
                <Text style={styles.rowLabel}>{row.label}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>

          <Text style={styles.version}>Version {version}</Text>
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
    paddingTop: spacing.xl,
  },
  logoWrap: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  mission: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  attribution: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  attributionText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
  rowLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  version: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    marginTop: spacing.xl,
  },
});
