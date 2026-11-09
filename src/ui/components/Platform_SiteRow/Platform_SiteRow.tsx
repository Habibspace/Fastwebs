"use client";
/*
 * Documentation:
 * Platform _ Site Row — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Site+Row_ce539977-4e0a-4a27-9fce-7fbacb07cd60
 * Primitives _ Badge — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Badge_38ed777d-266a-4dec-a69d-451f82ec1b65
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import * as SubframeUtils from "../../utils";
import { Primitives_Badge } from "../Primitives_Badge";
import { Primitives_Card } from "../Primitives_Card";

export interface Platform_SiteRowRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  status?: "published" | "draft";
  name?: React.ReactNode;
  sector?: React.ReactNode;
  statusLabel?: React.ReactNode;
  url?: React.ReactNode;
  edited?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const Platform_SiteRowRoot = React.forwardRef<
  HTMLDivElement,
  Platform_SiteRowRootProps
>(function Platform_SiteRowRoot(
  {
    status = "published",
    name,
    sector,
    statusLabel,
    url,
    edited,
    actions,
    className,
    ...otherProps
  }: Platform_SiteRowRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/ce539977 flex w-full flex-col items-start",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <Primitives_Card variant="surface-page" density="default" bordered={true}>
        <div className="flex w-full items-center justify-between gap-6 mobile:flex-col mobile:items-start mobile:justify-start mobile:gap-4">
          <div className="flex flex-col items-start gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {name ? (
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  {name}
                </span>
              ) : null}
              <Primitives_Badge variant="brand" size="small">
                {sector}
              </Primitives_Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Primitives_Badge
                className={SubframeUtils.twClassNames({
                  hidden: status === "draft",
                })}
                variant="success"
                size="small"
                dot={true}
              >
                {statusLabel}
              </Primitives_Badge>
              <Primitives_Badge
                className={SubframeUtils.twClassNames("hidden", {
                  flex: status === "draft",
                })}
                variant="neutral"
                size="small"
              >
                {statusLabel}
              </Primitives_Badge>
              {url ? (
                <span className="text-web-small font-web-small text-text-secondary">
                  {url}
                </span>
              ) : null}
              {edited ? (
                <span className="text-web-small font-web-small text-text-muted">
                  {edited}
                </span>
              ) : null}
            </div>
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center gap-2 mobile:w-full mobile:flex-none">
              {actions}
            </div>
          ) : null}
        </div>
      </Primitives_Card>
    </div>
  );
});

export const Platform_SiteRow = Platform_SiteRowRoot;
