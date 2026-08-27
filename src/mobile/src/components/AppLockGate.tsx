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

  // `user` (and therefore appLockEnabled) is already resolved by the time this
  // mounts — app/index.tsx only routes into (app) once auth hydration finishes
  // — so the lazy initializer below captures the real value at first render;
  // no effect is needed just to sync an already-known value into state.
  const [locked, setLocked] = useState(() => appLockEnabled);
  const [authenticating, setAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock IDENTIFYHub",
      });
      if (result.success) {
        setLocked(false);
      } else if (result.error !== "user_cancel" && result.error !== "app_cancel") {
        setError("Couldn't verify it's you. Try again, or restart the app to use your password.");
      }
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
        <Text style={styles.subtitle}>Verify it’s you to continue</Text>
        {error && <Text style={styles.error}>{error}</Text>}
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
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
    marginTop: -spacing.lg,
    marginBottom: spacing.lg,
    maxWidth: 260,
  },
  button: {
    width: 200,
  },
});
