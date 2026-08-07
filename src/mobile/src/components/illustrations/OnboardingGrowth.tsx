import Svg, { Circle, G, Path } from "react-native-svg";

import { colors } from "../../theme/tokens";

interface OnboardingGrowthProps {
  size?: number;
}

/**
 * An ascending step/bar shape with a small figure at the top — represents
 * tracking growth. Mint appears only as a small secondary highlight on the
 * figure; gold stays the dominant accent, per the growth/success-adjacent
 * exception in the illustration recipe.
 */
export function OnboardingGrowth({ size = 140 }: OnboardingGrowthProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M18,50 C15,30 34,13 54,17 C74,13 90,32 85,52 C89,71 68,88 49,84 C29,88 13,69 18,50 Z"
        fill={colors.gold}
        opacity={0.12}
      />
      <Path
        d="M14,66 Q22,60 30,66"
        stroke={colors.gold}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
        opacity={0.08}
      />
      <G>
        <Path d="M22,82 L38,82 L38,68 L22,68 Z" fill={colors.navy} opacity={0.4} />
        <Path d="M38,82 L54,82 L54,54 L38,54 Z" fill={colors.navy} opacity={0.65} />
        <Path d="M54,82 L70,82 L70,38 L54,38 Z" fill={colors.navy} />
      </G>
      <G>
        <Circle cx={62} cy={24} r={7} fill={colors.gold} />
        <Path d="M55,38 C55,29 58,32 62,32 C66,32 69,29 69,38 Z" fill={colors.mint} />
      </G>
    </Svg>
  );
}
