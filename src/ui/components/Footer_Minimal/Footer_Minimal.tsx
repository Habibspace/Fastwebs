"use client";
/*
 * Footer_Minimal - Brand + copyright left, plain text links right; no social icons.
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Footer _ Minimal".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Footer_MinimalProps extends React.HTMLAttributes<HTMLDivElement> {
  logo?: React.ReactNode;
  copyright?: React.ReactNode;
  link1?: React.ReactNode;
  link2?: React.ReactNode;
  link3?: React.ReactNode;
  className?: string;
}

export const Footer_Minimal = React.forwardRef<HTMLDivElement, Footer_MinimalProps>(function Footer_Minimal(
  { logo, copyright, link1, link2, link3, className, ...otherProps },
  ref
) {
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center border-t border-solid border-border-subtle bg-surface-page", className)} ref={ref} {...otherProps}>
      <div className="flex w-full max-w-[1200px] items-start justify-between gap-6 px-6 py-10 mobile:flex-col mobile:px-4 mobile:py-8">
        <div className="flex flex-col gap-2">
          {logo}
          {copyright ? <span className="text-web-small font-web-small text-text-muted">{copyright}</span> : null}
        </div>
        <div className="flex flex-wrap items-center gap-6">
          {[link1, link2, link3].map((link, index) => (link ? <span key={index} className="text-web-small font-web-small text-text-muted">{link}</span> : null))}
        </div>
      </div>
    </div>
  );
});
