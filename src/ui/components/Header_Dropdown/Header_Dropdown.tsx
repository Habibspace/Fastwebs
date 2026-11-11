"use client";
/*
 * Documentation:
 * Header _ Dropdown — https://app.subframe.com/99ed207f78ce/library?component=Header+_+Dropdown_c4ffd209-66d6-448c-a691-558d8a00943c
 */

import React from "react";
import { FeatherChevronDown } from "@subframe/core";
import { FeatherMenu } from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Header_DropdownRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  logo?: React.ReactNode;
  link1?: React.ReactNode;
  link2?: React.ReactNode;
  link3?: React.ReactNode;
  link4?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const Header_DropdownRoot = React.forwardRef<
  HTMLDivElement,
  Header_DropdownRootProps
>(function Header_DropdownRoot(
  {
    logo,
    link1,
    link2,
    link3,
    link4,
    action,
    className,
    ...otherProps
  }: Header_DropdownRootProps,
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
        {logo ? (
          <div className="flex items-center whitespace-nowrap">{logo}</div>
        ) : null}
        <div className="flex items-center gap-6 whitespace-nowrap mobile:hidden">
          <div className="flex items-center gap-1">
            {link1 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {link1}
              </span>
            ) : null}
            <FeatherChevronDown className="text-web-body font-web-body text-text-secondary" />
          </div>
          <div className="flex items-center gap-1">
            {link2 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {link2}
              </span>
            ) : null}
            <FeatherChevronDown className="text-web-body font-web-body text-text-secondary" />
          </div>
          <div className="flex items-center gap-1">
            {link3 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {link3}
              </span>
            ) : null}
            <FeatherChevronDown className="text-web-body font-web-body text-text-secondary" />
          </div>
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

export const Header_Dropdown = Header_DropdownRoot;
