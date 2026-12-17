import Svg, { Path } from "react-native-svg";

type Props = {
  width?: number;
  height?: number;
  color?: string;
};

export function ListIcon({
  width = 15,
  height = 12,
  color = "#006B56",
}: Props) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 15 12"
      fill="none"
    >
      <Path
        d="M4.16659 0.833374H14.1666M4.16659 5.83337H14.1666M4.16659 10.8334H14.1666M0.833252 0.833374H0.841585M0.833252 5.83337H0.841585M0.833252 10.8334H0.841585"
        stroke={color}
        strokeWidth={1.66667}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}