"use client";
/*
 * Team_3CardGrid - Centered heading over three photo cards (photo, name, role, bio).
 * Code-first component (not yet in the Subframe library). Planned Subframe name: "Team _ 3CardGrid".
 * See "Template & Component Intake Log" before running subframe:sync.
 */

import React from "react";
import * as SubframeUtils from "../../utils";

export interface Team_3CardGridProps extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  member1Image?: React.ReactNode; member1Name?: React.ReactNode; member1Role?: React.ReactNode; member1Bio?: React.ReactNode;
  member2Image?: React.ReactNode; member2Name?: React.ReactNode; member2Role?: React.ReactNode; member2Bio?: React.ReactNode;
  member3Image?: React.ReactNode; member3Name?: React.ReactNode; member3Role?: React.ReactNode; member3Bio?: React.ReactNode;
  className?: string;
}

export const Team_3CardGrid = React.forwardRef<HTMLDivElement, Team_3CardGridProps>(function Team_3CardGrid(
  { eyebrow, heading, member1Image, member1Name, member1Role, member1Bio, member2Image, member2Name, member2Role, member2Bio, member3Image, member3Name, member3Role, member3Bio, className, ...otherProps },
  ref
) {
  const members = [
    [member1Image, member1Name, member1Role, member1Bio],
    [member2Image, member2Name, member2Role, member2Bio],
    [member3Image, member3Name, member3Role, member3Bio],
  ];
  return (
    <div className={SubframeUtils.twClassNames("flex w-full flex-col items-center bg-surface-page", className)} ref={ref} {...otherProps}>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-12 px-6 py-24 mobile:gap-8 mobile:px-4 mobile:py-16">
        <div className="flex w-full max-w-[720px] flex-col items-center gap-4">
          {eyebrow ? <span className="text-web-eyebrow font-web-eyebrow text-text-muted text-center uppercase">{eyebrow}</span> : null}
          {heading ? <span className="text-web-heading-2 font-web-heading-2 text-text-primary text-center mobile:text-web-heading-3 mobile:font-web-heading-3">{heading}</span> : null}
        </div>
        <div className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1">
          {members.map(([image, name, role, bio], index) => (
            <div key={index} className="flex flex-col overflow-hidden rounded-corner-md border border-solid border-border-subtle">
              <div className="flex h-72 w-full flex-col overflow-hidden bg-surface-subtle">{image}</div>
              <div className="flex flex-col gap-1 p-6">
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{name}</span>
                <span className="text-web-small font-web-small text-text-muted">{role}</span>
                <span className="pt-2 text-web-small font-web-small text-text-secondary">{bio}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
