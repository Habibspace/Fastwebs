"use client";
/*
 * Documentation:
 * Platform _ Detail Field — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Detail+Field_fd99fa6d-72b0-4291-a6b2-7604beb37934
 */

import React from "react";
import { FeatherX } from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Platform_DetailFieldRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  placeholder?: React.ReactNode;
  className?: string;
}

const Platform_DetailFieldRoot = React.forwardRef<
  HTMLDivElement,
  Platform_DetailFieldRootProps
>(function Platform_DetailFieldRoot(
  {
    label,
    placeholder,
    className,
    ...otherProps
  }: Platform_DetailFieldRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-start gap-2",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full items-center justify-between">
        {label ? (
          <span className="text-web-small font-web-small text-text-primary">
            {label}
          </span>
        ) : null}
        <FeatherX className="text-web-small font-web-small text-text-muted" />
      </div>
      <input
        className="h-10 w-full flex-none rounded-md border border-solid border-border-strong bg-surface-page px-3 text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted focus:border-2 focus:border-focus-ring"
        placeholder={typeof placeholder === "string" ? placeholder : undefined}
        value=""
        type="text"
      />
    </div>
  );
});

export const Platform_DetailField = Platform_DetailFieldRoot;
