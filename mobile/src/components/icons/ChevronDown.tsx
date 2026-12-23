import Svg, { Path } from "react-native-svg";

import { colors } from "@/core/tokens";

import { resolveIconSize, type IconProps } from "./types";

const VIEW_BOX = { width: 14, height: 8 };

export function ChevronDown({ size, width, height, color = colors.ink, strokeWidth = 2 }: IconProps) {
  const dims = resolveIconSize(VIEW_BOX, { size, width, height });
  return (
    <Svg width={dims.width} height={dims.height} viewBox="0 0 14 8" fill="none">
      <Path
        d="M1 1L7 7L13 1"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}