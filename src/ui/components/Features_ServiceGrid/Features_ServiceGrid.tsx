"use client";
/*
 * Features_ServiceGrid - Centered heading over a 3x2 grid of bordered service cards with link.
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Features _ ServiceGrid".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Features_ServiceGridProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  card1Title?: React.ReactNode; card1Body?: React.ReactNode;
  card2Title?: React.ReactNode; card2Body?: React.ReactNode;
  card3Title?: React.ReactNode; card3Body?: React.ReactNode;
  card4Title?: React.ReactNode; card4Body?: React.ReactNode;
  card5Title?: React.ReactNode; card5Body?: React.ReactNode;
  card6Title?: React.ReactNode; card6Body?: React.ReactNode;
  /** Shown under every card (e.g. "Learn more"). Hidden when empty. */
  linkLabel?: React.ReactNode;
  className?: string;
}

export const Features_ServiceGrid = React.forwardRef<HTMLDivElement, Features_ServiceGridProps>(function Features_ServiceGrid(
  { eyebrow, heading, card1Title, card1Body, card2Title, card2Body, card3Title, card3Body, card4Title, card4Body, card5Title, card5Body, card6Title, card6Body, linkLabel, className, ...otherProps },
  ref
) {
  const cards = [
    [card1Title, card1Body], [card2Title, card2Body], [card3Title, card3Body],
    [card4Title, card4Body], [card5Title, card5Body], [card6Title, card6Body],
  ];
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center bg-surface-page", className)} ref={ref} {...otherProps}>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-12 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
        <div className="flex w-full max-w-[720px] flex-col items-center gap-4">
          {eyebrow ? <span className="text-web-eyebrow font-web-eyebrow text-text-muted text-center uppercase">{eyebrow}</span> : null}
          {heading ? <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">{heading}</span> : null}
        </div>
        <div className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1 mobile:gap-4">
          {cards.map(([title, body], index) => (
            <div key={index} className="flex flex-col items-start gap-3 rounded-corner-md border border-solid border-border-subtle p-6">
              <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{title}</span>
              <span className="text-web-body font-web-body text-text-secondary">{body}</span>
              {linkLabel ? <span className="pt-1 text-web-small font-web-small text-text-link">{linkLabel}</span> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
