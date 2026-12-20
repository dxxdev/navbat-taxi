import Svg, { Path } from "react-native-svg";

type Props = {
  size?: number;
  color?: string;
};

// O'ngga yo'nalgan strelka (masalan, "Toshkent → Samarqand")
export function ArrowRightIcon({ size = 24, color = "#FFFFFF" }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M12 5l7 7-7 7"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}