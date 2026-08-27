import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getRegistrationExtras, saveRegistrationExtras } from "../src/api/auth";
import { resendConsentRequest } from "../src/api/users";
import { AppModal } from "../src/components/AppModal";
import { Badge } from "../src/components/Badge";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { ScreenBackground } from "../src/components/ScreenBackground";
import { TextField } from "../src/components/TextField";
import { useAuth } from "../src/hooks/useAuth";
import { colors, radii, spacing, typography } from "../src/theme/tokens";
import type { RegistrationExtras } from "../src/types/user";

/** No parent name field exists yet (see RegistrationExtras) — derive a
 * display name from the local part of their email as a stand-in, e.g.
 * "jane.doe99@x.com" -> "Jane Doe". */
function deriveNameFromEmail(email: string): string {
  const localPart = email.split("@")[0] ?? "";
  const words = localPart
    .split(/[._\-+]+/)
    .map((part) => part.replace(/\d+$/, ""))
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));

  return words.length > 0 ? words.join(" ") : email;
}

export default function LinkedGuardian() {
  const { user, token } = useAuth();

  const [extras, setExtras] = useState<RegistrationExtras | null>(null);
  const [parentEmail, setParentEmail] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendResult, setResendResult] = useState<"success" | "error" | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    getRegistrationExtras(user.id).then((data) => {
      setExtras(data);
      setParentEmail(data?.parentEmail ?? "");
      setLoaded(true);
    });
  }, [user?.id]);

  const isValid = /\S+@\S+\.\S+/.test(parentEmail.trim());
  const isDirty = parentEmail.trim() !== (extras?.parentEmail ?? "");

  const handleSave = async () => {
    if (!user?.id || !extras) return;
    setSaving(true);
    try {
      const next: RegistrationExtras = { ...extras, parentEmail: parentEmail.trim() };
      await saveRegistrationExtras(user.id, next);
      setExtras(next);
      setShowSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleResendConsent = async () => {
    if (!token || !extras?.parentEmail) return;
    setResending(true);
    try {
      await resendConsentRequest(token, extras.parentEmail);
      setResendResult("success");
    } catch {
      setResendResult("error");
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill}>
        <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.content}>
          <Text style={styles.title}>Linked Parent/Guardian</Text>
          <Text style={styles.subtitle}>Who gets updates on your progress</Text>

          {!loaded ? null : !extras ? (
            <View style={styles.emptyCard}>
              <Ionicons name="people-outline" size={28} color={colors.textMuted} />
              <Text style={styles.emptyText}>
                No parent/guardian on file. This is set during sign-up and can&apos;t be added here yet.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.parentName}>{deriveNameFromEmail(parentEmail)}</Text>
              <View style={styles.statusRow}>
                <Badge
                  label={extras.parentConsent ? "Consent given" : "Consent pending"}
                  color={extras.parentConsent ? colors.mint : colors.gold}
                />
              </View>

              <TextField
                placeholder="Parent/guardian email"
                icon="mail-outline"
                value={parentEmail}
                onChangeText={setParentEmail}
                keyboardType="email-address"
              />

              <PrimaryButton
                label="Save Changes"
                onPress={handleSave}
                loading={saving}
                disabled={!isValid || !isDirty}
                style={styles.cta}
              />

              {!extras.parentConsent ? (
                <Pressable
                  onPress={handleResendConsent}
                  disabled={resending}
                  hitSlop={8}
                  style={styles.resendRow}
                >
                  <Ionicons name="refresh-outline" size={16} color={colors.gold} />
                  <Text style={styles.resendLabel}>
                    {resending ? "Sending…" : "Resend consent request"}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>

        <AppModal
          visible={showSaved}
          onClose={() => setShowSaved(false)}
          icon="checkmark-circle-outline"
          title="Saved"
          body="We've updated your parent/guardian's email on file."
          primaryLabel="Done"
          onPrimary={() => setShowSaved(false)}
        />

        <AppModal
          visible={resendResult !== null}
          onClose={() => setResendResult(null)}
          icon={resendResult === "success" ? "checkmark-circle-outline" : "alert-circle-outline"}
          title={resendResult === "success" ? "Request sent" : "Couldn't send request"}
          body={
            resendResult === "success"
              ? "We've sent a new consent request to your parent/guardian's email."
              : "Something went wrong sending the request. Please try again."
          }
          primaryLabel="Got it"
          onPrimary={() => setResendResult(null)}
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
  parentName: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: "row",
    marginBottom: spacing.sm,
  },
  cta: {
    width: "100%",
    marginTop: spacing.lg,
  },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: spacing.lg,
  },
  resendLabel: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: "600",
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: colors.backgroundAlt,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
});
