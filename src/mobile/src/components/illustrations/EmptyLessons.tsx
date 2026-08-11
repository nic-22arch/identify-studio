import Svg, { Circle, Rect } from "react-native-svg";

import { colors } from "../../theme/tokens";

interface EmptyLessonsProps {
  size?: number;
}

/** A stack of books/cards — sits on white/light backgrounds, gold accent. */
export function EmptyLessons({ size = 96 }: EmptyLessonsProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill={colors.backgroundAlt} />
      <Rect x={26} y={60} width={48} height={10} rx={3} fill={colors.navy} opacity={0.25} />
      <Rect x={30} y={48} width={40} height={10} rx={3} fill={colors.navy} opacity={0.55} />
      <Rect x={34} y={36} width={32} height={10} rx={3} fill={colors.gold} />
    </Svg>
  );
}
