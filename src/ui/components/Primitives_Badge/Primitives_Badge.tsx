"use client";
/*
 * Documentation:
 * Primitives _ Badge — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Badge_38ed777d-266a-4dec-a69d-451f82ec1b65
 */

import React from "react";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Primitives_BadgeRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "neutral" | "brand" | "accent" | "success" | "warning" | "error";
  size?: "medium" | "small";
  dot?: boolean;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

const Primitives_BadgeRoot = React.forwardRef<
  HTMLDivElement,
  Primitives_BadgeRootProps
>(function Primitives_BadgeRoot(
  {
    variant = "neutral",
    size = "medium",
    dot = false,
    icon = null,
    children,
    className,
    ...otherProps
  }: Primitives_BadgeRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/38ed777d flex h-7 items-center gap-1.5 rounded-md bg-surface-muted px-3",
        {
          "h-5 gap-1 px-2": size === "small",
          "bg-error-100 dark:bg-error-900/35": variant === "error",
          "bg-warning-100 dark:bg-warning-900/35": variant === "warning",
          "bg-success-100 dark:bg-success-900/35": variant === "success",
          "bg-surface-accent-subtle": variant === "accent",
          "bg-surface-brand-subtle": variant === "brand",
        },
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div
        className={SubframeUtils.twClassNames(
          "hidden h-2 w-2 flex-none items-start rounded-full bg-text-secondary",
          {
            flex: dot,
            "h-1.5 w-1.5": size === "small",
            "bg-error-700 dark:bg-error-400": variant === "error",
            "bg-warning-700 dark:bg-warning-400": variant === "warning",
            "bg-success-700 dark:bg-success-400": variant === "success",
            "bg-accent-700 dark:bg-accent-400": variant === "accent",
            "bg-text-link": variant === "brand",
          }
        )}
      />
      {icon ? (
        <SubframeCore.IconWrapper
          className={SubframeUtils.twClassNames(
            "text-web-small font-web-small text-text-secondary",
            {
              "text-web-eyebrow font-web-eyebrow": size === "small",
              "text-error-800 dark:text-error-200": variant === "error",
              "text-warning-800 dark:text-warning-200": variant === "warning",
              "text-success-800 dark:text-success-200": variant === "success",
              "text-text-primary": variant === "accent",
              "text-text-link": variant === "brand",
            }
          )}
        >
          {icon}
        </SubframeCore.IconWrapper>
      ) : null}
      {children ? (
        <span
          className={SubframeUtils.twClassNames(
            "whitespace-nowrap text-web-small font-web-small text-text-secondary",
            {
              "text-web-eyebrow font-web-eyebrow uppercase": size === "small",
              "text-error-800 dark:text-error-200": variant === "error",
              "text-warning-800 dark:text-warning-200": variant === "warning",
              "text-success-800 dark:text-success-200": variant === "success",
              "text-text-primary": variant === "accent",
              "text-text-link": variant === "brand",
            }
          )}
        >
          {children}
        </span>
      ) : null}
    </div>
  );
});

export const Primitives_Badge = Primitives_BadgeRoot;
