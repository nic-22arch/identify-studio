interface PathwayMarkProps {
  size?: number;
}

const PETAL_COLORS = ["#3d7fff", "#34d399", "#d9a441", "#ec4899"];

/**
 * Brand mark shared with the mobile app's `PathwayMark` (four pathway-colored
 * petals converging at a center point, inscribed in a navy roundel) — kept as
 * plain SVG here since web has no react-native-svg.
 */
export function PathwayMark({ size = 48 }: PathwayMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={48} fill="#0b1550" />
      {PETAL_COLORS.map((color, i) => (
        <ellipse
          key={color}
          cx={50}
          cy={27}
          rx={10}
          ry={17}
          fill={color}
          transform={`rotate(${i * 90} 50 50)`}
        />
      ))}
      <circle cx={50} cy={50} r={6} fill="#ffffff" />
    </svg>
  );
}
