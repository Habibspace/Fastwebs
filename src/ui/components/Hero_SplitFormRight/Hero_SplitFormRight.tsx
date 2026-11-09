"use client";
/*
 * Documentation:
 * Hero _ Split Form Right — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Split+Form+Right_c53b1d0d-0591-4daa-a14c-d8f2dd50eda7
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 * Primitives _ Form Field — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Form+Field_7b26c4f5-cec3-4066-9f2b-a0eee4d21baf
 */

import React from "react";
import { FeatherCheck } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Primitives_Button } from "../Primitives_Button";
import { Primitives_Card } from "../Primitives_Card";
import { Primitives_FormField } from "../Primitives_FormField";

export interface Hero_SplitFormRightRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  description?: React.ReactNode;
  highlight1?: React.ReactNode;
  highlight2?: React.ReactNode;
  highlight3?: React.ReactNode;
  formTitle?: React.ReactNode;
  field1Label?: React.ReactNode;
  field1Placeholder?: React.ReactNode;
  field2Label?: React.ReactNode;
  field2Placeholder?: React.ReactNode;
  field3Label?: React.ReactNode;
  field3Placeholder?: React.ReactNode;
  submitLabel?: React.ReactNode;
  highlightIcon?: React.ReactNode;
  field1Value?: React.ReactNode;
  field2Value?: React.ReactNode;
  field3Value?: React.ReactNode;
  className?: string;
}

const Hero_SplitFormRightRoot = React.forwardRef<
  HTMLDivElement,
  Hero_SplitFormRightRootProps
>(function Hero_SplitFormRightRoot(
  {
    eyebrow,
    heading,
    description,
    highlight1,
    highlight2,
    highlight3,
    formTitle,
    field1Label,
    field1Placeholder,
    field2Label,
    field2Placeholder,
    field3Label,
    field3Placeholder,
    submitLabel,
    highlightIcon = <FeatherCheck />,
    field1Value,
    field2Value,
    field3Value,
    className,
    ...otherProps
  }: Hero_SplitFormRightRootProps,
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
      <div className="flex w-full max-w-[1200px] items-center gap-12 px-6 py-24 mobile:flex-col mobile:gap-8 mobile:px-4 mobile:py-16 mobile:items-stretch">
        <div className="flex flex-col items-start gap-6 grow-[7] shrink-0 basis-0 mobile:w-full mobile:flex-none mobile:shrink mobile:grow-0 mobile:basis-auto">
          {eyebrow ? (
            <span className="text-web-eyebrow font-web-eyebrow text-text-link uppercase">
              {eyebrow}
            </span>
          ) : null}
          {heading ? (
            <span className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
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
                {highlightIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {highlightIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {highlight1 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {highlight1}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-brand-subtle">
                {highlightIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {highlightIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {highlight2 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {highlight2}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-brand-subtle">
                {highlightIcon ? (
                  <SubframeCore.IconWrapper className="text-web-small font-web-small text-text-link">
                    {highlightIcon}
                  </SubframeCore.IconWrapper>
                ) : null}
              </div>
              {highlight3 ? (
                <span className="text-web-body-large font-web-body-large text-text-primary">
                  {highlight3}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start grow-[5] shrink-0 basis-0 mobile:w-full mobile:flex-none mobile:shrink mobile:grow-0 mobile:basis-auto">
          <Primitives_Card
            variant="surface-raised"
            density="spacious"
            bordered={true}
          >
            <div className="flex w-full flex-col items-start gap-5">
              {formTitle ? (
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  {formTitle}
                </span>
              ) : null}
              <Primitives_FormField label={field1Label} helpText="">
                <Primitives_FormField.Input
                  placeholder={field1Placeholder}
                  value={field1Value}
                />
              </Primitives_FormField>
              <Primitives_FormField label={field2Label} helpText="">
                <Primitives_FormField.Input
                  type="email"
                  placeholder={field2Placeholder}
                  value={field2Value}
                />
              </Primitives_FormField>
              <Primitives_FormField label={field3Label} helpText="">
                <Primitives_FormField.Input
                  type="tel"
                  placeholder={field3Placeholder}
                  value={field3Value}
                />
              </Primitives_FormField>
              <Primitives_Button
                className="h-12 w-full flex-none self-stretch"
                variant="primary"
                size="large"
              >
                {submitLabel}
              </Primitives_Button>
            </div>
          </Primitives_Card>
        </div>
      </div>
    </div>
  );
});

export const Hero_SplitFormRight = Hero_SplitFormRightRoot;
