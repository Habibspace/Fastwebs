"use client";
/*
 * Documentation:
 * Hero _ Centered — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Centered_bc7ab39e-f261-4130-9739-8e6cca6e7e47
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Hero_CenteredRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const Hero_CenteredRoot = React.forwardRef<
  HTMLDivElement,
  Hero_CenteredRootProps
>(function Hero_CenteredRoot(
  {
    eyebrow,
    heading,
    description,
    actions,
    className,
    ...otherProps
  }: Hero_CenteredRootProps,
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
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-6 px-6 py-24 mobile:px-4 mobile:py-16">
        {eyebrow ? (
          <span className="text-web-eyebrow font-web-eyebrow text-text-link text-center uppercase">
            {eyebrow}
          </span>
        ) : null}
        {heading ? (
          <span className="max-w-[880px] text-web-heading-1 font-web-heading-1 text-text-primary text-center mobile:text-web-heading-2 mobile:font-web-heading-2">
            {heading}
          </span>
        ) : null}
        {description ? (
          <span className="max-w-[720px] text-web-lead font-web-lead text-text-secondary text-center mobile:text-web-body-large mobile:font-web-body-large">
            {description}
          </span>
        ) : null}
        {actions ? (
          <div className="flex w-full flex-wrap items-center justify-center gap-3 pt-4 mobile:flex-col mobile:flex-nowrap mobile:items-stretch">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
});

export const Hero_Centered = Hero_CenteredRoot;
