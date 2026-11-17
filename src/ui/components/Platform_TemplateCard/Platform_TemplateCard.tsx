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
        <div className="flex w-full flex-col items-start gap-4">
          {media ? (
            <div className="flex w-full flex-col items-start">{media}</div>
          ) : null}
          <div className="-mx-1 -mt-2 flex w-[calc(100%+0.5rem)] flex-nowrap items-center justify-between gap-2">
            {name ? (
              <span className="min-w-0 truncate text-web-body font-web-body font-medium text-text-primary">
                {name}
              </span>
            ) : null}
            {category ? (
              <span className="shrink-0 whitespace-nowrap text-[13px] leading-[18px] font-web-small text-text-secondary">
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
