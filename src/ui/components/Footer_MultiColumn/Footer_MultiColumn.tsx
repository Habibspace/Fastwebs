"use client";
/*
 * Documentation:
 * Footer _ Multi-Column — https://app.subframe.com/99ed207f78ce/library?component=Footer+_+Multi-Column_978a834c-19dc-4275-8d59-d07af254c76c
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Primitives _ Form Field — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Form+Field_7b26c4f5-cec3-4066-9f2b-a0eee4d21baf
 */

import React from "react";
import { FeatherMail } from "@subframe/core";
import { FeatherPhone } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Primitives_Button } from "../Primitives_Button";
import { Primitives_FormField } from "../Primitives_FormField";

export interface Footer_MultiColumnRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  logo?: React.ReactNode;
  description?: React.ReactNode;
  group1Title?: React.ReactNode;
  group1Link1?: React.ReactNode;
  group1Link2?: React.ReactNode;
  group1Link3?: React.ReactNode;
  group1Link4?: React.ReactNode;
  group2Title?: React.ReactNode;
  group2Link1?: React.ReactNode;
  group2Link2?: React.ReactNode;
  group2Link3?: React.ReactNode;
  group2Link4?: React.ReactNode;
  contactTitle?: React.ReactNode;
  contactEmail?: React.ReactNode;
  contactPhone?: React.ReactNode;
  newsletterLabel?: React.ReactNode;
  newsletterPlaceholder?: React.ReactNode;
  newsletterButton?: React.ReactNode;
  copyright?: React.ReactNode;
  legalLink1?: React.ReactNode;
  legalLink2?: React.ReactNode;
  contactEmailIcon?: React.ReactNode;
  contactPhoneIcon?: React.ReactNode;
  newsletterValue?: React.ReactNode;
  className?: string;
}

const Footer_MultiColumnRoot = React.forwardRef<
  HTMLDivElement,
  Footer_MultiColumnRootProps
>(function Footer_MultiColumnRoot(
  {
    logo,
    description,
    group1Title,
    group1Link1,
    group1Link2,
    group1Link3,
    group1Link4,
    group2Title,
    group2Link1,
    group2Link2,
    group2Link3,
    group2Link4,
    contactTitle,
    contactEmail,
    contactPhone,
    newsletterLabel,
    newsletterPlaceholder,
    newsletterButton,
    copyright,
    legalLink1,
    legalLink2,
    contactEmailIcon = <FeatherMail />,
    contactPhoneIcon = <FeatherPhone />,
    newsletterValue,
    className,
    ...otherProps
  }: Footer_MultiColumnRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-center border-t border-solid border-border-subtle bg-surface-subtle",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full max-w-[1200px] flex-col items-start gap-12 px-6 py-16 mobile:gap-10 mobile:px-4 mobile:py-12">
        <div className="flex w-full items-start gap-12 mobile:flex-col mobile:gap-10">
          <div className="flex flex-col items-start gap-4 grow-[2] shrink-0 basis-0 mobile:w-full mobile:flex-none mobile:shrink mobile:grow-0 mobile:basis-auto">
            {logo ? <div className="flex items-center">{logo}</div> : null}
            {description ? (
              <span className="max-w-[320px] text-web-body font-web-body text-text-secondary">
                {description}
              </span>
            ) : null}
          </div>
          <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 mobile:shrink mobile:grow-0 mobile:basis-auto">
            {group1Title ? (
              <span className="text-web-eyebrow font-web-eyebrow text-text-primary uppercase">
                {group1Title}
              </span>
            ) : null}
            {group1Link1 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group1Link1}
              </span>
            ) : null}
            {group1Link2 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group1Link2}
              </span>
            ) : null}
            {group1Link3 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group1Link3}
              </span>
            ) : null}
            {group1Link4 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group1Link4}
              </span>
            ) : null}
          </div>
          <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 mobile:shrink mobile:grow-0 mobile:basis-auto">
            {group2Title ? (
              <span className="text-web-eyebrow font-web-eyebrow text-text-primary uppercase">
                {group2Title}
              </span>
            ) : null}
            {group2Link1 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group2Link1}
              </span>
            ) : null}
            {group2Link2 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group2Link2}
              </span>
            ) : null}
            {group2Link3 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group2Link3}
              </span>
            ) : null}
            {group2Link4 ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {group2Link4}
              </span>
            ) : null}
          </div>
          <div className="flex flex-col items-start gap-4 grow-[2] shrink-0 basis-0 mobile:w-full mobile:flex-none mobile:shrink mobile:grow-0 mobile:basis-auto">
            {contactTitle ? (
              <span className="text-web-eyebrow font-web-eyebrow text-text-primary uppercase">
                {contactTitle}
              </span>
            ) : null}
            <div className="flex items-center gap-2">
              {contactEmailIcon ? (
                <SubframeCore.IconWrapper className="text-web-body font-web-body text-text-secondary">
                  {contactEmailIcon}
                </SubframeCore.IconWrapper>
              ) : null}
              {contactEmail ? (
                <span className="text-web-body font-web-body text-text-secondary">
                  {contactEmail}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {contactPhoneIcon ? (
                <SubframeCore.IconWrapper className="text-web-body font-web-body text-text-secondary">
                  {contactPhoneIcon}
                </SubframeCore.IconWrapper>
              ) : null}
              {contactPhone ? (
                <span className="text-web-body font-web-body text-text-secondary">
                  {contactPhone}
                </span>
              ) : null}
            </div>
            <div className="flex w-full flex-col items-start gap-3 pt-2">
              <Primitives_FormField label={newsletterLabel} helpText="">
                <Primitives_FormField.Input
                  type="email"
                  placeholder={newsletterPlaceholder}
                  value={newsletterValue}
                />
              </Primitives_FormField>
              <Primitives_Button
                className="h-11 w-full flex-none"
                variant="primary"
                size="medium"
              >
                {newsletterButton}
              </Primitives_Button>
            </div>
          </div>
        </div>
        <div className="flex w-full items-center justify-between border-t border-solid border-border-subtle pt-8 gap-4 mobile:flex-col mobile:items-start mobile:justify-start mobile:gap-4">
          {copyright ? (
            <span className="text-web-small font-web-small text-text-muted">
              {copyright}
            </span>
          ) : null}
          <div className="flex items-center gap-6">
            {legalLink1 ? (
              <span className="text-web-small font-web-small text-text-muted">
                {legalLink1}
              </span>
            ) : null}
            {legalLink2 ? (
              <span className="text-web-small font-web-small text-text-muted">
                {legalLink2}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});

export const Footer_MultiColumn = Footer_MultiColumnRoot;
