// Subtle preview disclaimer rendered below the website's original footer on shared client previews only.
// Kept in normal document flow and adapted to both light/dark modes and active V3 palettes.

import type { CSSProperties } from "react";
import { resolveV3DesignVars, type WebsiteDocumentV3 } from "@/site/v3";

export function PreviewFooterNotice({ doc }: { doc: WebsiteDocumentV3 }) {
  const { bodyFont, vars } = resolveV3DesignVars(doc.design);
  const hasFixedMobileBar = Boolean(doc.chrome.mobileActionBar?.enabled);

  return (
    <aside
      aria-label="Preview disclaimer"
      data-preview-footer-notice="true"
      style={{ ...(vars as CSSProperties), fontFamily: bodyFont }}
      className={`w-full border-t border-solid border-[var(--v3-border)] bg-[var(--v3-bg)] px-5 text-[var(--v3-text-muted)] antialiased sm:px-8 lg:px-12 ${
        hasFixedMobileBar ? "pt-3 pb-[4.75rem] md:py-3" : "py-3"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[80rem] flex-col items-center justify-center gap-1.5 text-center text-xs leading-relaxed sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:text-left">
        <span>This is a preview of your brand’s website. not published yet.</span>
        <span className="whitespace-nowrap">
          Made with{" "}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-4 opacity-80 transition-opacity hover:opacity-100"
          >
            Fastwebs ↗
          </a>
        </span>
      </div>
    </aside>
  );
}
