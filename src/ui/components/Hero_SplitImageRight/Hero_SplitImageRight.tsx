"use client";
/*
 * Documentation:
 * Hero _ Split Image Right — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Split+Image+Right_3ede8d2c-5c29-4c53-81c2-bbe02f330c7c
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Hero_SplitImageRightRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}

const Hero_SplitImageRightRoot = React.forwardRef<
  HTMLDivElement,
  Hero_SplitImageRightRootProps
>(function Hero_SplitImageRightRoot(
  {
    eyebrow,
    heading,
    description,
    actions,
    media,
    className,
    ...otherProps
  }: Hero_SplitImageRightRootProps,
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
      <div className="flex w-full max-w-[1200px] items-center gap-12 px-6 py-24 mobile:flex-col mobile:gap-8 mobile:px-4 mobile:py-16 mobile:items-stretch">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-6 mobile:shrink mobile:grow-0 mobile:basis-auto">
          {eyebrow ? (
            <span className="text-web-eyebrow font-web-eyebrow text-text-link uppercase">
              {eyebrow}
            </span>
          ) : null}
          {heading ? (
            <span className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
              {heading}
            </span>
          ) : null}
          {description ? (
            <span className="text-web-lead font-web-lead text-text-secondary mobile:text-web-body-large mobile:font-web-body-large">
              {description}
            </span>
          ) : null}
          {actions ? (
            <div className="flex w-full flex-wrap items-center gap-3 pt-4 mobile:flex-col mobile:flex-nowrap mobile:items-stretch">
              {actions}
            </div>
          ) : null}
        </div>
        {media ? (
          <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            {media}
          </div>
        ) : null}
      </div>
    </div>
  );
});

export const Hero_SplitImageRight = Hero_SplitImageRightRoot;
