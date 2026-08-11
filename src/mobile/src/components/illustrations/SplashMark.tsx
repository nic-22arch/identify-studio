import { PathwayMark } from "./PathwayMark";

interface SplashMarkProps {
  size?: number;
}

export function SplashMark({ size = 140 }: SplashMarkProps) {
  return <PathwayMark size={size} />;
}
