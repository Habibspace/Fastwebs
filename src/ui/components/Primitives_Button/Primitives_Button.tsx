"use client";
/*
 * Documentation:
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 */

import React from "react";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Primitives_ButtonRootProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  disabled?: boolean;
  variant?:
    | "primary"
    | "secondary"
    | "accent"
    | "outline"
    | "ghost"
    | "destructive"
    | "inverse"
    | "inverse-outline";
  size?: "large" | "medium" | "small";
  children?: React.ReactNode;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

const Primitives_ButtonRoot = React.forwardRef<
  HTMLButtonElement,
  Primitives_ButtonRootProps
>(function Primitives_ButtonRoot(
  {
    disabled = false,
    variant = "primary",
    size = "medium",
    children,
    icon = null,
    iconRight = null,
    loading = false,
    className,
    type = "button",
    ...otherProps
  }: Primitives_ButtonRootProps,
  ref
) {
  return (
    <button
      className={SubframeUtils.twClassNames(
        "group/3000ca78 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border-none bg-action-primary px-4 text-left hover:bg-action-primary-hover active:bg-action-primary-pressed disabled:cursor-default disabled:bg-action-disabled hover:disabled:cursor-default hover:disabled:bg-action-disabled active:disabled:cursor-default active:disabled:bg-action-disabled mobile:min-h-11",
        {
          "h-9 gap-1 px-3": size === "small",
          "h-12 px-6": size === "large",
          "border border-solid border-action-inverse bg-transparent hover:bg-action-inverse/10 active:bg-action-inverse/20":
            variant === "inverse-outline",
          "bg-action-inverse hover:bg-action-inverse-hover active:bg-action-inverse-hover":
            variant === "inverse",
          "bg-action-destructive hover:bg-action-destructive-hover active:bg-action-destructive-hover":
            variant === "destructive",
          "bg-transparent hover:bg-surface-muted active:bg-action-secondary-hover":
            variant === "ghost",
          "border border-solid border-border-strong bg-transparent hover:bg-surface-muted active:bg-action-secondary-hover":
            variant === "outline",
          "bg-action-accent hover:bg-action-accent-hover active:bg-action-accent-hover":
            variant === "accent",
          "bg-action-secondary hover:bg-action-secondary-hover active:bg-action-secondary-hover":
            variant === "secondary",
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
            "text-web-body font-web-body text-text-on-brand group-disabled/3000ca78:text-text-disabled",
            {
              hidden: loading,
              "text-web-small font-web-small": size === "small",
              "text-web-body-large font-web-body-large": size === "large",
              "text-text-inverse": variant === "inverse-outline",
              "text-text-on-inverse": variant === "inverse",
              "text-text-primary":
                variant === "outline" ||
                variant === "secondary",
              "text-text-on-destructive": variant === "destructive",
              "text-text-link": variant === "ghost",
              "text-text-on-accent": variant === "accent",
            }
          )}
        >
          {icon}
        </SubframeCore.IconWrapper>
      ) : null}
      <div
        className={SubframeUtils.twClassNames(
          "hidden h-4 w-4 flex-none items-center justify-center gap-2",
          { flex: loading, "h-3 w-3": size === "small" }
        )}
      >
        <SubframeCore.Loader
          className={SubframeUtils.twClassNames(
            "text-web-small font-web-small text-text-on-brand group-disabled/3000ca78:text-text-disabled",
            {
              "text-text-inverse": variant === "inverse-outline",
              "text-text-on-inverse": variant === "inverse",
              "text-text-primary":
                variant === "outline" ||
                variant === "secondary",
              "text-text-on-destructive": variant === "destructive",
              "text-text-link": variant === "ghost",
              "text-text-on-accent": variant === "accent",
            }
          )}
        />
      </div>
      {children ? (
        <span
          className={SubframeUtils.twClassNames(
            "whitespace-nowrap text-web-body font-web-body text-text-on-brand group-disabled/3000ca78:text-text-disabled",
            {
              hidden: loading,
              "text-web-small font-web-small": size === "small",
              "text-web-body-large font-web-body-large": size === "large",
              "text-text-inverse": variant === "inverse-outline",
              "text-text-on-inverse": variant === "inverse",
              "text-text-primary":
                variant === "outline" ||
                variant === "secondary",
              "text-text-on-destructive": variant === "destructive",
              "text-text-link": variant === "ghost",
              "text-text-on-accent": variant === "accent",
            }
          )}
        >
          {children}
        </span>
      ) : null}
      {iconRight ? (
        <SubframeCore.IconWrapper
          className={SubframeUtils.twClassNames(
            "text-web-body font-web-body text-text-on-brand group-disabled/3000ca78:text-text-disabled",
            {
              "text-web-small font-web-small": size === "small",
              "text-web-body-large font-web-body-large": size === "large",
              "text-text-inverse": variant === "inverse-outline",
              "text-text-on-inverse": variant === "inverse",
              "text-text-primary":
                variant === "outline" ||
                variant === "secondary",
              "text-text-on-destructive": variant === "destructive",
              "text-text-link": variant === "ghost",
              "text-text-on-accent": variant === "accent",
            }
          )}
        >
          {iconRight}
        </SubframeCore.IconWrapper>
      ) : null}
    </button>
  );
});

export const Primitives_Button = Primitives_ButtonRoot;
