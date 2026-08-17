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

interface OnboardingGrowthProps {
  size?: number;
}

/**
 * Ascending, alternating-color steps with a figure and sparkles at the top —
 * represents tracking growth and celebrating progress.
 */
export function OnboardingGrowth({ size = 240 }: OnboardingGrowthProps) {
  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    floatY.value = withRepeat(
      withTiming(-8, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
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
          d="M18,50 C15,28 36,11 56,15 C76,11 92,30 87,52 C91,73 68,90 49,86 C27,90 11,71 18,50 Z"
          fill={colors.goldSoft}
        />
        <G>
          <Path d="M20,82 L38,82 L38,66 L20,66 Z" fill={colors.navy} />
          <Path d="M38,82 L56,82 L56,52 L38,52 Z" fill={colors.mint} />
          <Path d="M56,82 L74,82 L74,34 L56,34 Z" fill={colors.gold} />
        </G>
        <G>
          <Circle cx={65} cy={20} r={8} fill={colors.gold} />
          <Path d="M57,34 C57,24 60,28 65,28 C70,28 73,24 73,34 Z" fill={colors.navy} />
        </G>
        <Path
          d="M84,14 L85.5,17.5 L89,19 L85.5,20.5 L84,24 L82.5,20.5 L79,19 L82.5,17.5 Z"
          fill={colors.mint}
        />
        <Path
          d="M14,30 L15.2,32.8 L18,34 L15.2,35.2 L14,38 L12.8,35.2 L10,34 L12.8,32.8 Z"
          fill={colors.gold}
        />
      </Svg>
    </Animated.View>
  );
}
