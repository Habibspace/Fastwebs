"use client";
/*
 * Cta_Band - Full-width colored call-to-action band (edge to edge, not a card).
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Cta _ Band".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Cta_BandProps extends React.HTMLAttributes<HTMLDivElement> {
  heading?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const Cta_Band = React.forwardRef<HTMLDivElement, Cta_BandProps>(function Cta_Band(
  { heading, description, actions, className, ...otherProps },
  ref
) {
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center bg-surface-brand", className)} ref={ref} {...otherProps}>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-6 px-6 py-24 mobile:px-4 mobile:py-16">
        {heading ? <span className="max-w-[720px] text-web-heading-2 font-web-heading-2 text-text-inverse text-center mobile:text-web-heading-3 mobile:font-web-heading-3">{heading}</span> : null}
        {description ? <span className="max-w-[640px] text-web-lead font-web-lead text-text-inverse-secondary text-center mobile:text-web-body-large mobile:font-web-body-large">{description}</span> : null}
        {actions ? <div className="flex flex-wrap items-center justify-center gap-3 pt-2">{actions}</div> : null}
      </div>
    </div>
  );
});
