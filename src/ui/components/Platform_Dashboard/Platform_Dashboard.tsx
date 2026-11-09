"use client";
/*
 * Documentation:
 * Platform _ Dashboard — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Dashboard_c6f39390-5403-49ef-8ffc-20090d021370
 * Platform _ Site Row — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Site+Row_ce539977-4e0a-4a27-9fce-7fbacb07cd60
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Primitives _ Card — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Card_277d6bd1-e44a-4c3a-b6fd-5f20ed7440f4
 */

import React from "react";
import * as SubframeUtils from "../../utils";
import { Platform_SiteRow } from "../Platform_SiteRow";
import { Primitives_Button } from "../Primitives_Button";
import { Primitives_Card } from "../Primitives_Card";

export interface Platform_DashboardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const Platform_DashboardRoot = React.forwardRef<
  HTMLDivElement,
  Platform_DashboardRootProps
>(function Platform_DashboardRoot(
  { className, ...otherProps }: Platform_DashboardRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-start gap-2 bg-surface-page",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <div className="flex w-full items-center justify-between border-b border-solid border-border-subtle bg-surface-page px-6 py-3 gap-4 mobile:px-4">
        <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
          Fastwebs
        </span>
        <div className="flex items-center gap-3">
          <span className="text-web-small font-web-small text-text-secondary mobile:hidden">
            jane@agency.com
          </span>
          <Primitives_Button variant="ghost" size="small">
            Log Out
          </Primitives_Button>
        </div>
      </div>
      <div className="flex w-full flex-col items-center bg-surface-page">
        <div className="flex w-full max-w-[1000px] flex-col items-start gap-8 px-6 py-12 mobile:gap-6 mobile:px-4 mobile:py-8">
          <div className="flex w-full items-center justify-between gap-4 mobile:flex-col mobile:items-start">
            <span className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
              Your Sites
            </span>
            <Primitives_Button variant="primary" size="medium">
              + New Site
            </Primitives_Button>
          </div>
          <div className="flex w-full flex-col items-start gap-4">
            <Platform_SiteRow
              status="published"
              name="Smith Dental"
              sector="MEDICAL"
              statusLabel="Published"
              url="smithdental.fastwebs.in"
              edited="Edited 2 days ago"
              actions={
                <>
                  <Primitives_Button variant="outline" size="small">
                    Edit
                  </Primitives_Button>
                  <Primitives_Button variant="outline" size="small">
                    View Site
                  </Primitives_Button>
                  <Primitives_Button variant="outline" size="small">
                    Duplicate
                  </Primitives_Button>
                </>
              }
            />
            <Platform_SiteRow
              status="published"
              name="Johnson Plumbing"
              sector="HOME SERVICES"
              statusLabel="Published"
              url="johnsonplumbing.fastwebs.in"
              edited="Edited 5 days ago"
              actions={
                <>
                  <Primitives_Button variant="outline" size="small">
                    Edit
                  </Primitives_Button>
                  <Primitives_Button variant="outline" size="small">
                    View Site
                  </Primitives_Button>
                  <Primitives_Button variant="outline" size="small">
                    Duplicate
                  </Primitives_Button>
                </>
              }
            />
            <Platform_SiteRow
              status="draft"
              name="Parker Law Group"
              sector="LEGAL"
              statusLabel="○ Draft"
              url="parkerlaw.fastwebs.in"
              edited="Edited today"
              actions={
                <>
                  <Primitives_Button variant="outline" size="small">
                    Edit
                  </Primitives_Button>
                  <Primitives_Button variant="outline" size="small">
                    View Site
                  </Primitives_Button>
                  <Primitives_Button variant="outline" size="small">
                    Duplicate
                  </Primitives_Button>
                </>
              }
            />
          </div>
          <Primitives_Card
            variant="surface-subtle"
            density="default"
            bordered={true}
          >
            <div className="flex w-full flex-col items-start gap-4">
              <div className="flex w-full items-center justify-between gap-4">
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  Usage
                </span>
                <span className="text-web-body font-web-body text-text-secondary">
                  3 of 5 sites used
                </span>
              </div>
              <div className="flex h-2 w-full flex-none items-start overflow-hidden rounded-full bg-surface-muted">
                <div className="flex h-2 items-start rounded-full bg-action-primary w-3/5" />
              </div>
              <span className="text-web-small font-web-small text-text-link underline">
                Upgrade to Pro for unlimited sites
              </span>
            </div>
          </Primitives_Card>
        </div>
      </div>
    </div>
  );
});

export const Platform_Dashboard = Platform_DashboardRoot;
