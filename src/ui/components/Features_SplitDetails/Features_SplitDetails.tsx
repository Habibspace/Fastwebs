"use client";
/*
 * Features_SplitDetails - Photo left, eyebrow + heading + three detail points right.
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Features _ SplitDetails".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Features_SplitDetailsProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  item1Title?: React.ReactNode; item1Body?: React.ReactNode;
  item2Title?: React.ReactNode; item2Body?: React.ReactNode;
  item3Title?: React.ReactNode; item3Body?: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}

export const Features_SplitDetails = React.forwardRef<HTMLDivElement, Features_SplitDetailsProps>(function Features_SplitDetails(
  { eyebrow, heading, item1Title, item1Body, item2Title, item2Body, item3Title, item3Body, media, className, ...otherProps },
  ref
) {
  const items = [[item1Title, item1Body], [item2Title, item2Body], [item3Title, item3Body]];
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center bg-surface-page", className)} ref={ref} {...otherProps}>
      <div className="grid w-full max-w-[1200px] grid-cols-2 items-center gap-16 px-6 py-24 mobile:grid-cols-1 mobile:gap-8 mobile:px-4 mobile:py-16">
        <div className="flex w-full flex-col overflow-hidden rounded-corner-md">{media}</div>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {eyebrow ? <span className="text-web-eyebrow font-web-eyebrow text-text-muted uppercase">{eyebrow}</span> : null}
            {heading ? <span className="text-web-heading-2 font-web-heading-2 text-text-primary mobile:text-web-heading-3 mobile:font-web-heading-3">{heading}</span> : null}
          </div>
          {items.map(([title, body], index) => (
            <div key={index} className="flex flex-col gap-1 border-l-2 border-solid border-border-subtle pl-4">
              <span className="text-web-body font-web-body text-text-primary font-semibold">{title}</span>
              <span className="text-web-small font-web-small text-text-secondary">{body}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
