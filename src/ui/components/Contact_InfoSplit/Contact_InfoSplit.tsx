"use client";
/*
 * Contact_InfoSplit - Eyebrow + heading + label/value rows left, photo right.
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Contact _ InfoSplit".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Contact_InfoSplitProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  row1Label?: React.ReactNode; row1Value?: React.ReactNode;
  row2Label?: React.ReactNode; row2Value?: React.ReactNode;
  row3Label?: React.ReactNode; row3Value?: React.ReactNode;
  row4Label?: React.ReactNode; row4Value?: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}

export const Contact_InfoSplit = React.forwardRef<HTMLDivElement, Contact_InfoSplitProps>(function Contact_InfoSplit(
  { eyebrow, heading, row1Label, row1Value, row2Label, row2Value, row3Label, row3Value, row4Label, row4Value, media, className, ...otherProps },
  ref
) {
  const rows = [[row1Label, row1Value], [row2Label, row2Value], [row3Label, row3Value], [row4Label, row4Value]];
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center bg-surface-page border-t border-solid border-border-subtle", className)} ref={ref} {...otherProps}>
      <div className="grid w-full max-w-[1200px] grid-cols-2 items-center gap-16 px-6 py-24 mobile:grid-cols-1 mobile:gap-8 mobile:px-4 mobile:py-16">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {eyebrow ? <span className="text-web-eyebrow font-web-eyebrow text-text-muted uppercase">{eyebrow}</span> : null}
            {heading ? <span className="text-web-heading-2 font-web-heading-2 text-text-primary mobile:text-web-heading-3 mobile:font-web-heading-3">{heading}</span> : null}
          </div>
          <div className="flex flex-col">
            {rows.map(([label, value], index) => (
              <div key={index} className="flex items-center justify-between gap-6 border-t border-solid border-border-subtle py-4 first:border-t-0">
                <span className="text-web-small font-web-small text-text-muted">{label}</span>
                <span className="text-web-body font-web-body text-text-primary text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-col overflow-hidden rounded-corner-md">{media}</div>
      </div>
    </div>
  );
});
