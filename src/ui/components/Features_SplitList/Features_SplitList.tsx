"use client";
/*
 * Documentation:
 * Features _ Split List — https://app.subframe.com/99ed207f78ce/library?component=Features+_+Split+List_53ba208e-78ed-480d-89e2-155682a37c46
 */

import React from "react";
import { FeatherCheck } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Features_SplitListRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  item1?: React.ReactNode;
  item2?: React.ReactNode;
  item3?: React.ReactNode;
  item4?: React.ReactNode;
  media?: React.ReactNode;
  itemIcon?: React.ReactNode;
  className?: string;
}

const Features_SplitListRoot = React.forwardRef<
  HTMLDivElement,
  Features_SplitListRootProps
>(function Features_SplitListRoot(
  {
    eyebrow,
    heading,
    description,
    item1,
    item2,
    item3,
    item4,
    media,
    itemIcon = <FeatherCheck />,
    className,
    ...otherProps
  }: Features_SplitListRootProps,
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
        {media ? (
          <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            {media}
          </div>
        ) : null}
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-6 mobile:shrink mobile:grow-0 mobile:basis-auto">
          {eyebrow ? (
            <span className="text-web-eyebrow font-web-eyebrow text-text-link uppercase">
              {eyebrow}
            </span>
          ) : null}
          {heading ? (
            <span className="text-web-heading-2 font-web-heading-2 text-text-primary mobile:text-web-heading-3 mobile:font-web-heading-3">
              {heading}
            </span>
          ) : null}
          {description ? (
            <span className="text-web-lead font-web-lead text-text-secondary mobile:text-web-body-large mobile:font-web-body-large">
              {description}
            </span>
          ) : null}
          <div className="flex w-full flex-col items-start gap-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-brand-subtle">
                {itemIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {itemIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {item1 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {item1}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-brand-subtle">
                {itemIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {itemIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {item2 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {item2}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-brand-subtle">
                {itemIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {itemIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {item3 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {item3}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-brand-subtle">
                {itemIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {itemIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {item4 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {item4}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export const Features_SplitList = Features_SplitListRoot;
