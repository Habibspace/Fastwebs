"use client";
/*
 * Documentation:
 * CTA _ Centered Card — https://app.subframe.com/99ed207f78ce/library?component=CTA+_+Centered+Card_3a1756f0-fc24-4e83-b392-e9756748372b
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Cta_CenteredCardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  heading?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const Cta_CenteredCardRoot = React.forwardRef<
  HTMLDivElement,
  Cta_CenteredCardRootProps
>(function Cta_CenteredCardRoot(
  {
    heading,
    description,
    actions,
    className,
    ...otherProps
  }: Cta_CenteredCardRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-center bg-surface-page",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full max-w-[1200px] flex-col items-center px-6 py-24 mobile:px-4 mobile:py-16">
        <div className="flex w-full flex-col items-center gap-6 rounded-corner-xl border border-solid border-transparent bg-surface-inverse px-16 py-16 dark:border-border-subtle mobile:px-8 mobile:py-8">
          {heading ? (
            <span className="max-w-[720px] text-web-heading-2 font-web-heading-2 text-text-inverse text-center mobile:text-web-heading-3 mobile:font-web-heading-3">
              {heading}
            </span>
          ) : null}
          {description ? (
            <span className="max-w-[640px] text-web-lead font-web-lead text-text-inverse text-center mobile:text-web-body-large mobile:font-web-body-large">
              {description}
            </span>
          ) : null}
          {actions ? (
            <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-2 mobile:flex-col mobile:flex-nowrap mobile:items-stretch">
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
});

export const Cta_CenteredCard = Cta_CenteredCardRoot;
