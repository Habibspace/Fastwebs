"use client";
/*
 * Documentation:
 * Platform _ Theme Card — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Theme+Card_f705bc96-61d9-4a00-83fb-9420cea8cf86
 */

import React from "react";
import { FeatherCheck } from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface Platform_ThemeCardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  name?: React.ReactNode;
  description?: React.ReactNode;
  selected?: boolean;
  preview?: React.ReactNode;
  className?: string;
}

const Platform_ThemeCardRoot = React.forwardRef<
  HTMLDivElement,
  Platform_ThemeCardRootProps
>(function Platform_ThemeCardRoot(
  {
    name,
    description,
    selected = false,
    preview,
    className,
    ...otherProps
  }: Platform_ThemeCardRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/f705bc96 flex w-full cursor-pointer flex-col items-start gap-3 rounded-lg border-2 border-solid border-neutral-border bg-surface-page px-2 py-2 group/theme-card hover:border-border-strong",
        { "outline outline-2 outline-offset-2 outline-focus-ring": selected },
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {preview ? (
        <div className="flex h-24 w-full flex-none flex-col items-start overflow-hidden rounded-md">
          {preview}
        </div>
      ) : null}
      <div className="flex w-full items-start justify-between px-1 pb-1 gap-2">
        <div className="flex flex-col items-start gap-0.5">
          {name ? (
            <span className="text-web-small font-web-small text-text-primary">
              {name}
            </span>
          ) : null}
          {description ? (
            <span className="text-caption font-caption text-text-muted">
              {description}
            </span>
          ) : null}
        </div>
        <div
          className={SubframeUtils.twClassNames(
            "hidden h-5 w-5 flex-none items-center justify-center rounded-full bg-action-primary",
            { flex: selected }
          )}
        >
          <FeatherCheck className="text-caption font-caption text-text-on-brand" />
        </div>
      </div>
    </div>
  );
});

export const Platform_ThemeCard = Platform_ThemeCardRoot;
