import Svg, { Path } from "react-native-svg";

type Props = {
  width?: number;
  height?: number;
  color?: string;
};

export function CheckMark({
  width = 14,
  height = 10,
  color = "#17633B",
}: Props) {
  return (
    <Svg width={width} height={height} viewBox="0 0 14 10" fill="none">
      <Path
        d="M0.833374 5.83325L4.16671 9.16659L12.5 0.833252"
        stroke={color}
        strokeWidth={1.66667}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}