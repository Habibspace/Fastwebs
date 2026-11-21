"use client";
/*
 * Documentation:
 * Platform _ Template Card — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Template+Card_ffa63f2b-6611-4c29-94bf-d814207b7024
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import * as SubframeUtils from "../../utils";
import { Primitives_Card } from "../Primitives_Card";

export interface Platform_TemplateCardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  category?: React.ReactNode;
  name?: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}

const Platform_TemplateCardRoot = React.forwardRef<
  HTMLDivElement,
  Platform_TemplateCardRootProps
>(function Platform_TemplateCardRoot(
  {
    category,
    name,
    media,
    className,
    ...otherProps
  }: Platform_TemplateCardRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex h-full w-full flex-col items-start",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <Primitives_Card
        className="w-full grow shrink-0 basis-0"
        variant="surface-page"
        density="compact"
        bordered={true}
      >
        <div className="flex w-full flex-col items-start gap-2">
          {media ? (
            <div className="flex w-full flex-col items-start">{media}</div>
          ) : null}
          <div className="flex w-full flex-wrap items-center justify-between px-1 pb-1 gap-x-3 gap-y-1">
            {name ? (
              <span className="text-web-body font-web-body text-text-primary">
                {name}
              </span>
            ) : null}
            {category ? (
              <span className="text-web-eyebrow font-web-eyebrow text-text-muted uppercase tracking-wider">
                {category}
              </span>
            ) : null}
          </div>
        </div>
      </Primitives_Card>
    </div>
  );
});

export const Platform_TemplateCard = Platform_TemplateCardRoot;
