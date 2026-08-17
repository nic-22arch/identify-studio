import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../hooks/useAuth";
import { colors, spacing } from "../theme/tokens";
import { AppModal } from "./AppModal";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { SectionHeader } from "./SectionHeader";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface MenuRow {
  icon: IoniconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}

/** Shared profile screen for the non-student role groups — account/settings rows
 * are identical across roles, only the role badge differs. */
export function RoleProfileMenu({ roleLabel }: { roleLabel: string }) {
  const { user, logout } = useAuth();
  const [signOutVisible, setSignOutVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const name = user?.full_name ?? roleLabel;
  const initial = name.trim().charAt(0).toUpperCase() || roleLabel.charAt(0);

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
    { icon: "person-circle-outline", label: "Account Info", onPress: () => router.push("/account-info") },
    { icon: "notifications-outline", label: "Notifications", onPress: () => router.push("/notification-settings") },
    { icon: "shield-checkmark-outline", label: "Privacy & Security", onPress: () => router.push("/privacy-security") },
    { icon: "help-circle-outline", label: "Help & Support", onPress: () => router.push("/help-support") },
    { icon: "information-circle-outline", label: "About Us", onPress: () => router.push("/about-us") },
    { icon: "log-out-outline", label: "Sign Out", danger: true, onPress: () => setSignOutVisible(true) },
  ];

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.titleWrap}>
          <SectionHeader title="Profile" />
        </View>

        <View style={styles.header}>
          <Avatar initial={initial} size={84} uri={user?.avatar_url} />
          <Text style={styles.name}>{name}</Text>
          <Badge label={roleLabel} />
        </View>

        <View style={styles.rowsWrap}>
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              onPress={row.onPress}
              style={[styles.row, i === rows.length - 1 && styles.rowLast]}
            >
              <View style={[styles.rowIcon, row.danger && styles.rowIconDanger]}>
                <Ionicons name={row.icon} size={18} color={row.danger ? colors.coral : colors.navy} />
              </View>
              <Text style={[styles.rowLabel, row.danger && styles.rowLabelDanger]}>{row.label}</Text>
              {!row.danger ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
            </Pressable>
          ))}
        </View>
      </ScrollView>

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
  titleWrap: {
    marginBottom: spacing.lg,
  },
  header: {
    alignItems: "center",
    marginBottom: spacing.xl,
    gap: 12,
  },
  name: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: "700",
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
