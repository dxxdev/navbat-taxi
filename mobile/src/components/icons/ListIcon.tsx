import Svg, { Path } from "react-native-svg";

import { colors } from "@/core/tokens";

import { resolveIconSize, type IconProps } from "./types";

const VIEW_BOX = { width: 15, height: 12 };

export function ListIcon({ size, width, height, color = colors.primary, strokeWidth = 1.66667 }: IconProps) {
  const dims = resolveIconSize(VIEW_BOX, { size, width, height });
  return (
    <Svg width={dims.width} height={dims.height} viewBox="0 0 15 12" fill="none">
      <Path
        d="M4.16659 0.833374H14.1666M4.16659 5.83337H14.1666M4.16659 10.8334H14.1666M0.833252 0.833374H0.841585M0.833252 5.83337H0.841585M0.833252 10.8334H0.841585"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}