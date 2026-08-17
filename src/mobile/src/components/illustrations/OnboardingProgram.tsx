import { useEffect } from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { colors } from "../../theme/tokens";

interface OnboardingProgramProps {
  size?: number;
}

/**
 * An open book with a fanned card stack and a mentor-figure silhouette —
 * represents guided learning. Blob backdrop -> subject group -> mentor.
 */
export function OnboardingProgram({ size = 240 }: OnboardingProgramProps) {
  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    floatY.value = withRepeat(
      withTiming(-8, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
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
          d="M16,48 C14,26 34,10 54,13 C74,10 92,28 88,50 C92,72 70,90 50,87 C28,90 12,70 16,48 Z"
          fill={colors.mintSoft}
        />
        <G>
          <Rect
            x={16}
            y={62}
            width={20}
            height={14}
            rx={2}
            fill={colors.navySoft}
            rotation={-12}
            originX={26}
            originY={69}
          />
          <Rect
            x={20}
            y={66}
            width={20}
            height={14}
            rx={2}
            fill={colors.mint}
            rotation={-4}
            originX={30}
            originY={73}
          />
          <Rect x={24} y={70} width={20} height={14} rx={2} fill={colors.gold} />
        </G>
        <G>
          <Path d="M50,38 L22,32 L22,64 L50,70 Z" fill={colors.navy} />
          <Path d="M50,38 L78,32 L78,64 L50,70 Z" fill={colors.gold} />
          <Path d="M50,40 L50,68" stroke={colors.mint} strokeWidth={2} />
        </G>
        <G>
          <Circle cx={80} cy={18} r={7} fill={colors.gold} />
          <Path d="M71,40 C71,29 74,22 80,22 C86,22 90,30 89,40 Z" fill={colors.mint} />
        </G>
      </Svg>
    </Animated.View>
  );
}
