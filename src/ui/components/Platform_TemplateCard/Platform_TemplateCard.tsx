"use client";
/*
 * Documentation:
 * Platform _ Template Card — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Template+Card_ffa63f2b-6611-4c29-94bf-d814207b7024
 * Primitives _ Badge — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Badge_38ed777d-266a-4dec-a69d-451f82ec1b65
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import { FeatherArrowUpRight } from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Primitives_Badge } from "../Primitives_Badge";
import { Primitives_Card } from "../Primitives_Card";

export interface Platform_TemplateCardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  category?: React.ReactNode;
  name?: React.ReactNode;
  description?: React.ReactNode;
  ctaLabel?: React.ReactNode;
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
    description,
    ctaLabel,
    media,
    className,
    ...otherProps
  }: Platform_TemplateCardRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-start",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <Primitives_Card variant="surface-page" density="compact" bordered={true}>
        <div className="flex w-full flex-col items-start gap-4">
          {media ? (
            <div className="flex w-full flex-col items-start">{media}</div>
          ) : null}
          <div className="flex w-full flex-col items-start gap-3 px-2 pb-2">
            <Primitives_Badge variant="brand" size="small">
              {category}
            </Primitives_Badge>
            {name ? (
              <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                {name}
              </span>
            ) : null}
            {description ? (
              <span className="text-web-body font-web-body text-text-secondary">
                {description}
              </span>
            ) : null}
            <div className="flex items-center gap-1">
              {ctaLabel ? (
                <span className="text-web-small font-web-small text-text-link">
                  {ctaLabel}
                </span>
              ) : null}
              <FeatherArrowUpRight className="text-web-small font-web-small text-text-link" />
            </div>
          </div>
        </div>
      </Primitives_Card>
    </div>
  );
});

export const Platform_TemplateCard = Platform_TemplateCardRoot;
