"use client";
/*
 * Documentation:
 * Testimonials _ Single Highlight — https://app.subframe.com/99ed207f78ce/library?component=Testimonials+_+Single+Highlight_6bd016cb-ff94-4704-9e6d-a3b5ffa22bdc
 */

import React from "react";
import { FeatherStar } from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Testimonials_SingleHighlightRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  quote?: React.ReactNode;
  authorName?: React.ReactNode;
  authorRole?: React.ReactNode;
  avatar?: React.ReactNode;
  className?: string;
}

const Testimonials_SingleHighlightRoot = React.forwardRef<
  HTMLDivElement,
  Testimonials_SingleHighlightRootProps
>(function Testimonials_SingleHighlightRoot(
  {
    quote,
    authorName,
    authorRole,
    avatar,
    className,
    ...otherProps
  }: Testimonials_SingleHighlightRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-center bg-surface-subtle",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full max-w-[880px] flex-col items-center gap-8 px-6 py-24 mobile:gap-6 mobile:px-4 mobile:py-16">
        <div className="flex items-center gap-1">
          <FeatherStar className="text-web-body-large font-web-body-large text-text-link" />
          <FeatherStar className="text-web-body-large font-web-body-large text-text-link" />
          <FeatherStar className="text-web-body-large font-web-body-large text-text-link" />
          <FeatherStar className="text-web-body-large font-web-body-large text-text-link" />
          <FeatherStar className="text-web-body-large font-web-body-large text-text-link" />
        </div>
        {quote ? (
          <span className="text-web-heading-3 font-web-heading-3 text-text-primary text-center mobile:text-web-heading-4 mobile:font-web-heading-4">
            {quote}
          </span>
        ) : null}
        <div className="flex flex-col items-center gap-3">
          {avatar ? (
            <div className="flex items-center justify-center">{avatar}</div>
          ) : null}
          <div className="flex flex-col items-center">
            {authorName ? (
              <span className="text-web-body font-web-body text-text-primary text-center">
                {authorName}
              </span>
            ) : null}
            {authorRole ? (
              <span className="text-web-small font-web-small text-text-muted text-center">
                {authorRole}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});

export const Testimonials_SingleHighlight = Testimonials_SingleHighlightRoot;
