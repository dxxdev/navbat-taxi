import Svg, { Circle, Path } from "react-native-svg";

import { colors } from "@/core/tokens";

import { resolveIconSize, type IconProps } from "./types";

const VIEW_BOX = { width: 24, height: 24 };

// Yo'nalish (marshrut) ikonkasi: ikki nuqta va ularni bog'lovchi yo'l
export function RouteIcon({ size, width, height, color = colors.signal, strokeWidth = 2 }: IconProps) {
  const dims = resolveIconSize(VIEW_BOX, { size, width, height });
  return (
    <Svg width={dims.width} height={dims.height} viewBox="0 0 24 24" fill="none">
      <Circle cx="6" cy="19" r="3" stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="18" cy="5" r="3" stroke={color} strokeWidth={strokeWidth} />
    </Svg>
  );
}