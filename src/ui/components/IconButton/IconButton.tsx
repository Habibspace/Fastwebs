"use client";
/*
 * Documentation:
 * Icon Button — https://app.subframe.com/99ed207f78ce/library?component=Icon+Button_af9405b1-8c54-4e01-9786-5aad308224f6
 */

import React from "react";
import { FeatherPlus } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface IconButtonRootProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  disabled?: boolean;
  variant?:
    | "brand-primary"
    | "brand-secondary"
    | "brand-tertiary"
    | "neutral-primary"
    | "neutral-secondary"
    | "neutral-tertiary"
    | "destructive-primary"
    | "destructive-secondary"
    | "destructive-tertiary"
    | "inverse";
  size?: "large" | "medium" | "small";
  icon?: React.ReactNode;
  loading?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

const IconButtonRoot = React.forwardRef<HTMLButtonElement, IconButtonRootProps>(
  function IconButtonRoot(
    {
      disabled = false,
      variant = "neutral-tertiary",
      size = "medium",
      icon = <FeatherPlus />,
      loading = false,
      className,
      type = "button",
      ...otherProps
    }: IconButtonRootProps,
    ref
  ) {
    return (
      <button
        className={SubframeUtils.twClassNames(
          "group/af9405b1 flex h-8 w-8 cursor-pointer items-center justify-center gap-2 rounded-md border-none bg-transparent text-left hover:bg-surface-muted active:bg-surface-subtle disabled:cursor-default disabled:bg-surface-muted active:disabled:cursor-default active:disabled:bg-surface-muted",
          {
            "h-6 w-6": size === "small",
            "h-10 w-10": size === "large",
            "hover:bg-[#ffffff29] active:bg-[#ffffff3d]": variant === "inverse",
            "hover:bg-error-50 active:bg-error-100 dark:hover:bg-error-900/30 dark:active:bg-error-900/40":
              variant === "destructive-tertiary",
            "bg-error-50 hover:bg-error-100 active:bg-error-50 dark:bg-error-900/30 dark:hover:bg-error-900/45":
              variant === "destructive-secondary",
            "bg-error-600 hover:bg-error-500 active:bg-error-600":
              variant === "destructive-primary",
            "border border-solid border-border-subtle bg-surface-page hover:bg-surface-muted active:bg-surface-subtle":
              variant === "neutral-secondary",
            "bg-surface-muted hover:bg-action-secondary-hover active:bg-surface-muted":
              variant === "neutral-primary",
            "hover:bg-brand-50 active:bg-brand-100":
              variant === "brand-tertiary",
            "bg-brand-50 hover:bg-brand-100 active:bg-brand-50":
              variant === "brand-secondary",
            "bg-action-primary hover:bg-action-primary-hover active:bg-action-primary-pressed":
              variant === "brand-primary",
          },
          className
        )}
        ref={ref}
        type={type}
        disabled={disabled}
        {...otherProps}
      >
        {icon ? (
          <SubframeCore.IconWrapper
            className={SubframeUtils.twClassNames(
              "text-heading-3 font-heading-3 text-text-secondary group-disabled/af9405b1:text-text-disabled",
              {
                hidden: loading,
                "text-body font-body": size === "small",
                "text-white":
                  variant === "inverse" ||
                  variant === "destructive-primary",
                "text-text-on-brand": variant === "brand-primary",
                "text-error-700 dark:text-error-300":
                  variant === "destructive-tertiary" ||
                  variant === "destructive-secondary",
                "text-brand-700":
                  variant === "brand-tertiary" || variant === "brand-secondary",
              }
            )}
          >
            {icon}
          </SubframeCore.IconWrapper>
        ) : null}
        <SubframeCore.Loader
          className={SubframeUtils.twClassNames(
            "hidden text-caption font-caption text-text-secondary group-disabled/af9405b1:text-text-disabled",
            {
              "inline-block": loading,
              "text-white":
                variant === "inverse" ||
                variant === "destructive-primary",
              "text-text-on-brand": variant === "brand-primary",
              "text-error-700 dark:text-error-300":
                variant === "destructive-tertiary" ||
                variant === "destructive-secondary",
              "text-brand-700":
                variant === "brand-tertiary" || variant === "brand-secondary",
            }
          )}
        />
      </button>
    );
  }
);

export const IconButton = IconButtonRoot;
