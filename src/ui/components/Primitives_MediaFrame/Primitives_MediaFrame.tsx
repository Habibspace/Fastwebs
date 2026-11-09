"use client";
/*
 * Documentation:
 * Primitives _ Media Frame — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Media+Frame_baabbb77-2ce7-4f30-af9e-6358bebc2edc
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Primitives_MediaFrameRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  aspectRatio?: "16-9" | "1-1" | "4-3" | "21-9";
  corner?: "xl" | "large";
  children?: React.ReactNode;
  className?: string;
}

const Primitives_MediaFrameRoot = React.forwardRef<
  HTMLDivElement,
  Primitives_MediaFrameRootProps
>(function Primitives_MediaFrameRoot(
  {
    aspectRatio = "16-9",
    corner = "xl",
    children,
    className,
    ...otherProps
  }: Primitives_MediaFrameRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/baabbb77 flex w-full flex-col items-center justify-center overflow-hidden rounded-corner-xl bg-surface-muted aspect-video",
        {
          "rounded-lg": corner === "large",
          "aspect-[21/9]": aspectRatio === "21-9",
          "aspect-[4/3]": aspectRatio === "4-3",
          "aspect-square": aspectRatio === "1-1",
        },
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {children ? (
        <div className="flex w-full grow shrink-0 basis-0 items-center justify-center">
          {children}
        </div>
      ) : null}
    </div>
  );
});

export const Primitives_MediaFrame = Primitives_MediaFrameRoot;
