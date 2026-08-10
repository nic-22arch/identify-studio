import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/tokens";

interface AvatarProps {
  initial: string;
  size?: number;
}

export function Avatar({ initial, size = 44 }: AvatarProps) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.text, { fontSize: size * 0.4 }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    color: colors.textInverse,
    fontWeight: "700",
  },
});
