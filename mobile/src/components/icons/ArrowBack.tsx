import Svg, { Path } from "react-native-svg";

import { colors } from "@/core/tokens";

import { resolveIconSize, type IconProps } from "./types";

const VIEW_BOX = { width: 16, height: 16 };

export function ArrowBack({ size, width, height, color = colors.ink, strokeWidth = 2 }: IconProps) {
  const dims = resolveIconSize(VIEW_BOX, { size, width, height });
  return (
    <Svg width={dims.width} height={dims.height} viewBox="0 0 16 16" fill="none">
      <Path
        d="M15 8H1M8 15L1 8L8 1"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}