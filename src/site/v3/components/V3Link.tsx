// Safe link anchor helper for navigation links, quick links, and service/card detail links.
// Resolves destinations centrally through resolveV3LinkTarget; degrades cleanly to plain <span> if missing/unsafe.

import type React from "react";
import { resolveV3LinkTarget, type ResolvedV3Destination } from "../blueprint";
import { buildV3DestinationHref } from "../linkHelpers";
import type { LinkTargetV3, WebsiteDocumentV3 } from "../types";

export interface V3LinkProps {
  target: LinkTargetV3 | undefined;
  doc: WebsiteDocumentV3;
  currentPageId: string;
  interactive: boolean;
  onNavigate?: (destination: ResolvedV3Destination) => void;
  className?: string;
  children: React.ReactNode;
  ariaCurrent?: React.AriaAttributes["aria-current"];
  onAfterClick?: () => void;
  dataField?: string;
}

export function V3Link({
  target,
  doc,
  currentPageId,
  interactive,
  onNavigate,
  className = "",
  children,
  ariaCurrent,
  onAfterClick,
  dataField,
}: V3LinkProps) {
  const dest = resolveV3LinkTarget(target, doc, currentPageId);
  if (!dest) {
    return (
      <span className={className} data-v3-field={dataField}>
        {children}
      </span>
    );
  }

  const href = buildV3DestinationHref(dest);
  const isExternal = dest.kind === "href" && dest.external;

  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      aria-current={ariaCurrent}
      onClick={(e) => {
        if (!interactive) {
          e.preventDefault();
          return;
        }
        onAfterClick?.();
        if (onNavigate && (dest.kind === "page" || dest.kind === "section")) {
          e.preventDefault();
          onNavigate(dest);
        }
      }}
      className={className}
      data-v3-field={dataField}
    >
      {children}
    </a>
  );
}
