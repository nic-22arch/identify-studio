import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "../../src/components/AppModal";
import { Avatar } from "../../src/components/Avatar";
import { Badge } from "../../src/components/Badge";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing, typography } from "../../src/theme/tokens";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface MenuRow {
  icon: IoniconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}

export default function Profile() {
  const { user, logout } = useAuth();
  const [comingSoonFeature, setComingSoonFeature] = useState<string | null>(null);
  const [signOutVisible, setSignOutVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const firstName = (user?.full_name ?? "").trim().split(" ")[0] || "Student";
  const initial = firstName.charAt(0).toUpperCase() || "S";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      router.replace("/sign-in");
    } finally {
      setSigningOut(false);
      setSignOutVisible(false);
    }
  };

  const rows: MenuRow[] = [
    {
      icon: "person-circle-outline",
      label: "Account Info",
      onPress: () => router.push("/account-info"),
    },
    {
      icon: "people-outline",
      label: "Linked Parent/Guardian",
      onPress: () => router.push("/linked-guardian"),
    },
    {
      icon: "notifications-outline",
      label: "Notifications",
      onPress: () => router.push("/notification-settings"),
    },
    {
      icon: "shield-checkmark-outline",
      label: "Privacy & Security",
      onPress: () => router.push("/privacy-security"),
    },
    {
      icon: "help-circle-outline",
      label: "Help & Support",
      onPress: () => router.push("/help-support"),
    },
    {
      icon: "information-circle-outline",
      label: "About Us",
      onPress: () => router.push("/about-us"),
    },
    {
      icon: "log-out-outline",
      label: "Sign Out",
      danger: true,
      onPress: () => setSignOutVisible(true),
    },
  ];

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Profile</Text>

        <View style={styles.header}>
          <Pressable onPress={() => setComingSoonFeature("Edit photo")} style={styles.avatarWrap}>
            <Avatar initial={initial} size={84} />
            <View style={styles.editBadge}>
              <Ionicons name="pencil" size={12} color={colors.textInverse} />
            </View>
          </Pressable>
          <Text style={styles.name}>{user?.full_name ?? "Student"}</Text>
          <Badge label="Student" />
        </View>

        <View style={styles.rowsWrap}>
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              onPress={row.onPress}
              style={[styles.row, i === rows.length - 1 && styles.rowLast]}
            >
              <View style={[styles.rowIcon, row.danger && styles.rowIconDanger]}>
                <Ionicons
                  name={row.icon}
                  size={18}
                  color={row.danger ? colors.coral : colors.navy}
                />
              </View>
              <Text style={[styles.rowLabel, row.danger && styles.rowLabelDanger]}>
                {row.label}
              </Text>
              {!row.danger ? (
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              ) : null}
            </Pressable>
          ))}
        </View>
      </ScrollView>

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

      <AppModal
        visible={signOutVisible}
        onClose={() => setSignOutVisible(false)}
        icon="log-out-outline"
        danger
        title="Sign out"
        body="Are you sure you want to sign out?"
        primaryLabel="Sign Out"
        onPrimary={handleSignOut}
        primaryLoading={signingOut}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: 140,
  },
  pageTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  header: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  avatarWrap: {
    marginBottom: 12,
  },
  editBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  name: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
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
  rowIconDanger: {
    backgroundColor: "rgba(226,87,76,0.12)",
  },
  rowLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "500",
  },
  rowLabelDanger: {
    color: colors.coral,
  },
});
