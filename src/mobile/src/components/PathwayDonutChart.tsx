import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { PATHWAY_META, type PathwayScore } from "../types/pathway";

const TRACK_COLOR = "rgba(255,255,255,0.15)";
const LEGEND_LABEL_COLOR = "rgba(255,255,255,0.7)";
const LEGEND_VALUE_COLOR = "#ffffff";

interface PathwayDonutChartProps {
  scores: PathwayScore[];
}

const SIZE = 160;
const STROKE_WIDTH = 22;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function PathwayDonutChart({ scores }: PathwayDonutChartProps) {
  const total = scores.reduce((sum, s) => sum + s.percentage, 0) || 1;

  const segments = scores.map((score, index) => {
    const fraction = score.percentage / total;
    const arcLength = fraction * CIRCUMFERENCE;
    const priorArcLength = scores
      .slice(0, index)
      .reduce((sum, s) => sum + (s.percentage / total) * CIRCUMFERENCE, 0);
    return { score, arcLength, dashOffset: -priorArcLength };
  });

  return (
    <View style={styles.row}>
      <View style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={TRACK_COLOR}
            strokeWidth={STROKE_WIDTH}
            fill="none"
          />
          {segments.map(({ score, arcLength, dashOffset }) => (
            <Circle
              key={score.pathway}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={PATHWAY_META[score.pathway].color}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={`${arcLength} ${CIRCUMFERENCE - arcLength}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
              fill="none"
              rotation={-90}
              originX={SIZE / 2}
              originY={SIZE / 2}
            />
          ))}
        </Svg>
      </View>

      <View style={styles.legend}>
        {scores.map((score) => (
          <View key={score.pathway} style={styles.legendRow}>
            <View
              style={[styles.dot, { backgroundColor: PATHWAY_META[score.pathway].color }]}
            />
            <Text style={styles.legendLabel} numberOfLines={1}>
              {PATHWAY_META[score.pathway].label}
            </Text>
            <Text style={styles.legendValue}>{Math.round(score.percentage)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  legend: {
    flex: 1,
    gap: 10,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    color: LEGEND_LABEL_COLOR,
    fontSize: 13,
  },
  legendValue: {
    color: LEGEND_VALUE_COLOR,
    fontSize: 13,
    fontWeight: "700",
  },
});
