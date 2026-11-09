"use client";
/*
 * Documentation:
 * Header _ Simple — https://app.subframe.com/99ed207f78ce/library?component=Header+_+Simple_85ffe860-3c77-44b5-b652-a9b7984c176f
 */

import React from "react";
import { FeatherMenu } from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Header_SimpleRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  logo?: React.ReactNode;
  link1?: React.ReactNode;
  link2?: React.ReactNode;
  link3?: React.ReactNode;
  link4?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const Header_SimpleRoot = React.forwardRef<
  HTMLDivElement,
  Header_SimpleRootProps
>(function Header_SimpleRoot(
  {
    logo,
    link1,
    link2,
    link3,
    link4,
    action,
    className,
    ...otherProps
  }: Header_SimpleRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-center border-b border-solid border-border-subtle bg-surface-page",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full max-w-[1200px] items-center justify-between px-6 py-4 gap-6 mobile:px-4">
        {logo ? <div className="flex items-center">{logo}</div> : null}
        <div className="flex items-center gap-8 mobile:hidden">
          {link1 ? (
            <span className="text-web-body font-web-body text-text-secondary">
              {link1}
            </span>
          ) : null}
          {link2 ? (
            <span className="text-web-body font-web-body text-text-secondary">
              {link2}
            </span>
          ) : null}
          {link3 ? (
            <span className="text-web-body font-web-body text-text-secondary">
              {link3}
            </span>
          ) : null}
          {link4 ? (
            <span className="text-web-body font-web-body text-text-secondary">
              {link4}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          {action ? <div className="flex items-center">{action}</div> : null}
          <div className="hidden h-11 w-11 flex-none items-center justify-center rounded-lg border border-solid border-border-strong mobile:flex">
            <FeatherMenu className="text-web-body-large font-web-body-large text-text-primary" />
          </div>
        </div>
      </div>
    </div>
  );
});

export const Header_Simple = Header_SimpleRoot;
