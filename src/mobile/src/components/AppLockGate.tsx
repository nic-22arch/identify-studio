import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { useEffect, useState, type PropsWithChildren } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";

import { useAuth } from "../hooks/useAuth";
import { colors, spacing, typography } from "../theme/tokens";
import { PrimaryButton } from "./PrimaryButton";

/** Gates its children behind a biometric/passcode challenge whenever the
 * signed-in user has App Lock enabled (see app/privacy-security.tsx). Locks
 * on first mount and every time the app returns to the foreground. */
export function AppLockGate({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const appLockEnabled = Boolean(user?.app_lock_enabled);

  const [locked, setLocked] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);

  // Adjust state during render rather than in an effect (React's recommended
  // pattern for "initialize once a prop first becomes available") — this
  // still only fires once, but doesn't cause the extra unlocked frame an
  // effect-based version would render before the effect runs.
  if (user && !initialized) {
    setInitialized(true);
    setLocked(appLockEnabled);
  }

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && appLockEnabled) {
        setLocked(true);
      }
    });
    return () => subscription.remove();
  }, [appLockEnabled]);

  const unlock = async () => {
    setAuthenticating(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock IDENTIFYHub",
      });
      if (result.success) setLocked(false);
    } finally {
      setAuthenticating(false);
    }
  };

  if (locked) {
    return (
      <View style={styles.fill}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={28} color={colors.textInverse} />
        </View>
        <Text style={styles.title}>IDENTIFYHub is locked</Text>
        <Text style={styles.subtitle}>Verify it&apos;s you to continue</Text>
        <PrimaryButton
          label="Unlock"
          onPress={unlock}
          loading={authenticating}
          variant="gold"
          style={styles.button}
        />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.textInverse,
    marginBottom: 6,
  },
  subtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    marginBottom: spacing.xl,
  },
  button: {
    width: 200,
  },
});
