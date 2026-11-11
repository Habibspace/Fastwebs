"use client";
/*
 * Documentation:
 * Line Chart — https://app.subframe.com/99ed207f78ce/library?component=Line+Chart_22944dd2-3cdd-42fd-913a-1b11a3c1d16d
 */

import React from "react";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface LineChartRootProps
  extends React.ComponentProps<typeof SubframeCore.LineChart> {
  className?: string;
}

const LineChartRoot = React.forwardRef<
  React.ElementRef<typeof SubframeCore.LineChart>,
  LineChartRootProps
>(function LineChartRoot(
  { className, ...otherProps }: LineChartRootProps,
  ref
) {
  return (
    <SubframeCore.LineChart
      className={SubframeUtils.twClassNames("h-80 w-full", className)}
      ref={ref}
      colors={[
        "#525252",
        "#e5e5e5",
        "#262626",
        "#d4d4d4",
        "#171717",
        "#a3a3a3",
      ]}
      {...otherProps}
    />
  );
});

export const LineChart = LineChartRoot;
