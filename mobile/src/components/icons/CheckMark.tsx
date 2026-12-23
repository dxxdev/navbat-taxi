import Svg, { Path } from "react-native-svg";

import { colors } from "@/core/tokens";

import { resolveIconSize, type IconProps } from "./types";

const VIEW_BOX = { width: 14, height: 10 };

export function CheckMark({ size, width, height, color = colors.success, strokeWidth = 1.66667 }: IconProps) {
  const dims = resolveIconSize(VIEW_BOX, { size, width, height });
  return (
    <Svg width={dims.width} height={dims.height} viewBox="0 0 14 10" fill="none">
      <Path
        d="M0.833374 5.83325L4.16671 9.16659L12.5 0.833252"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}