"use client";
/*
 * Testimonials_QuoteCards - Three bordered quote cards with a large opening quote mark (no star row).
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Testimonials _ QuoteCards".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Testimonials_QuoteCardsProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  review1Quote?: React.ReactNode; review1Author?: React.ReactNode; review1Role?: React.ReactNode;
  review2Quote?: React.ReactNode; review2Author?: React.ReactNode; review2Role?: React.ReactNode;
  review3Quote?: React.ReactNode; review3Author?: React.ReactNode; review3Role?: React.ReactNode;
  className?: string;
}

export const Testimonials_QuoteCards = React.forwardRef<HTMLDivElement, Testimonials_QuoteCardsProps>(function Testimonials_QuoteCards(
  { eyebrow, heading, review1Quote, review1Author, review1Role, review2Quote, review2Author, review2Role, review3Quote, review3Author, review3Role, className, ...otherProps },
  ref
) {
  const reviews = [
    [review1Quote, review1Author, review1Role],
    [review2Quote, review2Author, review2Role],
    [review3Quote, review3Author, review3Role],
  ];
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center bg-surface-page", className)} ref={ref} {...otherProps}>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-12 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
        <div className="flex w-full max-w-[720px] flex-col items-center gap-4">
          {eyebrow ? <span className="text-web-eyebrow font-web-eyebrow text-text-muted text-center uppercase">{eyebrow}</span> : null}
          {heading ? <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">{heading}</span> : null}
        </div>
        <div className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1">
          {reviews.map(([quote, author, role], index) => (
            <div key={index} className="flex flex-col items-start gap-4 rounded-corner-md border border-solid border-border-subtle p-6">
              <span aria-hidden className="text-[56px] leading-none text-text-muted">{"\u201C"}</span>
              <span className="text-web-body font-web-body text-text-secondary">{quote}</span>
              <div className="flex flex-col pt-2">
                <span className="text-web-small font-web-small text-text-primary font-semibold">{author}</span>
                <span className="text-web-small font-web-small text-text-muted">{role}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
