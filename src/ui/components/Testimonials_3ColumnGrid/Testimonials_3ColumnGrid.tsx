"use client";
/*
 * Documentation:
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 * Testimonials _ 3-Column Grid — https://app.subframe.com/99ed207f78ce/library?component=Testimonials+_+3-Column+Grid_012964c9-8b71-48d5-b83a-cb6d15ce0860
 */

import React from "react";
import { FeatherStar } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Primitives_Card } from "../Primitives_Card";

export interface Testimonials_3ColumnGridRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  review1Quote?: React.ReactNode;
  review1Author?: React.ReactNode;
  review1Role?: React.ReactNode;
  review2Quote?: React.ReactNode;
  review2Author?: React.ReactNode;
  review2Role?: React.ReactNode;
  review3Quote?: React.ReactNode;
  review3Author?: React.ReactNode;
  review3Role?: React.ReactNode;
  starIcon?: React.ReactNode;
  review1Rating?: "5" | "4" | "3" | "2" | "1";
  review2Rating?: "5" | "4" | "3" | "2" | "1";
  review3Rating?: "5" | "4" | "3" | "2" | "1";
  className?: string;
}

const Testimonials_3ColumnGridRoot = React.forwardRef<
  HTMLDivElement,
  Testimonials_3ColumnGridRootProps
>(function Testimonials_3ColumnGridRoot(
  {
    eyebrow,
    heading,
    description,
    review1Quote,
    review1Author,
    review1Role,
    review2Quote,
    review2Author,
    review2Role,
    review3Quote,
    review3Author,
    review3Role,
    starIcon = <FeatherStar />,
    review1Rating = "5",
    review2Rating = "5",
    review3Rating = "5",
    className,
    ...otherProps
  }: Testimonials_3ColumnGridRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/012964c9 flex w-full flex-col items-center bg-surface-page",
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
        <div className="flex w-full gap-6 items-stretch mobile:flex-col mobile:gap-4">
          <div className="flex grow shrink-0 basis-0 items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_Card
              className="h-auto grow shrink-0 basis-0 self-stretch"
              variant="surface-subtle"
              density="spacious"
              bordered={true}
            >
              <div className="flex w-full flex-col items-start gap-5">
                <div className="flex items-center gap-1">
                  {starIcon ? (
                    <SubframeCore.IconWrapper className="text-web-body-large font-web-body-large text-text-link">
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        { hidden: review1Rating === "1" }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review1Rating === "1" || review1Rating === "2",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review1Rating === "1" ||
                            review1Rating === "2" ||
                            review1Rating === "3",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review1Rating === "1" ||
                            review1Rating === "2" ||
                            review1Rating === "3" ||
                            review1Rating === "4",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                </div>
                {review1Quote ? (
                  <span className="text-web-body-large font-web-body-large text-text-primary">
                    {review1Quote}
                  </span>
                ) : null}
                <div className="flex flex-col items-start">
                  {review1Author ? (
                    <span className="text-web-body font-web-body text-text-primary">
                      {review1Author}
                    </span>
                  ) : null}
                  {review1Role ? (
                    <span className="text-web-small font-web-small text-text-muted">
                      {review1Role}
                    </span>
                  ) : null}
                </div>
              </div>
            </Primitives_Card>
          </div>
          <div className="flex grow shrink-0 basis-0 items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_Card
              className="h-auto grow shrink-0 basis-0 self-stretch"
              variant="surface-subtle"
              density="spacious"
              bordered={true}
            >
              <div className="flex w-full flex-col items-start gap-5">
                <div className="flex items-center gap-1">
                  {starIcon ? (
                    <SubframeCore.IconWrapper className="text-web-body-large font-web-body-large text-text-link">
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        { hidden: review2Rating === "1" }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review2Rating === "1" || review2Rating === "2",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review2Rating === "1" ||
                            review2Rating === "2" ||
                            review2Rating === "3",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review2Rating === "1" ||
                            review2Rating === "2" ||
                            review2Rating === "3" ||
                            review2Rating === "4",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                </div>
                {review2Quote ? (
                  <span className="text-web-body-large font-web-body-large text-text-primary">
                    {review2Quote}
                  </span>
                ) : null}
                <div className="flex flex-col items-start">
                  {review2Author ? (
                    <span className="text-web-body font-web-body text-text-primary">
                      {review2Author}
                    </span>
                  ) : null}
                  {review2Role ? (
                    <span className="text-web-small font-web-small text-text-muted">
                      {review2Role}
                    </span>
                  ) : null}
                </div>
              </div>
            </Primitives_Card>
          </div>
          <div className="flex grow shrink-0 basis-0 items-start mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_Card
              className="h-auto grow shrink-0 basis-0 self-stretch"
              variant="surface-subtle"
              density="spacious"
              bordered={true}
            >
              <div className="flex w-full flex-col items-start gap-5">
                <div className="flex items-center gap-1">
                  {starIcon ? (
                    <SubframeCore.IconWrapper className="text-web-body-large font-web-body-large text-text-link">
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        { hidden: review3Rating === "1" }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review3Rating === "1" || review3Rating === "2",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review3Rating === "1" ||
                            review3Rating === "2" ||
                            review3Rating === "3",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                  {starIcon ? (
                    <SubframeCore.IconWrapper
                      className={SubframeUtils.twClassNames(
                        "text-web-body-large font-web-body-large text-text-link",
                        {
                          hidden:
                            review3Rating === "1" ||
                            review3Rating === "2" ||
                            review3Rating === "3" ||
                            review3Rating === "4",
                        }
                      )}
                    >
                      {starIcon}
                    </SubframeCore.IconWrapper>
                  ) : null}
                </div>
                {review3Quote ? (
                  <span className="text-web-body-large font-web-body-large text-text-primary">
                    {review3Quote}
                  </span>
                ) : null}
                <div className="flex flex-col items-start">
                  {review3Author ? (
                    <span className="text-web-body font-web-body text-text-primary">
                      {review3Author}
                    </span>
                  ) : null}
                  {review3Role ? (
                    <span className="text-web-small font-web-small text-text-muted">
                      {review3Role}
                    </span>
                  ) : null}
                </div>
              </div>
            </Primitives_Card>
          </div>
        </div>
      </div>
    </div>
  );
});

export const Testimonials_3ColumnGrid = Testimonials_3ColumnGridRoot;
