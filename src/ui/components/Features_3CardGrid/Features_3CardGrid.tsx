"use client";
/*
 * Documentation:
 * Features _ 3-Card Grid — https://app.subframe.com/99ed207f78ce/library?component=Features+_+3-Card+Grid_c816d592-57f3-4d2a-bc0b-b1d7d2312dd6
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import { FeatherClock } from "@subframe/core";
import { FeatherHeart } from "@subframe/core";
import { FeatherShieldCheck } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Primitives_Card } from "../Primitives_Card";

export interface Features_3CardGridRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  card1Icon?: React.ReactNode;
  card1Title?: React.ReactNode;
  card1Body?: React.ReactNode;
  card2Icon?: React.ReactNode;
  card2Title?: React.ReactNode;
  card2Body?: React.ReactNode;
  card3Icon?: React.ReactNode;
  card3Title?: React.ReactNode;
  card3Body?: React.ReactNode;
  className?: string;
}

const Features_3CardGridRoot = React.forwardRef<
  HTMLDivElement,
  Features_3CardGridRootProps
>(function Features_3CardGridRoot(
  {
    eyebrow,
    heading,
    description,
    card1Icon = <FeatherShieldCheck />,
    card1Title,
    card1Body,
    card2Icon = <FeatherClock />,
    card2Title,
    card2Body,
    card3Icon = <FeatherHeart />,
    card3Title,
    card3Body,
    className,
    ...otherProps
  }: Features_3CardGridRootProps,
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
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-12 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
        <div className="flex w-full max-w-[720px] flex-col items-center gap-4">
          {eyebrow ? (
            <span className="text-web-eyebrow font-web-eyebrow text-text-link text-center uppercase">
              {eyebrow}
            </span>
          ) : null}
          {heading ? (
            <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">
              {heading}
            </span>
          ) : null}
          {description ? (
            <span className="text-web-lead font-web-lead text-text-secondary text-center mobile:text-web-body-large mobile:font-web-body-large">
              {description}
            </span>
          ) : null}
        </div>
        <div className="flex w-full gap-6 items-stretch mobile:flex-col">
          <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_Card
              className="w-full grow shrink-0 basis-0"
              variant="surface-subtle"
              density="spacious"
              bordered={true}
            >
              <div className="flex w-full flex-col items-start gap-4">
                <div className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-surface-brand-subtle">
                  {card1Icon ? (
                    <SubframeCore.IconWrapper className="text-web-heading-4 font-web-heading-4 text-text-link">
                      {card1Icon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                </div>
                {card1Title ? (
                  <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                    {card1Title}
                  </span>
                ) : null}
                {card1Body ? (
                  <span className="text-web-body font-web-body text-text-secondary">
                    {card1Body}
                  </span>
                ) : null}
              </div>
            </Primitives_Card>
          </div>
          <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_Card
              className="w-full grow shrink-0 basis-0"
              variant="surface-subtle"
              density="spacious"
              bordered={true}
            >
              <div className="flex w-full flex-col items-start gap-4">
                <div className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-surface-brand-subtle">
                  {card2Icon ? (
                    <SubframeCore.IconWrapper className="text-web-heading-4 font-web-heading-4 text-text-link">
                      {card2Icon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                </div>
                {card2Title ? (
                  <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                    {card2Title}
                  </span>
                ) : null}
                {card2Body ? (
                  <span className="text-web-body font-web-body text-text-secondary">
                    {card2Body}
                  </span>
                ) : null}
              </div>
            </Primitives_Card>
          </div>
          <div className="flex grow shrink-0 basis-0 flex-col items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_Card
              className="w-full grow shrink-0 basis-0"
              variant="surface-subtle"
              density="spacious"
              bordered={true}
            >
              <div className="flex w-full flex-col items-start gap-4">
                <div className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-surface-brand-subtle">
                  {card3Icon ? (
                    <SubframeCore.IconWrapper className="text-web-heading-4 font-web-heading-4 text-text-link">
                      {card3Icon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                </div>
                {card3Title ? (
                  <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                    {card3Title}
                  </span>
                ) : null}
                {card3Body ? (
                  <span className="text-web-body font-web-body text-text-secondary">
                    {card3Body}
                  </span>
                ) : null}
              </div>
            </Primitives_Card>
          </div>
        </div>
      </div>
    </div>
  );
});

export const Features_3CardGrid = Features_3CardGridRoot;
