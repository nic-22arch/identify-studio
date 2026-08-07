import Svg, { Circle, Path, Polygon, Rect } from "react-native-svg";

import { colors } from "../../theme/tokens";

interface EmptyProgressProps {
  size?: number;
}

/** A rising dotted path with a flag — sits on white/light backgrounds, mint accent. */
export function EmptyProgress({ size = 96 }: EmptyProgressProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill={colors.backgroundAlt} />
      <Path
        d="M20 76 Q35 76 40 60 Q45 44 60 40 Q70 37 72 26"
        stroke={colors.mint}
        strokeWidth={3}
        strokeDasharray="1 8"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={20} cy={76} r={4} fill={colors.navy} />
      <Rect x={71} y={14} width={2} height={14} fill={colors.navy} />
      <Polygon points="73,14 86,18 73,22" fill={colors.mint} />
    </Svg>
  );
}
