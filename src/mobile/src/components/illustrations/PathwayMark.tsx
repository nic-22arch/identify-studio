import Svg, { Circle, Ellipse, G } from "react-native-svg";

import { colors, pathwayColors } from "../../theme/tokens";

interface PathwayMarkProps {
  size?: number;
}

const PETAL_COLORS = [
  pathwayColors.smet,
  pathwayColors.music_creative_arts,
  pathwayColors.movement,
  pathwayColors.academic_excellence,
];

/**
 * The brand mark: four pathway-colored petals converging at a center point,
 * inscribed in a navy roundel — a miniature version of the pathway donut
 * chart the whole product revolves around. Shared by `Logo` and `SplashMark`.
 */
export function PathwayMark({ size = 56 }: PathwayMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={48} fill={colors.navy} />
      {PETAL_COLORS.map((color, i) => (
        <G key={color} rotation={i * 90} originX={50} originY={50}>
          <Ellipse cx={50} cy={27} rx={10} ry={17} fill={color} />
        </G>
      ))}
      <Circle cx={50} cy={50} r={6} fill={colors.textInverse} />
    </Svg>
  );
}
