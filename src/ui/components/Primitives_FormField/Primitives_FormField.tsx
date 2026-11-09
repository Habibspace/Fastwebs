"use client";
/*
 * Documentation:
 * Primitives _ Form Field — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Form+Field_7b26c4f5-cec3-4066-9f2b-a0eee4d21baf
 */

import React from "react";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface InputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "placeholder" | "value"
  > {
  type?: "text" | "password" | "email" | "number" | "tel" | "url" | "search";
  placeholder?: React.ReactNode;
  value?: React.ReactNode;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { type = "text", placeholder, value, className, ...otherProps }: InputProps,
  ref
) {
  return (
    <input
      className={SubframeUtils.twClassNames(
        "group/61aab5a5 h-full w-full border-none bg-transparent px-0 py-0 text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted disabled:text-text-disabled",
        className
      )}
      placeholder={placeholder as string}
      value={value as string}
      ref={ref}
      type={
        type === "search"
          ? "search"
          : type === "url"
          ? "url"
          : type === "tel"
          ? "tel"
          : type === "number"
          ? "number"
          : type === "email"
          ? "email"
          : type === "password"
          ? "password"
          : "text"
      }
      {...otherProps}
    />
  );
});

export interface Primitives_FormFieldRootProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {
  disabled?: boolean;
  error?: boolean;
  label?: React.ReactNode;
  helpText?: React.ReactNode;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

const Primitives_FormFieldRoot = React.forwardRef<
  HTMLLabelElement,
  Primitives_FormFieldRootProps
>(function Primitives_FormFieldRoot(
  {
    disabled = false,
    error = false,
    label,
    helpText,
    icon = null,
    iconRight = null,
    children,
    className,
    ...otherProps
  }: Primitives_FormFieldRootProps,
  ref
) {
  return (
    <label
      className={SubframeUtils.twClassNames(
        "group/7b26c4f5 flex w-full flex-col items-start gap-2",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {label ? (
        <span
          className={SubframeUtils.twClassNames(
            "text-web-small font-web-small text-text-primary",
            { "text-text-disabled": disabled }
          )}
        >
          {label}
        </span>
      ) : null}
      <div
        className={SubframeUtils.twClassNames(
          "flex h-12 w-full flex-none items-center gap-2 rounded-lg border border-solid border-border-strong bg-surface-page px-3 group-focus-within/7b26c4f5:border-2 group-focus-within/7b26c4f5:border-solid group-focus-within/7b26c4f5:border-focus-ring",
          {
            "border border-solid border-error-600": error,
            "border border-solid border-border-subtle bg-action-disabled":
              disabled,
          }
        )}
      >
        {icon ? (
          <SubframeCore.IconWrapper className="text-web-body font-web-body text-text-muted">
            {icon}
          </SubframeCore.IconWrapper>
        ) : null}
        {children ? (
          <div className="flex grow shrink-0 basis-0 flex-col items-start self-stretch">
            {children}
          </div>
        ) : null}
        {iconRight ? (
          <SubframeCore.IconWrapper
            className={SubframeUtils.twClassNames(
              "text-web-body font-web-body text-text-muted",
              { "text-error-700": error }
            )}
          >
            {iconRight}
          </SubframeCore.IconWrapper>
        ) : null}
      </div>
      {helpText ? (
        <span
          className={SubframeUtils.twClassNames(
            "text-web-small font-web-small text-text-muted",
            { "text-error-700": error, "text-text-disabled": disabled }
          )}
        >
          {helpText}
        </span>
      ) : null}
    </label>
  );
});

export const Primitives_FormField = Object.assign(Primitives_FormFieldRoot, {
  Input,
});
