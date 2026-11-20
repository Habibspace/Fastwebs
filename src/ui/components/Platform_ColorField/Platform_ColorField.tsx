"use client";
/*
 * Documentation:
 * Platform _ Color Field — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Color+Field_69048db4-4f2c-4d2c-adcb-6e01806710ea
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Platform_ColorFieldRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  value?: React.ReactNode;
  helper?: React.ReactNode;
  status?: "ok" | "warning" | "error";
  swatch?: React.ReactNode;
  className?: string;
}

const Platform_ColorFieldRoot = React.forwardRef<
  HTMLDivElement,
  Platform_ColorFieldRootProps
>(function Platform_ColorFieldRoot(
  {
    label,
    value,
    helper,
    status = "ok",
    swatch,
    className,
    ...otherProps
  }: Platform_ColorFieldRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/69048db4 flex w-full flex-col items-start gap-2",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {label ? (
        <span className="text-web-small font-web-small text-text-primary">
          {label}
        </span>
      ) : null}
      <div className="flex w-full items-center gap-2">
        {swatch ? (
          <div className="flex h-10 w-10 flex-none items-start overflow-hidden rounded-md border border-solid border-border-strong">
            {swatch}
          </div>
        ) : null}
        <input
          className={SubframeUtils.twClassNames(
            "h-10 grow shrink-0 basis-0 rounded-md border border-solid border-border-strong bg-surface-page px-3 text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted uppercase focus:border-2 focus:border-focus-ring",
            {
              "border-2 border-solid border-error-600": status === "error",
              "border-2 border-solid border-warning-600": status === "warning",
            }
          )}
          placeholder=""
          value={typeof value === "string" || typeof value === "number" ? value : undefined}
          type="text"
        />
      </div>
      {helper ? (
        <span
          className={SubframeUtils.twClassNames(
            "text-web-small font-web-small text-text-muted",
            {
              "text-error-700": status === "error",
              "text-warning-700": status === "warning",
            }
          )}
        >
          {helper}
        </span>
      ) : null}
    </div>
  );
});

export const Platform_ColorField = Platform_ColorFieldRoot;
