// Reusable editorial poster header strip (core.header/editorial-strip).
// Single-row 3-zone header: uppercase condensed wordmark with optional degree mark,
// centered nav links with animated active underline, and optional right utility link + mobile drawer.

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { isLinkActiveForPage } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3 } from "../types";
import { V3BusinessLogo } from "./V3BusinessLogo";
import { V3Link } from "./V3Link";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) {
    return undefined;
  }
  return obj as unknown as LinkTargetV3;
}

export function V3HeaderEditorialStrip({ section, context }: V3SectionRenderProps) {
  const { doc, page, headerMode, interactive, onNavigate } = context;
  const [menuState, setMenuState] = useState<{ pageId: string; open: boolean }>({
    pageId: page.id,
    open: false,
  });
  const mobileOpen = menuState.pageId === page.id && menuState.open;
  const setMobileOpen = (open: boolean) => setMenuState({ pageId: page.id, open });
  const drawerId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);

  if (headerMode === "hidden") return null;

  const isSticky = section.options?.sticky !== false;
  const showWordmarkMark = section.options?.showWordmarkMark !== false;
  const navItems = headerMode === "minimal" ? doc.chrome.navigation.slice(0, 4) : doc.chrome.navigation;

  const primaryActionLabel = interpolateBrandTokens(readText(section.data, "primaryLabel"), doc.brand).trim();
  const primaryActionLink = asLinkTarget(section.data.primaryLink);
  const secondaryActionLabel = interpolateBrandTokens(readText(section.data, "secondaryLabel"), doc.brand).trim();
  const secondaryActionLink = asLinkTarget(section.data.secondaryLink);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!mobileOpen || event.key !== "Escape" || event.defaultPrevented) return;
    if (event.target instanceof Element && event.target.closest("[data-v3-inline-editor]")) return;
    event.preventDefault();
    setMobileOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  };

  return (
    <header
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="header"
      data-v3-header-mode={headerMode}
      className={`${
        isSticky ? "sticky top-0 z-30 backdrop-blur-md" : "relative z-20"
      } border-b border-[var(--v3-primary)]/30 bg-[var(--v3-bg)]/95 text-[var(--v3-primary)]`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <V3Link
          target={{ type: "page", value: doc.homePageId }}
          doc={doc}
          currentPageId={page.id}
          interactive={interactive}
          onNavigate={onNavigate}
          className="group inline-flex min-w-0 max-w-full items-baseline break-words uppercase tracking-[0.16em] text-[var(--v3-primary)] transition-opacity hover:opacity-85"
        >
          <V3BusinessLogo
            brand={doc.brand}
            imgClassName="h-7 w-auto max-w-[150px] object-contain shrink-0"
            renderName={() => (
              <span
                data-v3-field="brand.name"
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="min-w-0 max-w-full break-words text-xl font-normal leading-none sm:text-2xl"
              >
                {doc.brand.name}
                {showWordmarkMark ? (
                  <sup className="ml-0.5 text-[10px] font-sans font-semibold">°</sup>
                ) : null}
              </span>
            )}
          />
        </V3Link>

        {/* Zone 2: Centered Condensed Navigation */}
        {navItems.length > 0 ? (
          <nav
            aria-label="Primary navigation"
            style={{ fontFamily: "var(--v3-font-condensed)" }}
            className="hidden min-w-0 flex-wrap items-center gap-x-6 gap-y-1 text-[15px] uppercase tracking-[0.16em] md:flex lg:gap-9 lg:text-base"
          >
            {navItems.map((item) => {
              const active =
                isLinkActiveForPage(item.target, doc, page.id) ||
                Boolean(item.children?.some((c) => isLinkActiveForPage(c.target, doc, page.id)));
              return (
                <V3Link
                  key={item.id}
                  target={item.target}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  ariaCurrent={item.target.type === "page" && item.target.value === page.id ? "page" : undefined}
                  className={`group relative min-w-0 max-w-full break-words py-1 transition-colors ${
                    active ? "text-[var(--v3-primary)]" : "text-[var(--v3-primary)]/90 hover:text-[var(--v3-text)]"
                  }`}
                >
                  <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 h-[2px] bg-[var(--v3-primary)] transition-all duration-200 ${
                      active ? "w-full opacity-100" : "w-0 opacity-0 group-hover:w-full group-hover:opacity-60"
                    }`}
                  />
                </V3Link>
              );
            })}
          </nav>
        ) : null}

        {/* Zone 3: Utility Links & Mobile Toggle */}
        <div
          style={{ fontFamily: "var(--v3-font-condensed)" }}
          className="flex min-w-0 max-w-[55%] shrink-0 items-center gap-3 text-xs uppercase tracking-[0.14em] sm:gap-5 sm:text-[15px] lg:gap-7"
        >
          {headerMode !== "minimal" && primaryActionLabel && primaryActionLink ? (
            <V3Link
              target={primaryActionLink}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              dataField="primaryLink"
              className="hidden min-w-0 break-words py-1 text-[var(--v3-primary)] transition-colors hover:text-[var(--v3-text)] sm:inline-block"
            >
              <span data-v3-field="primaryLabel">{primaryActionLabel}</span>
            </V3Link>
          ) : null}

          {headerMode !== "minimal" && secondaryActionLabel && secondaryActionLink ? (
            <V3Link
              target={secondaryActionLink}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              dataField="secondaryLink"
              className="min-w-0 break-words border border-[var(--v3-primary)]/50 px-3 py-1 text-[var(--v3-primary)] transition-colors hover:bg-[var(--v3-primary)] hover:text-[var(--v3-on-primary)]"
            >
              <span data-v3-field="secondaryLabel">{secondaryActionLabel}</span>
            </V3Link>
          ) : null}

          <button
            ref={toggleRef}
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls={drawerId}
            onClick={() => setMobileOpen(!mobileOpen)}
            onKeyDown={handleKeyDown}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center text-[var(--v3-primary)] transition-colors hover:bg-[var(--v3-text)]/5 md:hidden"
          >
            {mobileOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        id={drawerId}
        hidden={!mobileOpen}
        onKeyDown={handleKeyDown}
        className="border-t border-[var(--v3-primary)]/25 bg-[var(--v3-bg)] md:hidden"
      >
        <nav
          aria-label="Mobile navigation"
          style={{ fontFamily: "var(--v3-font-condensed)" }}
          className="flex flex-col gap-1 px-5 py-4 text-lg uppercase tracking-[0.16em]"
        >
          <V3Link
            target={{ type: "page", value: doc.homePageId }}
            doc={doc}
            currentPageId={page.id}
            interactive={interactive}
            onNavigate={onNavigate}
            onAfterClick={() => setMobileOpen(false)}
            className={`py-2 transition-colors ${
              page.id === doc.homePageId ? "font-medium text-[var(--v3-primary)] underline underline-offset-4" : "text-[var(--v3-text)]/85 hover:text-[var(--v3-primary)]"
            }`}
          >
            Home
          </V3Link>
          {navItems.map((item) => {
            const active = isLinkActiveForPage(item.target, doc, page.id);
            return (
              <V3Link
                key={item.id}
                target={item.target}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                onAfterClick={() => setMobileOpen(false)}
                ariaCurrent={item.target.type === "page" && item.target.value === page.id ? "page" : undefined}
                className={`py-2 transition-colors ${
                  active ? "font-medium text-[var(--v3-primary)] underline underline-offset-4" : "text-[var(--v3-text)]/85 hover:text-[var(--v3-primary)]"
                }`}
              >
                <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
              </V3Link>
            );
          })}
          {primaryActionLabel && primaryActionLink ? (
            <div className="mt-2 border-t border-[var(--v3-primary)]/20 pt-3">
              <V3Link
                target={primaryActionLink}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                onAfterClick={() => setMobileOpen(false)}
                className="inline-block py-1 text-[var(--v3-primary)]"
              >
                <span data-v3-field="primaryLabel">{primaryActionLabel}</span>
              </V3Link>
            </div>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
