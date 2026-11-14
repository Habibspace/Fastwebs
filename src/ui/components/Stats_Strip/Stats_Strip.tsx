"use client";
/*
 * Stats_Strip - Four-up statistics strip with vertical dividers.
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Stats _ Strip".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Stats_StripProps extends React.HTMLAttributes<HTMLDivElement> {
  stat1Value?: React.ReactNode; stat1Label?: React.ReactNode;
  stat2Value?: React.ReactNode; stat2Label?: React.ReactNode;
  stat3Value?: React.ReactNode; stat3Label?: React.ReactNode;
  stat4Value?: React.ReactNode; stat4Label?: React.ReactNode;
  className?: string;
}

export const Stats_Strip = React.forwardRef<HTMLDivElement, Stats_StripProps>(function Stats_Strip(
  { stat1Value, stat1Label, stat2Value, stat2Label, stat3Value, stat3Label, stat4Value, stat4Label, className, ...otherProps },
  ref
) {
  const items = [
    [stat1Value, stat1Label], [stat2Value, stat2Label], [stat3Value, stat3Label], [stat4Value, stat4Label],
  ];
  return (
    <div
      className={SubframeUtils.twClassNames("flex w-full flex-col items-center border-y border-solid border-border-subtle bg-surface-page", className)}
      ref={ref}
      {...otherProps}
    >
      <div className="grid w-full max-w-[1200px] grid-cols-4 mobile:grid-cols-2">
        {items.map(([value, label], index) => (
          <div
            key={index}
            className="flex flex-col items-center gap-1 border-l border-solid border-border-subtle px-6 py-10 first:border-l-0 mobile:py-6 mobile:[&:nth-child(3)]:border-l-0"
          >
            <span className="text-web-heading-3 font-web-heading-3 text-text-primary text-center">{value}</span>
            <span className="text-web-small font-web-small text-text-muted text-center">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
});
