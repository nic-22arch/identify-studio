import Svg, { Circle, G, Path } from "react-native-svg";

import { colors } from "../../theme/tokens";

interface OnboardingDiscoverProps {
  size?: number;
}

/**
 * A seated figure reading atop a stack of books — represents starting the
 * assessment. Blob backdrop -> subject group -> thin squiggle, per the
 * illustration recipe (design.md §6.2).
 */
export function OnboardingDiscover({ size = 140 }: OnboardingDiscoverProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M50,14 C69,11 87,26 84,46 C89,66 73,87 51,89 C29,91 11,73 14,49 C9,26 31,17 50,14 Z"
        fill={colors.gold}
        opacity={0.12}
      />
      <Path
        d="M10,30 Q19,21 28,30 Q37,39 46,30"
        stroke={colors.gold}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
        opacity={0.08}
      />
      <G>
        <Path d="M28,84 L74,84 L72,90 L30,90 Z" fill={colors.navy} opacity={0.35} />
        <Path d="M26,76 L72,76 L70,84 L28,84 Z" fill={colors.navy} opacity={0.55} />
        <Path d="M30,68 L68,68 L66,76 L32,76 Z" fill={colors.navy} opacity={0.85} />
      </G>
      <G>
        <Circle cx={48} cy={48} r={9} fill={colors.navy} />
        <Path d="M35,68 C35,55 40,48 48,48 C56,48 62,56 61,68 Z" fill={colors.navy} />
        <Path d="M42,58 L58,58 L56,66 L44,66 Z" fill={colors.gold} />
      </G>
    </Svg>
  );
}
