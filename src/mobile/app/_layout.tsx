import "react-native-gesture-handler";

import { Manrope_700Bold, Manrope_800ExtraBold, useFonts } from "@expo-google-fonts/manrope";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "../src/hooks/useAuth";
import { colors } from "../src/theme/tokens";

export default function RootLayout() {
  // Also preloads the Ionicons glyph font — on web, painting an icon before
  // its font finishes loading shows the browser's PUA fallback glyph (looks
  // like a stray gear) composited under the real icon once it arrives.
  const [fontsLoaded] = useFonts({ Manrope_700Bold, Manrope_800ExtraBold, ...Ionicons.font });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.navy }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
