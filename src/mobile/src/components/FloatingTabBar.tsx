import { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import { TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { colors, radii, shadows } from "../theme/tokens";

type IoniconName = keyof typeof Ionicons.glyphMap;

export interface TabConfig {
  name: string;
  href: Href;
  label: string;
  icon: IoniconName;
  iconActive: IoniconName;
}

export const TABS: TabConfig[] = [
  { name: "home", href: "/home", label: "Home", icon: "home-outline", iconActive: "home" },
  {
    name: "progress",
    href: "/progress",
    label: "Progress",
    icon: "trending-up-outline",
    iconActive: "trending-up",
  },
  {
    name: "lessons",
    href: "/lessons",
    label: "Lessons",
    icon: "book-outline",
    iconActive: "book",
  },
  {
    name: "assignments",
    href: "/assignments",
    label: "Assignments",
    icon: "clipboard-outline",
    iconActive: "clipboard",
  },
  {
    name: "profile",
    href: "/profile",
    label: "Profile",
    icon: "person-outline",
    iconActive: "person",
  },
];

interface TabButtonProps extends TabTriggerSlotProps {
  label: string;
  icon: IoniconName;
  iconActive: IoniconName;
}

function TabButton({ label, icon, iconActive, isFocused, ...pressableProps }: TabButtonProps) {
  const focus = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    focus.value = withSpring(isFocused ? 1 : 0, { damping: 16, stiffness: 180 });
  }, [isFocused, focus]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.96 + focus.value * 0.04 }],
  }));

  return (
    <Pressable {...pressableProps} style={styles.tabButton}>
      <Animated.View style={animatedStyle}>
        {isFocused ? (
          <View style={styles.activePill}>
            <Ionicons name={iconActive} size={22} color={colors.textInverse} />
            <Text style={styles.activeLabel}>{label}</Text>
          </View>
        ) : (
          <View style={styles.inactivePill}>
            <Ionicons name={icon} size={24} color={colors.textMuted} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

interface FloatingTabBarProps {
  tabs?: TabConfig[];
}

export function FloatingTabBar({ tabs = TABS }: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { bottom: insets.bottom + 16 }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {tabs.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} asChild>
            <TabButton label={tab.label} icon={tab.icon} iconActive={tab.iconActive} />
          </TabTrigger>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 24,
    right: 24,
    alignItems: "center",
  },
  bar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingVertical: 12,
    paddingHorizontal: 10,
    gap: 6,
    ...shadows.card,
  },
  tabButton: {
    minWidth: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: radii.pill,
    backgroundColor: colors.navy,
  },
  activeLabel: {
    color: colors.textInverse,
    fontWeight: "700",
    fontSize: 14,
  },
  inactivePill: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
});
