import Svg, { Path } from "react-native-svg";

type Props = {
  size?: number;
  color?: string;
};

export function ArrowBack({
  size = 16,
  color = "#142621",
}: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M15 8H1M8 15L1 8L8 1"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}