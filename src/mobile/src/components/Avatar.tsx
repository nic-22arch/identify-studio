import { Image, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/tokens";

interface AvatarProps {
  initial: string;
  size?: number;
  uri?: string;
}

export function Avatar({ initial, size = 44, uri }: AvatarProps) {
  const dimensions = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return <Image source={{ uri }} style={[styles.avatar, dimensions]} />;
  }

  return (
    <View style={[styles.avatar, dimensions]}>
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
