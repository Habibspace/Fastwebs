"use client";
/*
 * Documentation:
 * Footer _ Simple — https://app.subframe.com/99ed207f78ce/library?component=Footer+_+Simple_a36c6869-7b6d-4cec-a65f-da43804b1b7b
 */

import React from "react";
import { FeatherFacebook } from "@subframe/core";
import { FeatherInstagram } from "@subframe/core";
import { FeatherLinkedin } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Footer_SimpleRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  logo?: React.ReactNode;
  link1?: React.ReactNode;
  link2?: React.ReactNode;
  link3?: React.ReactNode;
  link4?: React.ReactNode;
  social1Icon?: React.ReactNode;
  social2Icon?: React.ReactNode;
  social3Icon?: React.ReactNode;
  copyright?: React.ReactNode;
  className?: string;
}

const Footer_SimpleRoot = React.forwardRef<
  HTMLDivElement,
  Footer_SimpleRootProps
>(function Footer_SimpleRoot(
  {
    logo,
    link1,
    link2,
    link3,
    link4,
    social1Icon = <FeatherFacebook />,
    social2Icon = <FeatherInstagram />,
    social3Icon = <FeatherLinkedin />,
    copyright,
    className,
    ...otherProps
  }: Footer_SimpleRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-center border-t border-solid border-border-subtle bg-surface-page",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full max-w-[1200px] flex-col items-start gap-8 px-6 py-12 mobile:px-4 mobile:py-8">
        <div className="flex w-full items-center justify-between gap-6 mobile:flex-col mobile:items-start mobile:justify-start mobile:gap-6">
          {logo ? <div className="flex items-center">{logo}</div> : null}
          <div className="flex flex-wrap items-center gap-8 mobile:gap-x-6 mobile:gap-y-3">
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
          <div className="flex items-center gap-1">
            <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full cursor-pointer hover:bg-surface-muted">
              {social1Icon ? (
                <SubframeCore.IconWrapper className="text-web-body-large font-web-body-large text-text-secondary">
                  {social1Icon}
                </SubframeCore.IconWrapper>
              ) : null}
            </div>
            <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full cursor-pointer hover:bg-surface-muted">
              {social2Icon ? (
                <SubframeCore.IconWrapper className="text-web-body-large font-web-body-large text-text-secondary">
                  {social2Icon}
                </SubframeCore.IconWrapper>
              ) : null}
            </div>
            <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full cursor-pointer hover:bg-surface-muted">
              {social3Icon ? (
                <SubframeCore.IconWrapper className="text-web-body-large font-web-body-large text-text-secondary">
                  {social3Icon}
                </SubframeCore.IconWrapper>
              ) : null}
            </div>
          </div>
        </div>
        {copyright ? (
          <span className="text-web-small font-web-small text-text-muted">
            {copyright}
          </span>
        ) : null}
      </div>
    </div>
  );
});

export const Footer_Simple = Footer_SimpleRoot;
