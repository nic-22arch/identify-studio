import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from "react-native-svg";

import { PATHWAY_META, type Pathway } from "../../types/pathway";

interface PathwayEmblemProps {
  pathway: Pathway;
  size?: number;
}

/**
 * One small flat-fill emblem per pathway, always in that pathway's color —
 * used anywhere a pathway is named so it's never just colored text.
 */
export function PathwayEmblem({ pathway, size = 28 }: PathwayEmblemProps) {
  const color = PATHWAY_META[pathway].color;

  switch (pathway) {
    case "smet":
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={8} fill={color} />
          {[0, 60, 120].map((angle) => (
            <G key={angle} rotation={angle} originX={50} originY={50}>
              <Ellipse cx={50} cy={50} rx={40} ry={16} stroke={color} strokeWidth={6} fill="none" />
            </G>
          ))}
        </Svg>
      );
    case "music_and_movement":
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx={32} cy={72} r={14} fill={color} />
          <Rect x={44} y={20} width={6} height={52} fill={color} />
          <Path d="M50 20 Q78 26 50 42 Z" fill={color} />
          <Circle cx={66} cy={24} r={8} fill={color} opacity={0.5} />
        </Svg>
      );
    case "creative_art":
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Ellipse cx={50} cy={50} rx={38} ry={28} stroke={color} strokeWidth={6} fill="none" />
          <Circle cx={36} cy={40} r={6} fill={color} />
          <Circle cx={58} cy={34} r={6} fill={color} />
          <Circle cx={68} cy={54} r={6} fill={color} />
        </Svg>
      );
    case "academia":
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Polygon points="50,24 88,42 50,60 12,42" fill={color} />
          <Rect x={28} y={46} width={44} height={10} rx={3} fill={color} opacity={0.5} />
          <Rect x={82} y={42} width={3} height={22} fill={color} />
          <Circle cx={83.5} cy={66} r={4} fill={color} />
        </Svg>
      );
  }
}
