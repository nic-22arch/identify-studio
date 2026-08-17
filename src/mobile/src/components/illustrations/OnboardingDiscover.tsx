import { useEffect } from "react";
import Svg, { Circle, G, Path } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { colors } from "../../theme/tokens";

interface OnboardingDiscoverProps {
  size?: number;
}

/**
 * A seated figure reading atop a stack of books, with sparkle accents —
 * represents starting the assessment. Blob backdrop -> subject group ->
 * sparkles, per the illustration recipe (design.md §6.2).
 */
export function OnboardingDiscover({ size = 240 }: OnboardingDiscoverProps) {
  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    floatY.value = withRepeat(
      withTiming(-8, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [reducedMotion, floatY]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View style={floatStyle}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d="M50,10 C71,7 91,24 88,46 C93,68 75,91 51,93 C27,95 7,75 10,49 C5,24 29,13 50,10 Z"
          fill={colors.goldSoft}
        />
        <Path
          d="M20,16 L21.8,20.2 L26,22 L21.8,23.8 L20,28 L18.2,23.8 L14,22 L18.2,20.2 Z"
          fill={colors.gold}
        />
        <Path
          d="M80,13 L81.5,16.5 L85,18 L81.5,19.5 L80,23 L78.5,19.5 L75,18 L78.5,16.5 Z"
          fill={colors.gold}
        />
        <Path
          d="M70,51 L71.2,53.8 L74,55 L71.2,56.2 L70,59 L68.8,56.2 L66,55 L68.8,53.8 Z"
          fill={colors.mint}
        />
        <G>
          <Path d="M28,84 L74,84 L72,90 L30,90 Z" fill={colors.navy} opacity={0.35} />
          <Path d="M26,76 L72,76 L70,84 L28,84 Z" fill={colors.navy} opacity={0.6} />
          <Path d="M30,68 L68,68 L66,76 L32,76 Z" fill={colors.mint} />
        </G>
        <G>
          <Circle cx={48} cy={45} r={9} fill={colors.gold} />
          <Path d="M35,68 C35,55 40,48 48,48 C56,48 62,56 61,68 Z" fill={colors.navy} />
          <Path d="M42,58 L58,58 L56,66 L44,66 Z" fill={colors.goldSoft} />
        </G>
      </Svg>
    </Animated.View>
  );
}
