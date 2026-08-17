import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { SplashMark } from "../src/components/illustrations/SplashMark";
import { useAuth } from "../src/hooks/useAuth";
import { gradients } from "../src/theme/tokens";
import { getHomeRouteForRole } from "../src/utils/roleRouting";

const MIN_SPLASH_MS = 900;

export default function Splash() {
  const { isLoading, isFirstLaunch, token, user } = useAuth();
  const mountedAt = useRef(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.92);

  useEffect(() => {
    mountedAt.current = Date.now();
    opacity.value = withTiming(1, { duration: 500 });
    scale.value = withTiming(1, { duration: 500 });
  }, [opacity, scale]);

  useEffect(() => {
    if (isLoading) return;

    const elapsed = Date.now() - mountedAt.current;
    const remaining = Math.max(0, MIN_SPLASH_MS - elapsed);

    const timer = setTimeout(() => {
      if (token) {
        router.replace(getHomeRouteForRole(user?.role));
      } else if (isFirstLaunch) {
        router.replace("/walkthrough");
      } else {
        router.replace("/sign-in");
      }
    }, remaining);

    return () => clearTimeout(timer);
  }, [isLoading, isFirstLaunch, token, user]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <LinearGradient colors={gradients.navyDepth} style={styles.fill}>
      <StatusBar style="light" />
      <View style={styles.center}>
        <Animated.View style={animatedStyle}>
          <SplashMark />
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
