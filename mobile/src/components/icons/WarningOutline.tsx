import Svg, { Path } from "react-native-svg";

import { colors } from "@/core/tokens";

import { resolveIconSize, type IconProps } from "./types";

const VIEW_BOX = { width: 19, height: 17 };

export function WarningOutline({ size, width, height, color = colors.error, strokeWidth = 1.66667 }: IconProps) {
  const dims = resolveIconSize(VIEW_BOX, { size, width, height });
  return (
    <Svg width={dims.width} height={dims.height} viewBox="0 0 19 17" fill="none">
      <Path
        d="M9.12035 5.53861V8.87195M9.12035 12.2053H9.12869M7.70369 1.62195L1.03702 13.2886C0.899133 13.5254 0.828738 13.7954 0.833476 14.0694C0.838215 14.3434 0.917907 14.6108 1.0639 14.8427C1.2099 15.0746 1.41662 15.262 1.66163 15.3847C1.90663 15.5074 2.18056 15.5606 2.45369 15.5386H15.787C16.0601 15.5606 16.3341 15.5074 16.5791 15.3847C16.8241 15.262 17.0308 15.0746 17.1768 14.8427C17.3228 14.6108 17.4025 14.3434 17.4072 14.0694C17.412 13.7954 17.3416 13.5254 17.2037 13.2886L10.537 1.62195C10.3875 1.38076 10.179 1.18173 9.93106 1.04371C9.68315 0.905693 9.4041 0.833252 9.12035 0.833252C8.83661 0.833252 8.55756 0.905693 8.30965 1.04371C8.06173 1.18173 7.85316 1.38076 7.70369 1.62195Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}