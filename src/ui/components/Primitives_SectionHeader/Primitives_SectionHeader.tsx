"use client";
/*
 * Documentation:
 * Primitives _ Section Header — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Section+Header_9a195d44-14c7-4c64-9b23-922437b6f609
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Primitives_SectionHeaderRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  layout?: "left" | "centered";
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const Primitives_SectionHeaderRoot = React.forwardRef<
  HTMLDivElement,
  Primitives_SectionHeaderRootProps
>(function Primitives_SectionHeaderRoot(
  {
    layout = "left",
    eyebrow,
    heading,
    description,
    actions,
    className,
    ...otherProps
  }: Primitives_SectionHeaderRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/9a195d44 flex w-full max-w-[720px] flex-col items-start gap-4",
        { "items-center": layout === "centered" },
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {eyebrow ? (
        <span
          className={SubframeUtils.twClassNames(
            "text-web-eyebrow font-web-eyebrow text-text-link uppercase",
            { "text-center": layout === "centered" }
          )}
        >
          {eyebrow}
        </span>
      ) : null}
      {heading ? (
        <span
          className={SubframeUtils.twClassNames(
            "text-web-heading-2 font-web-heading-2 text-text-primary",
            { "text-center": layout === "centered" }
          )}
        >
          {heading}
        </span>
      ) : null}
      {description ? (
        <span
          className={SubframeUtils.twClassNames(
            "text-web-lead font-web-lead text-text-secondary",
            { "text-center": layout === "centered" }
          )}
        >
          {description}
        </span>
      ) : null}
      {actions ? (
        <div
          className={SubframeUtils.twClassNames(
            "flex w-full flex-wrap items-center gap-3 pt-4",
            { "justify-center": layout === "centered" }
          )}
        >
          {actions}
        </div>
      ) : null}
    </div>
  );
});

export const Primitives_SectionHeader = Primitives_SectionHeaderRoot;
