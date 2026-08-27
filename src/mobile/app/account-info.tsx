import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getRegistrationExtras, saveRegistrationExtras } from "../src/api/auth";
import { AppModal } from "../src/components/AppModal";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { ScreenBackground } from "../src/components/ScreenBackground";
import { TextField } from "../src/components/TextField";
import { useAuth } from "../src/hooks/useAuth";
import { colors, spacing, typography } from "../src/theme/tokens";

export default function AccountInfo() {
  const { user, updateUser } = useAuth();

  const [{ firstName, lastName }, setNameFields] = useState({ firstName: "", lastName: "" });
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [proceedingToShs, setProceedingToShs] = useState(false);

  useEffect(() => {
    const [first, ...rest] = (user?.full_name ?? "").trim().split(" ");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing async-loaded user into locally editable form state
    setNameFields({ firstName: first ?? "", lastName: rest.join(" ") });
    setProceedingToShs(Boolean(user?.proceeding_to_shs));

    if (user?.id) {
      getRegistrationExtras(user.id).then((extras) => setPhone(extras?.phone ?? ""));
    }
  }, [user?.id, user?.full_name, user?.proceeding_to_shs]);

  const isValid = firstName.trim().length > 0 && lastName.trim().length > 0;

  const toggleProceedingToShs = (value: boolean) => {
    setProceedingToShs(value);
    updateUser({ proceeding_to_shs: value }).catch(() => undefined);
  };

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      await updateUser({ full_name: `${firstName.trim()} ${lastName.trim()}`.trim() });

      const existingExtras = await getRegistrationExtras(user.id);
      if (existingExtras) {
        await saveRegistrationExtras(user.id, { ...existingExtras, phone: phone.trim() || undefined });
      }

      setShowSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <Text style={styles.title}>Account Info</Text>
          <Text style={styles.subtitle}>Keep your details up to date</Text>

          <View style={styles.row}>
            <TextField
              placeholder="First name"
              icon="person-outline"
              value={firstName}
              onChangeText={(text) => setNameFields((f) => ({ ...f, firstName: text }))}
              autoCapitalize="words"
              style={styles.half}
            />
            <TextField
              placeholder="Last name"
              icon="person-outline"
              value={lastName}
              onChangeText={(text) => setNameFields((f) => ({ ...f, lastName: text }))}
              autoCapitalize="words"
              style={styles.half}
            />
          </View>

          <View style={styles.emailRow}>
            <Ionicons name="mail-outline" size={19} color={colors.textMuted} />
            <Text style={styles.emailText}>{user?.email ?? ""}</Text>
          </View>
          <Text style={styles.emailNote}>Email can&apos;t be changed here.</Text>

          <TextField
            placeholder="Phone number (optional)"
            icon="call-outline"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <View style={styles.shsRow}>
            <View style={styles.shsIcon}>
              <Ionicons name="school-outline" size={18} color={colors.navy} />
            </View>
            <View style={styles.shsText}>
              <Text style={styles.rowLabel}>Proceeding to SHS?</Text>
              <Text style={styles.rowDescription}>
                Shows the SHS Course Pathway assessment on your home screen
              </Text>
            </View>
            <Switch
              value={proceedingToShs}
              onValueChange={toggleProceedingToShs}
              trackColor={{ false: colors.trackFill, true: colors.navy }}
              thumbColor={colors.surface}
            />
          </View>

          <PrimaryButton
            label="Save Changes"
            onPress={handleSave}
            loading={saving}
            disabled={!isValid}
            style={styles.cta}
          />
        </View>

        <AppModal
          visible={showSaved}
          onClose={() => setShowSaved(false)}
          icon="checkmark-circle-outline"
          title="Saved"
          body="Your account info has been updated."
          primaryLabel="Done"
          onPrimary={() => setShowSaved(false)}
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
  row: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
  },
  emailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 8,
  },
  emailText: {
    flex: 1,
    fontSize: 15,
    color: colors.textSecondary,
  },
  emailNote: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 4,
  },
  shsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: spacing.md,
  },
  shsIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.navySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  shsText: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  rowDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cta: {
    width: "100%",
    marginTop: spacing.lg,
  },
});
