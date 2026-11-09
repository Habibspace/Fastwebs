"use client";
/*
 * Documentation:
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Primitives_CardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "surface-page" | "surface-subtle" | "surface-raised";
  density?: "compact" | "default" | "spacious";
  bordered?: boolean;
  children?: React.ReactNode;
  className?: string;
}

const Primitives_CardRoot = React.forwardRef<
  HTMLDivElement,
  Primitives_CardRootProps
>(function Primitives_CardRoot(
  {
    variant = "surface-page",
    density = "default",
    bordered = false,
    children,
    className,
    ...otherProps
  }: Primitives_CardRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/277d6bd1 flex w-full flex-col items-start rounded-lg bg-surface-page px-6 py-6",
        {
          "border border-solid border-border-subtle": bordered,
          "px-8 py-8": density === "spacious",
          "px-4 py-4": density === "compact",
          "shadow-md": variant === "surface-raised",
          "bg-surface-subtle": variant === "surface-subtle",
        },
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {children ? (
        <div className="flex w-full flex-col items-start">{children}</div>
      ) : null}
    </div>
  );
});

export const Primitives_Card = Primitives_CardRoot;
