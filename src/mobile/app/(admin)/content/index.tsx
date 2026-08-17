import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Card } from "../../../src/components/Card";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { colors, spacing } from "../../../src/theme/tokens";

type IoniconName = keyof typeof Ionicons.glyphMap;

const SECTIONS: { icon: IoniconName; label: string; description: string; href: string }[] = [
  {
    icon: "layers-outline",
    label: "Program Modules",
    description: "Modules and their lessons",
    href: "/(admin)/content/modules",
  },
  {
    icon: "help-circle-outline",
    label: "Assessment Questions",
    description: "Placement assessment questions",
    href: "/(admin)/content/questions",
  },
  {
    icon: "ribbon-outline",
    label: "Skills",
    description: "Core and pathway skills",
    href: "/(admin)/content/skills",
  },
  {
    icon: "document-text-outline",
    label: "Quizzes",
    description: "Lesson quizzes and grading rules",
    href: "/(admin)/content/quizzes",
  },
];

export default function AdminContentHub() {
  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Content" />
        <Card style={styles.listCard}>
          {SECTIONS.map((section, i) => (
            <Pressable
              key={section.href}
              onPress={() => router.push(section.href as never)}
              style={[styles.row, i === SECTIONS.length - 1 && styles.rowLast]}
            >
              <View style={styles.rowIcon}>
                <Ionicons name={section.icon} size={20} color={colors.navy} />
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle}>{section.label}</Text>
                <Text style={styles.rowMeta}>{section.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  listCard: {
    padding: 0,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
  },
  rowInfo: {
    flex: 1,
  },
  rowTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
});
