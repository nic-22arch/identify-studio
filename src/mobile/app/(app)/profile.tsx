import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppModal } from "../../src/components/AppModal";
import { Avatar } from "../../src/components/Avatar";
import { Badge } from "../../src/components/Badge";
import { SectionHeader } from "../../src/components/SectionHeader";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface MenuRow {
  icon: IoniconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}

export default function Profile() {
  const { user, logout, uploadAvatar } = useAuth();
  const [signOutVisible, setSignOutVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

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

  const handleEditPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setAvatarError(true);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploadingAvatar(true);
    try {
      await uploadAvatar(result.assets[0].uri);
    } catch {
      setAvatarError(true);
    } finally {
      setUploadingAvatar(false);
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
      icon: "school-outline",
      label: "My Grades",
      onPress: () => router.push("/grades"),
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
        <View style={styles.titleWrap}>
          <SectionHeader title="Profile" />
        </View>

        <View style={styles.header}>
          <Pressable onPress={handleEditPhoto} disabled={uploadingAvatar} style={styles.avatarWrap}>
            <Avatar initial={initial} size={84} uri={user?.avatar_url} />
            {uploadingAvatar ? (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color={colors.textInverse} />
              </View>
            ) : (
              <View style={styles.editBadge}>
                <Ionicons name="pencil" size={12} color={colors.textInverse} />
              </View>
            )}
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
        visible={avatarError}
        onClose={() => setAvatarError(false)}
        icon="alert-circle-outline"
        title="Couldn't update photo"
        body="We couldn't update your profile photo. Please check permissions and try again."
        primaryLabel="Got it"
        onPrimary={() => setAvatarError(false)}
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
  titleWrap: {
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
  avatarOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 42,
    backgroundColor: "rgba(7,13,56,0.55)",
    alignItems: "center",
    justifyContent: "center",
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
