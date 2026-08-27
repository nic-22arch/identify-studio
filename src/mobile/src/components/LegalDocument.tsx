import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { FlatList, ListRenderItem, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, spacing, typography } from "../theme/tokens";
import { Logo } from "./Logo";
import { ScreenBackground } from "./ScreenBackground";

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalDocumentProps {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: LegalSection[];
}

const renderSection: ListRenderItem<LegalSection> = ({ item }) => (
  <View style={styles.section}>
    <Text style={styles.heading}>{item.heading}</Text>
    <Text style={styles.body}>{item.body}</Text>
  </View>
);

/** Shared chrome for the Privacy Policy / Terms of Service screens — one
 * source of layout so the two documents stay visually consistent. */
export function LegalDocument({ title, lastUpdated, intro, sections }: LegalDocumentProps) {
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

        <FlatList
          data={sections}
          keyExtractor={(section) => section.heading}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              <View style={styles.logoWrap}>
                <Logo />
              </View>

              <Text style={styles.title}>{title}</Text>
              <Text style={styles.lastUpdated}>Last updated {lastUpdated}</Text>

              <View style={styles.draftNotice}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={colors.textSecondary}
                />
                <Text style={styles.draftNoticeText}>
                  This is a draft. It describes our current data practices and app rules, but
                  Passionate Potential hasn’t given it final sign-off yet.
                </Text>
              </View>

              <Text style={styles.intro}>{intro}</Text>
            </>
          }
          renderItem={renderSection}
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
    paddingHorizontal: 24,
    paddingTop: spacing.md,
    paddingBottom: 48,
  },
  logoWrap: {
    alignSelf: "center",
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 24,
    textAlign: "center",
  },
  lastUpdated: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
    marginBottom: spacing.md,
  },
  draftNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  draftNoticeText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  intro: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  heading: {
    ...typography.h2,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
});
