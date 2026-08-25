import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import LottieView, { type AnimationObject } from "lottie-react-native";
import { useRef, useState } from "react";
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
import { ProgressBar } from "../../src/components/ProgressBar";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, typography } from "../../src/theme/tokens";

interface Slide {
  animation: AnimationObject;
  headlinePrefix: string;
  headlineAccent: string;
  subtext: string;
}

const SLIDES: Slide[] = [
  {
    animation: require("../../assets/animations/onboarding-study.json"),
    headlinePrefix: "Discover your ",
    headlineAccent: "pathway",
    subtext:
      "Take the IDENTIFY Assessment to see your strengths across SMET, Music & Creative Arts, Movement, and Academic Excellence.",
  },
  {
    animation: require("../../assets/animations/onboarding-mentor.json"),
    headlinePrefix: "Get a personalized ",
    headlineAccent: "program",
    subtext:
      "Digital lessons, live mentor coaching, and physical classes built around your results.",
  },
  {
    animation: require("../../assets/animations/onboarding-student.json"),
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
    router.replace("/sign-up-role");
  };

  return (
    <View style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.progressWrap}>
          <ProgressBar percentage={((index + 1) / SLIDES.length) * 100} color={colors.gold} />
        </View>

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
              <LottieView
                source={slide.animation}
                autoPlay={!reducedMotion}
                loop={!reducedMotion}
                style={styles.animation}
              />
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
        opacity: active ? 1 : 0.6,
        backgroundColor: active ? colors.gold : colors.trackFill,
      };
    }
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const dotWidth = interpolate(scrollX.value, inputRange, [8, 24, 8], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.6, 1, 0.6], Extrapolation.CLAMP);
    const backgroundColor = interpolateColor(scrollX.value, inputRange, [
      colors.trackFill,
      colors.gold,
      colors.trackFill,
    ]);
    return { width: dotWidth, opacity, backgroundColor };
  });

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  progressWrap: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  slide: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  animation: {
    width: 240,
    height: 240,
  },
  headline: {
    ...typography.h1,
    color: colors.textPrimary,
    fontSize: 30,
    lineHeight: 36,
    textAlign: "center",
    marginTop: 36,
    marginBottom: 12,
  },
  headlineAccent: {
    color: colors.gold,
  },
  subtext: {
    color: colors.textSecondary,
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
    color: colors.textSecondary,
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
