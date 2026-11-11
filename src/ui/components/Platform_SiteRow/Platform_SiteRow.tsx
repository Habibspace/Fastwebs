"use client";
/*
 * Documentation:
 * Platform _ Site Row — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Site+Row_ce539977-4e0a-4a27-9fce-7fbacb07cd60
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import * as SubframeUtils from "../../utils";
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
          <div className="flex min-w-[0px] flex-col items-start gap-1 flex-1">
            <div className="flex items-center gap-3">
              {name ? (
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  {name}
                </span>
              ) : null}
              {sector ? (
                <span className="whitespace-nowrap text-web-small font-web-small text-text-muted">
                  {sector}
                </span>
              ) : null}
            </div>
            {url ? (
              <span className="text-web-small font-web-small text-text-secondary">
                {url}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-6 mobile:w-full mobile:flex-none mobile:justify-between">
            <div className="flex w-28 flex-none items-center">
              <div className="flex h-7 items-center gap-1.5 rounded-md bg-surface-muted px-3">
                <div
                  className={SubframeUtils.twClassNames(
                    "flex h-2 w-2 flex-none items-start rounded-full bg-success-700",
                    { "bg-text-muted": status === "draft" }
                  )}
                />
                {statusLabel ? (
                  <span className="whitespace-nowrap text-web-small font-web-small text-text-secondary">
                    {statusLabel}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex w-32 flex-none items-center">
              {edited ? (
                <span className="text-web-small font-web-small text-text-muted">
                  {edited}
                </span>
              ) : null}
            </div>
            {actions ? (
              <div className="flex items-center gap-2">{actions}</div>
            ) : null}
          </div>
        </div>
      </Primitives_Card>
    </div>
  );
});

export const Platform_SiteRow = Platform_SiteRowRoot;
