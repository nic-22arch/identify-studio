import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { colors, radii, shadows, spacing, typography } from "../theme/tokens";
import { PrimaryButton } from "./PrimaryButton";

interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  body?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
  primaryLabel: string;
  onPrimary: () => void;
  primaryLoading?: boolean;
  secondaryLabel?: string;
}

/** Modern replacement for Alert.alert — centered card, backdrop, fade+scale entrance. */
export function AppModal({
  visible,
  onClose,
  title,
  body,
  icon,
  danger,
  primaryLabel,
  onPrimary,
  primaryLoading,
  secondaryLabel = "Cancel",
}: AppModalProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      progress.value = 0;
      progress.value = withTiming(1, { duration: 220 });
    }
  }, [visible, progress]);

  const panelStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.92 + progress.value * 0.08 }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable onPress={() => {}}>
          <Animated.View style={[styles.panel, panelStyle]}>
            {icon ? (
              <View style={[styles.iconCircle, danger && styles.iconCircleDanger]}>
                <Ionicons name={icon} size={24} color={danger ? colors.coral : colors.navy} />
              </View>
            ) : null}
            <Text style={styles.title}>{title}</Text>
            {body ? <Text style={styles.body}>{body}</Text> : null}
            <PrimaryButton
              label={primaryLabel}
              onPress={onPrimary}
              loading={primaryLoading}
              variant={danger ? "danger" : "primary"}
              style={styles.primaryBtn}
            />
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={styles.secondary}>{secondaryLabel}</Text>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(7,13,56,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  panel: {
    width: 320,
    maxWidth: "100%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    ...shadows.hero,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  iconCircleDanger: {
    backgroundColor: "rgba(226,87,76,0.12)",
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 8,
  },
  body: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  primaryBtn: {
    width: "100%",
    marginBottom: spacing.sm,
  },
  secondary: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 6,
  },
});
