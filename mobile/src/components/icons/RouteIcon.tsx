import Svg, { Circle, Path } from "react-native-svg";

type Props = {
  size?: number;
  color?: string;
};

// Yo'nalish (marshrut) ikonkasi: ikki nuqta va ularni bog'lovchi yo'l
export function RouteIcon({ size = 24, color = "#8EF0C7" }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="6" cy="19" r="3" stroke={color} strokeWidth={2} />
      <Path
        d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="18" cy="5" r="3" stroke={color} strokeWidth={2} />
    </Svg>
  );
}