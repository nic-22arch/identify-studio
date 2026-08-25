import { Ionicons } from "@expo/vector-icons";
import { forwardRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, radii } from "../theme/tokens";

type IoniconName = keyof typeof Ionicons.glyphMap;

interface TextFieldProps {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  icon?: IoniconName;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  style?: StyleProp<ViewStyle>;
  onFocus?: () => void;
}

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    placeholder,
    value,
    onChangeText,
    icon,
    secureTextEntry,
    keyboardType,
    autoCapitalize = "none",
    style,
    onFocus,
  },
  ref,
) {
  const [hidden, setHidden] = useState(secureTextEntry ?? false);

  return (
    <View style={[styles.wrap, style]}>
      {icon ? <Ionicons name={icon} size={19} color={colors.textMuted} /> : null}
      <TextInput
        ref={ref}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry && hidden}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        onFocus={onFocus}
        style={styles.input}
      />
      {secureTextEntry ? (
        <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
          <Ionicons
            name={hidden ? "eye-off-outline" : "eye-outline"}
            size={19}
            color={colors.textMuted}
          />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginVertical: 8,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    padding: 0,
  },
});
