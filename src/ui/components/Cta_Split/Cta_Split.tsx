"use client";
/*
 * Documentation:
 * CTA _ Split — https://app.subframe.com/99ed207f78ce/library?component=CTA+_+Split_ba33969d-5f62-4cad-a831-ed9883140808
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Primitives _ Form Field — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Form+Field_7b26c4f5-cec3-4066-9f2b-a0eee4d21baf
 */

import React from "react";
import * as SubframeUtils from "../../utils";
import { Primitives_Button } from "../Primitives_Button";
import { Primitives_FormField } from "../Primitives_FormField";

export interface Cta_SplitRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  heading?: React.ReactNode;
  description?: React.ReactNode;
  fieldLabel?: React.ReactNode;
  placeholder?: React.ReactNode;
  buttonLabel?: React.ReactNode;
  fieldValue?: React.ReactNode;
  className?: string;
}

const Cta_SplitRoot = React.forwardRef<HTMLDivElement, Cta_SplitRootProps>(
  function Cta_SplitRoot(
    {
      heading,
      description,
      fieldLabel,
      placeholder,
      buttonLabel,
      fieldValue,
      className,
      ...otherProps
    }: Cta_SplitRootProps,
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
          <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 mobile:shrink mobile:grow-0 mobile:basis-auto">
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
          </div>
          <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 mobile:shrink mobile:grow-0 mobile:basis-auto">
            <Primitives_FormField label={fieldLabel} helpText="">
              <Primitives_FormField.Input
                type="text"
                placeholder={placeholder}
                value={fieldValue}
              />
            </Primitives_FormField>
            <Primitives_Button
              className="h-12 w-full flex-none self-stretch"
              variant="primary"
              size="large"
            >
              {buttonLabel}
            </Primitives_Button>
          </div>
        </div>
      </div>
    );
  }
);

export const Cta_Split = Cta_SplitRoot;
