// Client-facing v3 Site Header component rendering core.header/navigation and core.header/minimal.
// Adheres to Top Bar Contract: single-row 3-zone structure, nowrap brand & CTA,
// accessible mobile drawer, 1-level dropdown children, and overlay/minimal/hidden chrome modes.

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { isLinkActiveForPage } from "../linkHelpers";
import { interpolateBrandTokens } from "../theme";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { LinkTargetV3, NavItemV3 } from "../types";
import { V3BusinessLogo } from "./V3BusinessLogo";
import { V3Button, type V3ButtonEnv } from "./V3Button";
import { V3HeaderEditorial } from "./V3HeaderEditorial";
import { V3GlassHeader } from "./V3GlassHeader";
import { V3HeaderEditorialStrip } from "./V3HeaderEditorialStrip";
import { V3Link } from "./V3Link";

function NavDesktopItem({
  item,
  props,
  isOverlay,
}: {
  item: NavItemV3;
  props: V3SectionRenderProps;
  isOverlay: boolean;
}) {
  const { doc, page, interactive, onNavigate } = props.context;
  const active =
    isLinkActiveForPage(item.target, doc, page.id) ||
    Boolean(item.children?.some((c) => isLinkActiveForPage(c.target, doc, page.id)));

  const linkColor = isOverlay
    ? active
      ? "text-white"
      : "text-white/80 hover:text-white"
    : active
      ? "text-[var(--v3-text)]"
      : "text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]";

  const activeUnderline = active
    ? isOverlay
      ? "underline underline-offset-8 decoration-white/85 decoration-[1.5px]"
      : "underline underline-offset-8 decoration-[var(--v3-accent)] decoration-[1.5px]"
    : "";

  if (!item.children?.length) {
    return (
      <V3Link
        target={item.target}
        doc={doc}
        currentPageId={page.id}
        interactive={interactive}
        onNavigate={onNavigate}
        ariaCurrent={item.target.type === "page" && item.target.value === page.id ? "page" : undefined}
        className={`whitespace-nowrap shrink-0 text-sm tracking-[0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v3-accent)] ${linkColor} ${activeUnderline}`}
      >
        <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
      </V3Link>
    );
  }

  return (
    <div className="group relative flex items-center">
      <V3Link
        target={item.target}
        doc={doc}
        currentPageId={page.id}
        interactive={interactive}
        onNavigate={onNavigate}
        ariaCurrent={item.target.type === "page" && item.target.value === page.id ? "page" : undefined}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-sm tracking-[0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v3-accent)] ${linkColor} ${activeUnderline}`}
      >
        <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="opacity-70">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </V3Link>
      <div className="pointer-events-none invisible absolute left-0 top-full pt-3 opacity-0 transition-all duration-150 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100">
        <div className="min-w-[200px] border border-[var(--v3-border)] bg-[var(--v3-bg)] py-2 shadow-sm">
          {item.children.map((child) => (
            <V3Link
              key={child.id}
              target={child.target}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              className="block whitespace-nowrap px-4 py-2 text-sm text-[var(--v3-text-muted)] transition-colors hover:bg-[var(--v3-surface)] hover:text-[var(--v3-text)]"
            >
              <span data-v3-field={`nav.${child.id}.label`}>{child.label}</span>
            </V3Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function V3Header(props: V3SectionRenderProps) {
  const { section, variant, context } = props;
  const { doc, page, headerMode, interactive, onNavigate } = context;
  const [menuState, setMenuState] = useState<{ pageId: string; open: boolean }>({
    pageId: page.id,
    open: false,
  });
  const mobileOpen = menuState.pageId === page.id && menuState.open;
  const setMobileOpen = (open: boolean) => setMenuState({ pageId: page.id, open });
  const mobileDrawerId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const handleMenuKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!mobileOpen || event.key !== "Escape" || event.defaultPrevented) return;
    if (event.target instanceof Element && event.target.closest("[data-v3-inline-editor]")) return;
    event.preventDefault();
    setMobileOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  };
  const toggleProps = {
    ref: toggleRef,
    "aria-label": mobileOpen ? "Close navigation menu" : "Open navigation menu",
    "aria-expanded": mobileOpen,
    "aria-controls": mobileDrawerId,
    onClick: () => setMobileOpen(!mobileOpen),
    onKeyDown: handleMenuKeyDown,
  };


  if (headerMode === "hidden") return null;

  if (variant.id === "editorial-strip") {
    return <V3HeaderEditorialStrip {...props} />;
  }

  const pillNavigation = variant.id === "minimal" && section.options?.pillNavigation === true;
  const isOverlay = headerMode === "overlay";
  const isMinimalOverride = headerMode === "minimal";
  const isSticky = !isOverlay && section.options?.sticky === true;
  const showPhone =
    !isMinimalOverride &&
    variant.id !== "minimal" &&
    section.options?.showPhone === true &&
    Boolean(doc.brand.phone.trim());

  const rawTagline = typeof section.data.tagline === "string" ? section.data.tagline.trim() : "";
  const tagline = rawTagline ? interpolateBrandTokens(rawTagline, doc.brand) : "";
  const taglineLayout =
    variant.id === "minimal"
      ? section.options?.taglineLayout === "stacked" || section.options?.taglineLayout === "inline"
        ? section.options.taglineLayout
        : "hidden"
      : "inline";
  const isStackedTagline = taglineLayout === "stacked" && Boolean(tagline) && !isMinimalOverride;
  const isMinimalMobileToggle = variant.id === "minimal" && section.options?.mobileToggleStyle === "minimal";

  const ctaSlot = variant.buttons?.find((b) => b.id === "cta");
  const effectiveCtaSlot = ctaSlot
    ? isOverlay
      ? { ...ctaSlot, onInverse: true }
      : ctaSlot
    : undefined;
  const ctaFallbackLink = section.data.ctaLink as LinkTargetV3 | undefined;

  const buttonEnv: V3ButtonEnv = {
    section,
    variant,
    doc,
    currentPageId: page.id,
    interactive,
    onNavigate,
  };

  const navItems = isMinimalOverride
    ? doc.chrome.navigation.slice(0, 4)
    : doc.chrome.navigation;

  const mobileDrawer = (
    <div
      id={mobileDrawerId}
      hidden={!mobileOpen}
      onKeyDown={handleMenuKeyDown}
      className="border-t border-[var(--v3-border)] bg-[var(--v3-bg)] text-[var(--v3-text)] lg:hidden"
    >
      <nav aria-label="Mobile navigation" className="mx-auto max-w-[var(--v3-content-max)] px-5 py-5 sm:px-8">
        <ul className="divide-y divide-[var(--v3-border)]">
          {navItems.map((item) => {
            const active = isLinkActiveForPage(item.target, doc, page.id);
            return (
              <li key={item.id} className="py-2">
                <V3Link
                  target={item.target}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  onAfterClick={() => setMobileOpen(false)}
                  ariaCurrent={item.target.type === "page" && item.target.value === page.id ? "page" : undefined}
                  className={`flex min-h-[44px] items-center justify-between text-base ${
                    active ? "font-medium text-[var(--v3-text)]" : "text-[var(--v3-text-muted)]"
                  }`}
                >
                  <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
                  {active ? (
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--v3-accent)]">
                      Current
                    </span>
                  ) : null}
                </V3Link>
                {variant.id !== "minimal" && item.children?.length ? (
                  <ul className="mt-1 space-y-1 border-l border-[var(--v3-border)] pl-4 pb-2">
                    {item.children.map((child) => (
                      <li key={child.id}>
                        <V3Link
                          target={child.target}
                          doc={doc}
                          currentPageId={page.id}
                          interactive={interactive}
                          onNavigate={onNavigate}
                          onAfterClick={() => setMobileOpen(false)}
                          className="flex min-h-[40px] items-center text-sm text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]"
                        >
                          <span data-v3-field={`nav.${child.id}.label`}>{child.label}</span>
                        </V3Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>

        {(showPhone || (!isMinimalOverride && ctaSlot)) ? (
          <div className="mt-5 flex flex-col gap-3 border-t border-[var(--v3-border)] pt-5">
            {showPhone ? (
              <V3Link
                target={{ type: "phone", value: doc.brand.phone }}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className="text-sm text-[var(--v3-text-muted)]"
              >
                <span data-v3-field="brand.phone">{doc.brand.phone}</span>
              </V3Link>
            ) : null}
            {!isMinimalOverride && ctaSlot ? (
              <V3Button
                slot={{ ...ctaSlot, onInverse: false }}
                env={buttonEnv}
                fallbackLink={ctaFallbackLink}
                className="w-full"
              />
            ) : null}
          </div>
        ) : null}
      </nav>
    </div>
  );

  if (variant.id === "floating-glass") {
    return <V3GlassHeader props={props} navItems={navItems} renderDesktopNavItem={item=><NavDesktopItem key={item.id} item={item} props={props} isOverlay={isOverlay}/>}
      mobileDrawer={mobileDrawer} toggleProps={toggleProps} mobileOpen={mobileOpen} isOverlay={isOverlay} isSticky={isSticky} isMinimalOverride={isMinimalOverride}/>;
  }
  if (variant.id === "editorial-centered" || variant.id === "inset-frame") {
    return (
      <V3HeaderEditorial
        props={props}
        navItems={navItems}
        tagline={tagline}
        showPhone={showPhone}
        isOverlay={isOverlay}
        isMinimalOverride={isMinimalOverride}
        isSticky={isSticky}
        buttonEnv={buttonEnv}
        ctaSlot={effectiveCtaSlot}
        ctaFallbackLink={ctaFallbackLink}
        mobileOpen={mobileOpen}
        toggleProps={toggleProps}
        renderDesktopNavItem={(item) => (
          <NavDesktopItem key={item.id} item={item} props={props} isOverlay={isOverlay} />
        )}
        mobileDrawer={mobileDrawer}
      />
    );
  }

  const hasDesktopCta =
    !isMinimalOverride &&
    Boolean(effectiveCtaSlot) &&
    typeof section.data[effectiveCtaSlot!.labelKey] === "string" &&
    Boolean((section.data[effectiveCtaSlot!.labelKey] as string).trim());
  const showDesktopActionCluster = showPhone || hasDesktopCta;

  const headerPositionClass = isOverlay
    ? "absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/60 via-black/30 to-transparent"
    : isSticky
      ? "sticky top-0 z-30 border-b border-[var(--v3-border)] bg-[var(--v3-bg)]/95 backdrop-blur-sm"
      : variant.id === "minimal"
        ? "relative z-20 bg-[var(--v3-bg)]"
        : "relative z-20 border-b border-[var(--v3-border)] bg-[var(--v3-bg)]";

  return (
    <header
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="header"
      data-v3-header-mode={headerMode}
      className={`${headerPositionClass} ${pillNavigation ? "v3-ed-pill-header" : ""}`}
    >
      <div className="mx-auto flex w-full max-w-[var(--v3-content-max)] items-center justify-between gap-6 px-5 py-4 sm:px-8 sm:py-5 lg:px-12">
        {/* Zone 1: Brand Mark */}
        <div className="flex min-w-0 items-baseline gap-4">
          <V3Link
            target={{ type: "page", value: doc.homePageId }}
            doc={doc}
            currentPageId={page.id}
            interactive={interactive}
            onNavigate={onNavigate}
            className={`inline-flex items-center whitespace-nowrap shrink-0 ${section.options?.wordmarkScale === "prominent" && variant.id === "navigation" ? "text-3xl lg:text-4xl leading-none" : "text-lg sm:text-xl"} font-medium tracking-[-0.015em] ${
              isOverlay
                ? "text-white"
                : variant.id === "minimal"
                  ? "text-[var(--v3-primary)]"
                  : "text-[var(--v3-text)]"
            }`}
          >
            <V3BusinessLogo
              brand={doc.brand}
              imgClassName="h-7 sm:h-8 w-auto max-w-[160px] object-contain shrink-0"
              renderName={() =>
                isStackedTagline ? (
                  <span className="flex flex-col leading-none">
                    <span
                      data-v3-field="brand.name"
                      style={{ fontFamily: "var(--v3-font-display)" }}
                      className="text-[18px] sm:text-[19px] font-semibold tracking-[-0.025em]"
                    >
                      {doc.brand.name}
                    </span>
                    <span
                      data-v3-field="tagline"
                      className={`mt-1 text-[10.5px] font-normal tracking-[0.01em] ${
                        isOverlay ? "text-white/80" : "text-[var(--v3-text-muted)]"
                      }`}
                    >
                      {tagline}
                    </span>
                  </span>
                ) : (
                  <span data-v3-field="brand.name" style={{ fontFamily: "var(--v3-font-display)" }}>
                    {doc.brand.name}
                  </span>
                )
              }
            />
          </V3Link>
          {taglineLayout === "inline" && !isMinimalOverride && tagline ? (
            <span
              data-v3-field="tagline"
              className={`hidden xl:inline-block whitespace-nowrap border-l pl-4 text-[11px] uppercase tracking-[0.14em] ${
                isOverlay
                  ? "border-white/30 text-white/75"
                  : "border-[var(--v3-border)] text-[var(--v3-text-muted)]"
              }`}
            >
              {tagline}
            </span>
          ) : null}
        </div>

        {/* Zone 2: Primary Desktop Navigation */}
        {navItems.length > 0 ? (
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8"
          >
            {navItems.map((item) => (
              <NavDesktopItem key={item.id} item={item} props={props} isOverlay={isOverlay} />
            ))}
          </nav>
        ) : null}

        {/* Zone 3: Action Cluster & Mobile Toggle */}
        <div
          className={`flex items-center gap-4 shrink-0 ${
            showDesktopActionCluster ? "" : "lg:hidden"
          }`}
        >
          {showPhone ? (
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

          {!isMinimalOverride && effectiveCtaSlot ? (
            <div className="hidden sm:block shrink-0">
              <V3Button
                slot={effectiveCtaSlot}
                env={buttonEnv}
                fallbackLink={ctaFallbackLink}
              />
            </div>
          ) : null}

          <button
            type="button"
            {...toggleProps}
            className={`inline-flex h-11 w-11 items-center justify-center transition-colors lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)] ${
              isMinimalMobileToggle
                ? isOverlay
                  ? "border-0 bg-transparent text-white hover:opacity-80"
                  : "border-0 bg-transparent text-[var(--v3-text)] hover:bg-[var(--v3-surface)] rounded-md"
                : isOverlay
                  ? "border border-white/35 bg-black/25 text-white hover:bg-black/45"
                  : "border border-[var(--v3-border)] bg-transparent text-[var(--v3-text)] hover:bg-[var(--v3-surface)]"
            }`}
          >
            {mobileOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Accessible Mobile & Tablet Drawer */}
      {mobileDrawer}
    </header>
  );
}
