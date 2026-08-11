import Svg, { Circle, Polygon, Rect } from "react-native-svg";

import { colors } from "../../theme/tokens";

interface EmptyAssessmentProps {
  size?: number;
}

/** A compass on a stand — sits on white/light backgrounds, navy-dominant. */
export function EmptyAssessment({ size = 96 }: EmptyAssessmentProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill={colors.backgroundAlt} />
      <Circle cx={50} cy={48} r={26} fill={colors.navy} />
      <Circle cx={50} cy={48} r={26} stroke={colors.gold} strokeWidth={2} fill="none" />
      <Polygon points="50,36 56,48 50,60 44,48" fill={colors.gold} />
      <Rect x={40} y={78} width={20} height={6} rx={3} fill={colors.navy} opacity={0.35} />
    </Svg>
  );
}
