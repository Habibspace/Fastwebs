"use client";
/*
 * Documentation:
 * Alert — https://app.subframe.com/99ed207f78ce/library?component=Alert_3a65613d-d546-467c-80f4-aaba6a7edcd5
 */

import React from "react";
import { FeatherInfo } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface AlertRootProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  variant?: "brand" | "neutral" | "error" | "success" | "warning";
  icon?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const AlertRoot = React.forwardRef<HTMLDivElement, AlertRootProps>(
  function AlertRoot(
    {
      variant = "neutral",
      icon = <FeatherInfo />,
      title,
      description,
      actions,
      className,
      ...otherProps
    }: AlertRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/3a65613d flex w-full flex-col items-start gap-2 rounded-md border border-solid border-border-subtle bg-surface-subtle pl-4 pr-3 py-3",
          {
            "border border-solid border-warning-200 bg-warning-50 dark:border-warning-700/50 dark:bg-warning-900/25":
              variant === "warning",
            "border border-solid border-success-200 bg-success-50 dark:border-success-700/50 dark:bg-success-900/25":
              variant === "success",
            "border border-solid border-error-200 bg-error-50 dark:border-error-700/50 dark:bg-error-900/25":
              variant === "error",
            "border border-solid border-brand-200 bg-brand-50":
              variant === "brand",
          },
          className
        )}
        ref={ref}
        {...otherProps}
      >
        <div className="flex w-full items-center gap-4">
          {icon ? (
            <SubframeCore.IconWrapper
              className={SubframeUtils.twClassNames(
                "text-heading-3 font-heading-3 text-text-primary",
                {
                  "text-warning-800 dark:text-warning-300": variant === "warning",
                  "text-success-800 dark:text-success-300": variant === "success",
                  "text-error-800 dark:text-error-300": variant === "error",
                  "text-brand-800": variant === "brand",
                }
              )}
            >
              {icon}
            </SubframeCore.IconWrapper>
          ) : null}
          <div className="flex grow shrink-0 basis-0 flex-col items-start">
            {title ? (
              <span
                className={SubframeUtils.twClassNames(
                  "w-full whitespace-pre-wrap text-body-bold font-body-bold text-text-primary",
                  {
                    "text-warning-900 dark:text-warning-200": variant === "warning",
                    "text-success-900 dark:text-success-200": variant === "success",
                    "text-error-900 dark:text-error-200": variant === "error",
                    "text-brand-900": variant === "brand",
                  }
                )}
              >
                {title}
              </span>
            ) : null}
            {description ? (
              <span
                className={SubframeUtils.twClassNames(
                  "w-full whitespace-pre-wrap text-caption font-caption text-text-secondary",
                  {
                    "text-warning-800 dark:text-warning-200/90": variant === "warning",
                    "text-success-800 dark:text-success-200/90": variant === "success",
                    "text-error-800 dark:text-error-200/90": variant === "error",
                    "text-brand-800": variant === "brand",
                  }
                )}
              >
                {description}
              </span>
            ) : null}
          </div>
          {actions ? (
            <div className="flex items-center justify-end gap-1">{actions}</div>
          ) : null}
        </div>
      </div>
    );
  }
);

export const Alert = AlertRoot;
