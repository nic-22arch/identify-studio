import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii } from "../theme/tokens";

interface BadgeProps {
  label: string;
  color?: string;
  /** Renders the leading color dot. Defaults on for status badges; pass false for filter chips, where a dot per option reads as noise. */
  showDot?: boolean;
  /** Turns the badge into a filter-pill toggle: solid navy + white text when true, backgroundAlt + navy text when false. */
  selected?: boolean;
  onPress?: () => void;
}

export function Badge({ label, color = colors.navy, showDot = true, selected, onPress }: BadgeProps) {
  const isFilter = onPress !== undefined;
  const content = (
    <View
      style={[
        styles.badge,
        isFilter && (selected ? styles.filterSelected : styles.filterUnselected),
      ]}
    >
      {showDot ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <Text
        style={[
          styles.label,
          isFilter ? (selected ? styles.filterLabelSelected : styles.filterLabelUnselected) : { color },
        ]}
      >
        {label}
      </Text>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable onPress={onPress} hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.chipFill,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  filterSelected: {
    backgroundColor: colors.navy,
  },
  filterUnselected: {
    backgroundColor: colors.backgroundAlt,
  },
  filterLabelSelected: {
    color: colors.textInverse,
  },
  filterLabelUnselected: {
    color: colors.navy,
  },
});
