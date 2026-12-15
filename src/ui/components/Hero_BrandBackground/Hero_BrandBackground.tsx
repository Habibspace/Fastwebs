"use client";
/*
 * Documentation:
 * Hero _ Brand Background — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Brand+Background_18a718d1-c0b6-4f5b-811d-5246a56b70c3
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Hero_BrandBackgroundRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}

const Hero_BrandBackgroundRoot = React.forwardRef<
  HTMLDivElement,
  Hero_BrandBackgroundRootProps
>(function Hero_BrandBackgroundRoot(
  {
    eyebrow,
    heading,
    description,
    actions,
    media,
    className,
    ...otherProps
  }: Hero_BrandBackgroundRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-center bg-surface-inverse",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full max-w-[1200px] items-center gap-12 px-6 py-24 mobile:flex-col mobile:gap-8 mobile:px-4 mobile:py-16 mobile:items-stretch">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-6 mobile:shrink mobile:grow-0 mobile:basis-auto">
          {eyebrow ? (
            <span className="text-web-eyebrow font-web-eyebrow text-text-inverse uppercase">
              {eyebrow}
            </span>
          ) : null}
          {heading ? (
            <span className="text-web-display-l font-web-display-l text-text-inverse mobile:text-web-heading-1 mobile:font-web-heading-1">
              {heading}
            </span>
          ) : null}
          {description ? (
            <span className="text-web-lead font-web-lead text-text-inverse mobile:text-web-body-large mobile:font-web-body-large">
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

export const Hero_BrandBackground = Hero_BrandBackgroundRoot;
