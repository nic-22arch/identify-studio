import Svg, { Circle, G, Path } from "react-native-svg";

import { colors } from "../../theme/tokens";

interface OnboardingProgramProps {
  size?: number;
}

/**
 * An open book with a small mentor-figure silhouette beside it — represents
 * guided learning. Blob backdrop -> subject group -> thin squiggle.
 */
export function OnboardingProgram({ size = 140 }: OnboardingProgramProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M16,48 C14,28 32,12 52,15 C72,12 90,30 86,50 C90,70 70,88 50,85 C30,88 12,68 16,48 Z"
        fill={colors.navyDeep}
        opacity={0.12}
      />
      <Path
        d="M58,18 Q66,14 72,20"
        stroke={colors.gold}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
        opacity={0.08}
      />
      <G>
        <Path d="M50,42 L20,36 L20,66 L50,72 Z" fill={colors.navy} opacity={0.9} />
        <Path d="M50,42 L80,36 L80,66 L50,72 Z" fill={colors.navy} opacity={0.65} />
        <Path d="M50,44 L50,70" stroke={colors.gold} strokeWidth={2} />
      </G>
      <G>
        <Circle cx={78} cy={22} r={6} fill={colors.gold} />
        <Path d="M70,42 C70,32 73,26 78,26 C83,26 87,33 86,42 Z" fill={colors.gold} />
      </G>
    </Svg>
  );
}
