import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useRef, useState, type ComponentType } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  Extrapolation,
  type SharedValue,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton } from "../../src/components/PrimaryButton";
import { OnboardingDiscover } from "../../src/components/illustrations/OnboardingDiscover";
import { OnboardingGrowth } from "../../src/components/illustrations/OnboardingGrowth";
import { OnboardingProgram } from "../../src/components/illustrations/OnboardingProgram";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, gradients, typography } from "../../src/theme/tokens";

interface Slide {
  Illustration: ComponentType<{ size?: number }>;
  headlinePrefix: string;
  headlineAccent: string;
  subtext: string;
}

const SLIDES: Slide[] = [
  {
    Illustration: OnboardingDiscover,
    headlinePrefix: "Discover your ",
    headlineAccent: "pathway",
    subtext:
      "Take the IDENTIFY Assessment to see your strengths across SMET, Music & Creative Arts, Movement, and Academic Excellence.",
  },
  {
    Illustration: OnboardingProgram,
    headlinePrefix: "Get a personalized ",
    headlineAccent: "program",
    subtext:
      "Digital lessons, live mentor coaching, and physical classes built around your results.",
  },
  {
    Illustration: OnboardingGrowth,
    headlinePrefix: "Track your ",
    headlineAccent: "growth",
    subtext: "Watch your progress, sessions, and pathway scores develop over time.",
  },
];

export default function Walkthrough() {
  const { width } = useWindowDimensions();
  const { completeOnboarding } = useAuth();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    setIndex(next);
  };

  const isLast = index === SLIDES.length - 1;

  const goToNext = () => {
    scrollRef.current?.scrollTo({ x: width * (index + 1), animated: !reducedMotion });
    setIndex((i) => i + 1);
  };

  const finish = async () => {
    await completeOnboarding();
    router.replace("/sign-up");
  };

  return (
    <View style={styles.fill}>
      <LinearGradient colors={gradients.navyDepth} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.fill}>
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={scrollHandler}
          onMomentumScrollEnd={handleMomentumEnd}
          scrollEventThrottle={16}
        >
          {SLIDES.map((slide) => (
            <View key={slide.headlineAccent} style={[styles.slide, { width }]}>
              <View style={styles.iconRing}>
                <slide.Illustration size={150} />
              </View>
              <Text style={styles.headline}>
                {slide.headlinePrefix}
                <Text style={styles.headlineAccent}>{slide.headlineAccent}</Text>
              </Text>
              <Text style={styles.subtext}>{slide.subtext}</Text>
            </View>
          ))}
        </Animated.ScrollView>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Dot
              key={i}
              index={i}
              scrollX={scrollX}
              width={width}
              active={i === index}
              reducedMotion={reducedMotion}
            />
          ))}
        </View>

        <View style={styles.footer}>
          {isLast ? (
            <PrimaryButton label="Get Started" variant="gold" onPress={finish} style={styles.cta} />
          ) : (
            <View style={styles.footerRow}>
              <Pressable onPress={finish} hitSlop={12} style={styles.skip}>
                <Text style={styles.skipLabel}>Skip</Text>
              </Pressable>
              <Pressable style={styles.nextCircle} onPress={goToNext} hitSlop={8}>
                <Ionicons name="chevron-forward" size={22} color={colors.navy} />
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

function Dot({
  index,
  scrollX,
  width,
  active,
  reducedMotion,
}: {
  index: number;
  scrollX: SharedValue<number>;
  width: number;
  active: boolean;
  reducedMotion: boolean;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        width: active ? 24 : 8,
        opacity: active ? 1 : 0.35,
        backgroundColor: active ? colors.gold : "rgba(255,255,255,0.35)",
      };
    }
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const dotWidth = interpolate(scrollX.value, inputRange, [8, 24, 8], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.35, 1, 0.35], Extrapolation.CLAMP);
    const backgroundColor = interpolateColor(scrollX.value, inputRange, [
      "rgba(255,255,255,0.35)",
      colors.gold,
      "rgba(255,255,255,0.35)",
    ]);
    return { width: dotWidth, opacity, backgroundColor };
  });

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  slide: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  iconRing: {
    width: 210,
    height: 210,
    borderRadius: 105,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  headline: {
    ...typography.h1,
    color: colors.textInverse,
    fontSize: 26,
    textAlign: "center",
    marginBottom: 12,
  },
  headlineAccent: {
    color: colors.gold,
  },
  subtext: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    alignSelf: "center",
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  footer: {
    marginHorizontal: 24,
    marginBottom: 24,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  skip: {
    height: 44,
    justifyContent: "center",
  },
  skipLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 15,
  },
  nextCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  cta: {
    width: "100%",
  },
});
