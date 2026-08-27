import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "../src/components/AppModal";
import { ScreenBackground } from "../src/components/ScreenBackground";
import { SectionHeader } from "../src/components/SectionHeader";
import { colors, radii, spacing, typography } from "../src/theme/tokens";

// TODO: swap for the team's real support inbox/number once confirmed.
const SUPPORT_EMAIL = "support@identifyhub.app";
const SUPPORT_WHATSAPP_NUMBER = "233000000000";

interface Faq {
  question: string;
  answer: string;
}

const FAQS: Faq[] = [
  {
    question: "How is my pathway determined?",
    answer:
      "Your mentor records your answers during the IDENTIFY Assessment. The system scores you across all four pathways — SMET, Music & Creative Arts, Movement, and Academic Excellence — and your strongest score becomes your primary pathway.",
  },
  {
    question: "Can I retake the assessment?",
    answer:
      "Retakes are scheduled by your mentor, not from the app. Ask your mentor at your next session if you think a retake is needed.",
  },
  {
    question: "Who can see my results?",
    answer:
      "Only your assigned mentor, the parent/guardian linked to your account, and program administrators can see your diagnostic results and reports.",
  },
  {
    question: "What happens after I get my results?",
    answer:
      "You'll get a personalized program built around your pathway — a mix of digital lessons, live mentor coaching, and physical classes shown on your Home and Lessons tabs.",
  },
];

export default function HelpSupport() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const openEmailSupport = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => setLinkError("Couldn't open Email Support"));
  };

  const openWhatsAppSupport = () => {
    Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP_NUMBER}`).catch(() =>
      setLinkError("Couldn't open WhatsApp Support"),
    );
  };

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <Text style={styles.title}>Help & Support</Text>
          <Text style={styles.subtitle}>Answers to common questions, and how to reach us</Text>

          <SectionHeader title="FAQ" />
          <View style={styles.faqWrap}>
            {FAQS.map((faq, i) => {
              const open = openIndex === i;
              return (
                <View key={faq.question} style={[styles.faqItem, i === FAQS.length - 1 && styles.faqItemLast]}>
                  <Pressable
                    style={styles.faqQuestionRow}
                    onPress={() => setOpenIndex(open ? null : i)}
                  >
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                    <Ionicons
                      name={open ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={colors.textMuted}
                    />
                  </Pressable>
                  {open ? <Text style={styles.faqAnswer}>{faq.answer}</Text> : null}
                </View>
              );
            })}
          </View>

          <SectionHeader title="Contact Us" />
          <View style={styles.rowsWrap}>
            <Pressable style={styles.row} onPress={openEmailSupport}>
              <View style={styles.rowIcon}>
                <Ionicons name="mail-outline" size={18} color={colors.navy} />
              </View>
              <Text style={styles.rowLabel}>Email Support</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
            <Pressable style={[styles.row, styles.rowLast]} onPress={openWhatsAppSupport}>
              <View style={styles.rowIcon}>
                <Ionicons name="logo-whatsapp" size={18} color={colors.navy} />
              </View>
              <Text style={styles.rowLabel}>WhatsApp Support</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        <AppModal
          visible={linkError !== null}
          onClose={() => setLinkError(null)}
          icon="alert-circle-outline"
          title={linkError ?? ""}
          body="Couldn't open that on this device. Please try again later."
          primaryLabel="Got it"
          onPrimary={() => setLinkError(null)}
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
  faqWrap: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  faqItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  faqItemLast: {
    borderBottomWidth: 0,
  },
  faqQuestionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  faqQuestion: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  faqAnswer: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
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
  rowLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
});
