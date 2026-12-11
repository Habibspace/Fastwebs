// Editorial & Architectural Header variants (Milestone 3B):
// - core.header/editorial-centered: Centered brand wordmark, balanced wrapping navigation rail,
//   optional left descriptor, restrained CTA, and fine editorial divider.
// - core.header/inset-frame: Inset architectural rectangular bar with intentional outer margins,
//   sharp 0px border, and structured grid partitions.

import type React from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { ButtonSlotSpec, LinkTargetV3, NavItemV3 } from "../types";
import { V3BusinessLogo } from "./V3BusinessLogo";
import { V3Button, type V3ButtonEnv } from "./V3Button";
import { V3Link } from "./V3Link";

export interface V3EditorialHeaderContext {
  props: V3SectionRenderProps;
  navItems: readonly NavItemV3[];
  tagline: string;
  showPhone: boolean;
  isOverlay: boolean;
  isMinimalOverride: boolean;
  isSticky: boolean;
  buttonEnv: V3ButtonEnv;
  ctaSlot?: ButtonSlotSpec;
  ctaFallbackLink?: LinkTargetV3;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  mobileDrawerId: string;
  renderDesktopNavItem: (item: NavItemV3) => React.ReactNode;
  mobileDrawer: React.ReactNode;
}

function MobileMenuToggle({
  mobileOpen,
  mobileDrawerId,
  onToggle,
  isOverlay,
}: {
  mobileOpen: boolean;
  mobileDrawerId: string;
  onToggle: () => void;
  isOverlay: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
      aria-expanded={mobileOpen}
      aria-controls={mobileDrawerId}
      onClick={onToggle}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center border transition-colors lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)] ${
        isOverlay
          ? "border-white/35 bg-black/25 text-white hover:bg-black/45"
          : "border-[var(--v3-border)] bg-transparent text-[var(--v3-text)] hover:bg-[var(--v3-surface)]"
      }`}
    >
      {mobileOpen ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      ) : (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      )}
    </button>
  );
}

export function V3HeaderEditorial(ctx: V3EditorialHeaderContext): React.JSX.Element | null {
  const {
    props,
    navItems,
    tagline,
    showPhone,
    isOverlay,
    isMinimalOverride,
    isSticky,
    buttonEnv,
    ctaSlot,
    ctaFallbackLink,
    mobileOpen,
    setMobileOpen,
    mobileDrawerId,
    renderDesktopNavItem,
    mobileDrawer,
  } = ctx;
  const { section, variant, context } = props;
  const { doc, page, headerMode, interactive, onNavigate } = context;

  if (variant.id === "editorial-centered") {
    const showDivider = section.options?.showDivider !== false;
    const headerPositionClass = isOverlay
      ? "absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/72 via-black/40 to-transparent text-white"
      : isSticky
        ? "sticky top-0 z-30 border-b border-[var(--v3-border)] bg-[var(--v3-bg)]/95 backdrop-blur-sm text-[var(--v3-text)]"
        : "relative z-20 border-b border-[var(--v3-border)] bg-[var(--v3-bg)] text-[var(--v3-text)]";

    const dividerClass = isOverlay ? "border-white/20" : "border-[var(--v3-border)]";
    const leftMetaText = tagline || (showPhone ? doc.brand.phone : "");

    return (
      <header
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="header"
        data-v3-header-mode={headerMode}
        className={headerPositionClass}
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          {/* Masthead row: Left descriptor | Centered wordmark | Restrained CTA & Mobile trigger */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-4 sm:gap-6 sm:py-5">
            {/* Left Descriptor Zone */}
            <div className="min-w-0 flex items-center">
              {!isMinimalOverride && leftMetaText ? (
                tagline ? (
                  <span
                    data-v3-field="tagline"
                    className={`hidden lg:inline-block truncate max-w-[28ch] text-[11px] uppercase tracking-[0.16em] ${
                      isOverlay ? "text-white/75" : "text-[var(--v3-text-muted)]"
                    }`}
                  >
                    {tagline}
                  </span>
                ) : (
                  <V3Link
                    target={{ type: "phone", value: doc.brand.phone }}
                    doc={doc}
                    currentPageId={page.id}
                    interactive={interactive}
                    onNavigate={onNavigate}
                    className={`hidden lg:inline-block truncate max-w-[24ch] text-[11px] tracking-[0.06em] ${
                      isOverlay
                        ? "text-white/80 hover:text-white"
                        : "text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]"
                    }`}
                  >
                    <span data-v3-field="brand.phone">{doc.brand.phone}</span>
                  </V3Link>
                )
              ) : null}
            </div>

            {/* Centered Brand Wordmark */}
            <div className="min-w-0 flex justify-center">
              <V3Link
                target={{ type: "page", value: doc.homePageId }}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className={`inline-flex max-w-full items-center justify-center text-center text-xl sm:text-2xl font-medium tracking-[-0.015em] ${
                  isOverlay ? "text-white" : "text-[var(--v3-text)]"
                }`}
              >
                <V3BusinessLogo
                  brand={doc.brand}
                  imgClassName="h-7 sm:h-8 w-auto max-w-[160px] object-contain shrink-0"
                  renderName={() => (
                    <span
                      data-v3-field="brand.name"
                      className="max-w-[22ch] sm:max-w-[32ch] truncate"
                      style={{ fontFamily: "var(--v3-font-display)" }}
                    >
                      {doc.brand.name}
                    </span>
                  )}
                />
              </V3Link>
            </div>

            {/* Right Action Zone */}
            <div className="flex items-center justify-end gap-3 shrink-0">
              {!isMinimalOverride && showPhone && tagline ? (
                <V3Link
                  target={{ type: "phone", value: doc.brand.phone }}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  className={`hidden xl:inline-block whitespace-nowrap text-xs tracking-[0.04em] ${
                    isOverlay
                      ? "text-white/80 hover:text-white"
                      : "text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]"
                  }`}
                >
                  <span data-v3-field="brand.phone">{doc.brand.phone}</span>
                </V3Link>
              ) : null}

              {!isMinimalOverride && ctaSlot ? (
                <div className="hidden sm:block shrink-0">
                  <V3Button slot={ctaSlot} env={buttonEnv} fallbackLink={ctaFallbackLink} />
                </div>
              ) : null}

              <MobileMenuToggle
                mobileOpen={mobileOpen}
                mobileDrawerId={mobileDrawerId}
                onToggle={() => setMobileOpen(!mobileOpen)}
                isOverlay={isOverlay}
              />
            </div>
          </div>

          {/* Centered Desktop Navigation Rail */}
          {navItems.length > 0 ? (
            <nav
              aria-label="Primary navigation"
              className={`hidden lg:flex flex-wrap items-center justify-center gap-x-8 gap-y-2 py-3 ${
                showDivider ? `border-t ${dividerClass}` : ""
              }`}
            >
              {navItems.map((item) => renderDesktopNavItem(item))}
            </nav>
          ) : null}
        </div>

        {mobileDrawer}
      </header>
    );
  }

  if (variant.id === "inset-frame") {
    const showDividers = section.options?.showDividers !== false;

    const outerWrapperClass = isOverlay
      ? "absolute inset-x-0 top-0 z-30 pointer-events-none px-4 pt-3 sm:px-6 sm:pt-4 lg:px-10 lg:pt-5"
      : isSticky
        ? "sticky top-0 z-30 pointer-events-none px-4 py-3 sm:px-6 sm:py-4 lg:px-10 lg:py-4"
        : "relative z-20 px-4 py-3 sm:px-6 sm:py-4 lg:px-10 lg:py-4 bg-transparent";

    const frameSurfaceClass = isOverlay
      ? "border border-white/30 bg-[#141311]/78 backdrop-blur-md text-white"
      : "border border-[var(--v3-border-strong)] bg-[var(--v3-bg)]/95 backdrop-blur-sm text-[var(--v3-text)]";

    const partitionColor = isOverlay ? "border-white/20" : "border-[var(--v3-border)]";

    return (
      <header
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="header"
        data-v3-header-mode={headerMode}
        className={outerWrapperClass}
      >
        <div
          className={`pointer-events-auto mx-auto w-full max-w-[var(--v3-content-max)] ${frameSurfaceClass}`}
        >
          <div className="flex min-h-[58px] items-stretch justify-between">
            {/* Brand Cell */}
            <div
              className={`flex min-w-0 items-center px-4 py-3 sm:px-6 ${
                showDividers ? `lg:border-r ${partitionColor}` : ""
              }`}
            >
              <V3Link
                target={{ type: "page", value: doc.homePageId }}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className={`inline-flex max-w-full items-center text-base sm:text-lg font-medium tracking-[-0.015em] ${
                  isOverlay ? "text-white" : "text-[var(--v3-text)]"
                }`}
              >
                <V3BusinessLogo
                  brand={doc.brand}
                  imgClassName="h-6 sm:h-7 w-auto max-w-[140px] object-contain shrink-0"
                  renderName={() => (
                    <span
                      data-v3-field="brand.name"
                      className="max-w-[20ch] sm:max-w-[26ch] truncate"
                      style={{ fontFamily: "var(--v3-font-display)" }}
                    >
                      {doc.brand.name}
                    </span>
                  )}
                />
              </V3Link>
            </div>

            {/* Center Architectural Nav Rail */}
            {navItems.length > 0 ? (
              <nav
                aria-label="Primary navigation"
                className="hidden lg:flex flex-1 flex-wrap items-center justify-center gap-x-7 gap-y-2 px-6 py-3 min-w-0"
              >
                {navItems.map((item) => renderDesktopNavItem(item))}
              </nav>
            ) : (
              <div className="hidden lg:block flex-1" aria-hidden="true" />
            )}

            {/* Right Action Cell */}
            <div
              className={`flex shrink-0 items-center gap-3 px-3 py-2 sm:px-5 ${
                showDividers ? `lg:border-l ${partitionColor}` : ""
              }`}
            >
              {!isMinimalOverride && showPhone ? (
                <V3Link
                  target={{ type: "phone", value: doc.brand.phone }}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  className={`hidden md:inline-block whitespace-nowrap text-xs tracking-[0.04em] ${
                    isOverlay
                      ? "text-white/85 hover:text-white"
                      : "text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]"
                  }`}
                >
                  <span data-v3-field="brand.phone">{doc.brand.phone}</span>
                </V3Link>
              ) : null}

              {!isMinimalOverride && ctaSlot ? (
                <div className="hidden sm:block shrink-0">
                  <V3Button slot={ctaSlot} env={buttonEnv} fallbackLink={ctaFallbackLink} />
                </div>
              ) : null}

              <MobileMenuToggle
                mobileOpen={mobileOpen}
                mobileDrawerId={mobileDrawerId}
                onToggle={() => setMobileOpen(!mobileOpen)}
                isOverlay={isOverlay}
              />
            </div>
          </div>

          {/* Mobile Drawer stays framed directly inside the architectural enclosure */}
          {mobileDrawer}
        </div>
      </header>
    );
  }

  return null;
}
