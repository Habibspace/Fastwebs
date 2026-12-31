import type { PublishedEnquiryTransport } from "../forms/published";
// Top-level v3 Website Renderer.
// Renders exclusively from WebsiteDocumentV3 + selected pageId (zero runtime blueprint lookup).
// Applies scoped CSS design variables, global chrome + page overrides, graceful fallbacks for
// unknown/unregistered sections, multi-page / anchor navigation, and optional Build Mode selection.

import { preferredScrollBehavior } from "../scrollBehavior";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { resolveEffectivePageChrome, type ResolvedV3Destination } from "./blueprint";
import { resolveCuratedComposition } from "./composition";
import { resolveThemeFinish, THEME_FINISH_CSS } from "./themeFinishes";
import { CURATED_COMPOSITION_CSS } from "./compositionStyles";
import { V3Link } from "./components/V3Link";
import { V3MediaBrandContext } from "./components/V3MediaBrandContext";
import { observeV3Entrances } from "./entranceMotion";
import { hasVisibleMobileActions } from "./linkHelpers";
import type { V3ComponentRegistry } from "./registry";
import type { V3RendererRegistry, V3SectionRenderContext } from "./renderRegistry";
import { defaultV3Registry } from "./starterSchemas";
import { defaultV3RendererRegistry } from "./starterRenderers";
import { resolveV3DesignVars, resolveV3SectionVars } from "./theme";
import { resolveV3ActiveFonts, resolveV3GoogleFontsHref, resolveV3LocalFontHrefs } from "./typography";
import { findPreferredFieldElement, isElementVisible } from "./preview/contextualGeometry";
import { decorationFieldKey, isDecorationOptionKey } from "./preview/decorationControls";
import { observeEditorialScroll } from "./editorialScroll";
import { resolveSectionEntranceV3, type PageDocumentV3, type SectionInstanceV3, type WebsiteDocumentV3 } from "./types";

const ACTIVE_FONTS_LINK_ATTR = "data-v3-active-fonts";

function useActiveV3Fonts(href: string | null) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const existing = document.head.querySelector(`link[${ACTIVE_FONTS_LINK_ATTR}="true"]`) as HTMLLinkElement | null;
    if (!href) {
      if (existing) existing.remove();
      return;
    }
    if (existing) {
      if (existing.href !== href) existing.href = href;
      return;
    }
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute(ACTIVE_FONTS_LINK_ATTR, "true");
    document.head.appendChild(link);
  }, [href]);
}

/** Selected local OFL face descriptors only. Actual face downloads stay browser-driven. */
function useActiveV3LocalFonts(key: string) {
  useLayoutEffect(() => {
    const active = key ? key.split("|") : [];
    const links = Array.from(document.head.querySelectorAll<HTMLLinkElement>("link[data-v3-active-local-font]"));
    for (const link of links) if (!active.includes(link.dataset.v3ActiveLocalFont ?? "")) link.remove();
    for (const href of active) {
      if (links.some(link => link.dataset.v3ActiveLocalFont === href)) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.v3ActiveLocalFont = href;
      document.head.appendChild(link);
    }
  }, [key]);
}

export interface V3WebsiteRendererProps {
  doc: WebsiteDocumentV3;
  pageId?: string;
  schemaRegistry?: V3ComponentRegistry;
  rendererRegistry?: V3RendererRegistry;
  interactive?: boolean;
  /** Visitor routes opt in; editing and internal previews stay static. */
  visitorEntrances?: boolean;
  /** Canonical public concept URL for a template embedded in the viewer. */
  shareUrl?: string;
  /** Supplied only by a future published website entry point. All existing routes omit it. */
  publishedEnquiries?: PublishedEnquiryTransport;
  /** Return true when an embedding host owns both navigation and scrolling. */
  onNavigate?: (destination: ResolvedV3Destination) => boolean | void;
  onNavigatePage?: (nextPageId: string, sectionId?: string) => void;
  autoHeight?: boolean;
  className?: string;
  /** Build Mode: sections (header, body, footer) become clickable & highlight when selected. */
  selectable?: boolean;
  selectedSectionId?: string | null;
  selectedFieldKey?: string | null;
  selectedButtonSlotId?: string | null;
  onSelectSection?: (sectionId: string, fieldKey: string | null, buttonSlotId?: string | null) => void;
}

function resolveTargetPage(doc: WebsiteDocumentV3, pageId: string | undefined): PageDocumentV3 | undefined {
  if (pageId) {
    const exact = doc.pages.find((p) => p.id === pageId);
    if (exact) return exact;
  }
  return doc.pages.find((p) => p.id === doc.homePageId) ?? doc.pages[0];
}

function UnknownSectionFallback({ section }: { section: SectionInstanceV3 }) {
  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-fallback="true"
      className="border-y border-[var(--v3-border)] bg-[var(--v3-surface)] px-5 py-10 text-center text-sm text-[var(--v3-text-muted)]"
    >
      <p className="mx-auto max-w-md">
        Section <span className="font-medium text-[var(--v3-text)]">{section.type}</span> (
        {section.variant}) cannot be displayed in this renderer.
      </p>
    </section>
  );
}

export function V3WebsiteRenderer({
  doc,
  pageId,
  schemaRegistry = defaultV3Registry,
  rendererRegistry = defaultV3RendererRegistry,
  interactive = true,
  visitorEntrances = false,
  shareUrl,
  publishedEnquiries,
  onNavigate,
  onNavigatePage,
  autoHeight = false,
  className = "",
  selectable = false,
  selectedSectionId = null,
  selectedFieldKey = null,
  selectedButtonSlotId = null,
  onSelectSection,
}: V3WebsiteRendererProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const page = resolveTargetPage(doc, pageId);
  const { scheme, bodyFont, vars } = resolveV3DesignVars(doc.design);
  const activeFontsHref = resolveV3GoogleFontsHref(doc.design);
  const activeFonts = resolveV3ActiveFonts(doc.design);
  const typography = doc.design.typography;
  useActiveV3Fonts(activeFontsHref);
  useActiveV3LocalFonts(resolveV3LocalFontHrefs(doc.design).join("|"));

  const selectionEnabled = Boolean(selectable && onSelectSection);
  const motionOff = doc.motion === "off";
  const entrancesEnabled = !motionOff && visitorEntrances && interactive && !selectable;
  const activePageId = page?.id;
  const entranceKey = entrancesEnabled
    ? page?.sections.flatMap((section) => {
        const entrance = resolveSectionEntranceV3(section);
        if (entrance?.kind === "section") return [`${section.id}:${entrance.preset}`];
        if (entrance?.kind === "elements") {
          return Object.entries(entrance.recipe).map(([slot, effect]) => `${section.id}:${slot}:${effect}:${entrance.choreography ?? ""}`);
        }
        return [];
      }).join(",")
    : undefined;
  const entrancePageRef = useRef<{ websiteId: string; pageId?: string; seen: Set<string> } | null>(null);

  useEffect(() => {
    if (entrancePageRef.current?.websiteId !== doc.websiteId || entrancePageRef.current.pageId !== activePageId) {
      entrancePageRef.current = { websiteId: doc.websiteId, pageId: activePageId, seen: new Set() };
    }
    if (rootRef.current && entranceKey) {
      return observeV3Entrances(rootRef.current, entrancePageRef.current.seen);
    }
  }, [doc.websiteId, activePageId, entranceKey]);

  const scrollMotionKey = entrancesEnabled ? page?.sections.filter(section =>
    section.options?.scrollPhoto === "drift" || section.options?.scrollPhoto === "focus" || section.options?.storyLayout === "sticky-steps"
  ).map(section => `${section.id}:${section.variant}:${section.options?.scrollPhoto ?? ""}:${section.options?.storyLayout ?? ""}:${Array.isArray(section.data.items) ? section.data.items.length : 0}`).join(",") : undefined;
  useEffect(() => {
    if (rootRef.current && scrollMotionKey) return observeEditorialScroll(rootRef.current, autoHeight);
  }, [scrollMotionKey, autoHeight, activePageId, doc.websiteId]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prevTargets = root.querySelectorAll<HTMLElement>(
      "[data-v3-selectable-target], [data-v3-section-selected], [data-v3-field-selected]",
    );
    for (const el of prevTargets) {
      el.removeAttribute("data-v3-selectable-target");
      el.removeAttribute("data-v3-section-selected");
      el.removeAttribute("data-v3-field-selected");
    }

    if (!selectionEnabled) return;

    const wrappers = root.querySelectorAll<HTMLElement>("[data-v3-section-wrapper]");
    for (const wrapper of wrappers) {
      const secId = wrapper.getAttribute("data-v3-section-wrapper");
      const targetEl =
        wrapper.querySelector<HTMLElement>("[data-v3-section-id]") ??
        (wrapper.firstElementChild as HTMLElement | null);
      if (!targetEl) continue;

      targetEl.setAttribute("data-v3-selectable-target", "true");
      if (secId && selectedSectionId && secId === selectedSectionId) {
        targetEl.setAttribute("data-v3-section-selected", "true");
        let fieldEl: HTMLElement | null = null;
        if (selectedButtonSlotId) {
          const slots = Array.from(targetEl.querySelectorAll<HTMLElement>("[data-button-slot]")).filter(
            (el) => el.getAttribute("data-button-slot") === selectedButtonSlotId,
          );
          fieldEl = slots.find(isElementVisible) ?? slots[0] ?? null;
        }
        if (!fieldEl && selectedFieldKey) {
          fieldEl = findPreferredFieldElement(targetEl, selectedFieldKey);
        }
        if (fieldEl) fieldEl.setAttribute("data-v3-field-selected", "true");
      }
    }
  }, [selectionEnabled, selectedSectionId, selectedFieldKey, selectedButtonSlotId, doc, page?.id]);

  if (!page) {
    return (
      <div
        data-v3-website-id={doc.websiteId}
        data-v3-theme={scheme}
        style={{ ...(vars as CSSProperties), fontFamily: bodyFont }}
        className={`flex ${autoHeight ? "min-h-[320px]" : "min-h-screen"} items-center justify-center bg-[var(--v3-bg)] px-6 text-center text-[var(--v3-text)] ${className}`}
      >
        <p className="text-sm text-[var(--v3-text-muted)]">No pages are available in this website.</p>
      </div>
    );
  }

  const chromeModes = resolveEffectivePageChrome(doc, page.id);

  const handleNavigate = (dest: ResolvedV3Destination) => {
    if (onNavigate?.(dest)) return;
    if (dest.kind === "page") {
      onNavigatePage?.(dest.pageId);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: preferredScrollBehavior(motionOff) });
      }
      return;
    }
    if (dest.kind === "section") {
      if (dest.pageId === page.id && typeof document !== "undefined") {
        const el = document.getElementById(dest.sectionId);
        if (el) el.scrollIntoView({ behavior: preferredScrollBehavior(motionOff), block: "start" });
      } else {
        onNavigatePage?.(dest.pageId, dest.sectionId);
      }
    }
  };

  const context: V3SectionRenderContext = {
    doc,
    page,
    headerMode: chromeModes.header,
    footerMode: chromeModes.footer,
    interactive: selectionEnabled ? false : interactive,
    visitorMotion: entrancesEnabled && !autoHeight,
    decorativeMotion: entrancesEnabled,
    ...(shareUrl ? { shareUrl } : {}),
    publishedEnquiries: !selectionEnabled && interactive ? publishedEnquiries : undefined,
    onNavigate: handleNavigate,
  };

  const handleSectionCaptureClick = (sectionId: string) => (e: MouseEvent<HTMLDivElement>) => {
    if (!selectionEnabled || !onSelectSection) return;
    e.preventDefault();
    e.stopPropagation();
    const target = e.target as HTMLElement | null;
    const buttonEl = target?.closest?.("[data-button-slot]") as HTMLElement | null;
    const buttonSlotId = buttonEl?.getAttribute("data-button-slot") ?? null;
    const fieldEl = buttonEl ?? (target?.closest?.("[data-v3-field]") as HTMLElement | null);
    const decoEl =
      !buttonEl && !fieldEl
        ? (target?.closest?.("[data-v3-decoration]") as HTMLElement | null)
        : null;
    const rawDecoKey = decoEl?.getAttribute("data-v3-decoration") ?? "";
    const fieldKey =
      fieldEl?.getAttribute("data-v3-field") ??
      (isDecorationOptionKey(rawDecoKey) ? decorationFieldKey(rawDecoKey) : null);
    onSelectSection(sectionId, fieldKey, buttonSlotId);
  };

  const renderSectionNode = (section: SectionInstanceV3, isBody = false) => {
    const variant = schemaRegistry.getVariant(section.type, section.variant);
    const Renderer = rendererRegistry.getRenderer(section.type, section.variant);
    const entrance = entrancesEnabled && isBody && variant && Renderer
      ? resolveSectionEntranceV3(section)
      : undefined;
    const innerContent =
      !variant || !Renderer ? (
        <UnknownSectionFallback key={section.id} section={section} />
      ) : (
        <Renderer
          key={section.id}
          section={section}
          variant={variant}
          context={context}
          elementMotion={entrance?.kind === "elements" ? entrance.recipe : undefined}
          elementChoreography={entrance?.kind === "elements" ? entrance.choreography : undefined}
        />
      );

    const baseSectionVars = resolveV3SectionVars(doc.design, section.style);
    const finish = resolveThemeFinish(doc.design, section, variant);
    const sectionVars = Object.keys(finish.vars).length ? { ...baseSectionVars, ...finish.vars } : baseSectionVars;
    const motion = entrance?.kind === "section" ? entrance.preset : undefined;
    const curated = resolveCuratedComposition(section.options, variant);
    const sculptedSurface = !curated.active && variant && section.options?.sculptedSurface === true && variant.options?.some(option => option.key === "sculptedSurface") ? variant.id : undefined;
    const rendered = sectionVars || motion || sculptedSurface ? (
      <div
        key={section.id}
        style={sectionVars as CSSProperties}
        data-v3-sculpted={sculptedSurface}
        data-v3-theme-finish={finish.finish}
        data-v3-compact={finish.compact ? "" : undefined}
        data-v3-section-tone={sectionVars ? section.style?.tone ?? "default" : undefined}
        data-v3-entrance={motion}
        data-v3-entrance-id={motion ? section.id : undefined}
      >
        {innerContent}
      </div>
    ) : (
      innerContent
    );

    if (!selectionEnabled) {
      return rendered;
    }

    return (
      <div
        key={section.id}
        data-v3-section-wrapper={section.id}
        onClickCapture={handleSectionCaptureClick(section.id)}
        style={{ cursor: "pointer" }}
        className="contents"
      >
        {rendered}
      </div>
    );
  };

  const mobileActionBar = doc.chrome.mobileActionBar;
  const showMobileBar = hasVisibleMobileActions(doc);

  const autoHeightVars = autoHeight
    ? ({
        "--v3-hero-immersive-min": "620px",
        "--v3-hero-immersive-min-sm": "672px",
        "--v3-cta-banner-min": "432px",
        "--v3-cta-banner-min-sm": "480px",
      } as CSSProperties)
    : undefined;

  return (
    <V3MediaBrandContext.Provider value={doc.brand}>
    <div
      ref={rootRef}
      data-v3-website-id={doc.websiteId}
      data-v3-page-id={page.id}
      data-v3-motion-off={motionOff ? "" : undefined}
      data-v3-type-fit={typography || activeFonts.pairing.creative || doc.brand.name.length > 28 ? "" : undefined}
      data-v3-type-display={activeFonts.creativeDisplay ? "" : undefined}
      data-v3-type-heading={activeFonts.overrideHeading ? "" : undefined}
      data-v3-type-accent={activeFonts.accentFontId ? "" : undefined}
      data-v3-type-display-weight={typography?.displayWeight !== undefined ? "" : undefined}
      data-v3-type-heading-weight={typography?.headingWeight !== undefined ? "" : undefined}
      data-v3-type-scale={typography?.scale}
      data-v3-type-tracking={typography?.tracking}
      data-v3-type-leading={typography?.leading}
      data-v3-visitor-entrances={entrancesEnabled && page.sections.some(
        (section) => section.type === "core.hero" && (section.variant === "immersive" || section.variant === "depth-layer") && section.options?.showArrival === true && !section.motion,
      ) ? "" : undefined}
      data-v3-theme={scheme}
      data-v3-auto-height={autoHeight ? "true" : undefined}
      data-v3-selectable-preview={selectionEnabled ? "true" : undefined}
      style={{ ...(vars as CSSProperties), ...autoHeightVars, fontFamily: bodyFont }}
      className={`relative flex ${autoHeight ? "min-h-0" : "min-h-screen"} w-full flex-col bg-[var(--v3-bg)] text-[var(--v3-text)] antialiased selection:bg-[var(--v3-accent)] selection:text-[var(--v3-on-accent)] ${className}`}
    >
      {page.sections.some(section => resolveCuratedComposition(section.options, schemaRegistry.getVariant(section.type, section.variant)).active) ? (
        <style data-v3-composition-styles="">{CURATED_COMPOSITION_CSS}</style>
      ) : null}
      {page.sections.some(section => (section.options?.surfaceFinish && section.options.surfaceFinish !== "original") || section.options?.sectionDensity === "compact" || (section.options?.photoScrim && section.options.photoScrim !== "original")) ? <style data-v3-theme-finish-styles="">{THEME_FINISH_CSS}</style> : null}
      {selectionEnabled ? (
        <style>{`
          [data-v3-selectable-preview="true"] [data-v3-selectable-target="true"]:hover {
            outline: 1.5px dashed rgba(37, 99, 235, 0.55);
            outline-offset: -2px;
          }
          [data-v3-selectable-preview="true"] [data-v3-section-selected="true"] {
            outline: 2px solid #2563eb !important;
            outline-offset: -2px !important;
            box-shadow: none;
          }
          [data-v3-selectable-preview="true"] [data-v3-field-selected="true"] {
            outline: 1.5px dashed #2563eb;
            outline-offset: 3px;
          }
          [data-v3-selectable-preview="true"] [data-v3-field-selected="true"]:not([class*="rounded-"]) {
            border-radius: 3px;
          }
          [data-v3-selectable-preview="true"] [data-v3-decoration] {
            position: relative;
            display: inline-block;
            cursor: pointer;
          }
          [data-v3-selectable-preview="true"] [data-v3-decoration]::after {
            content: "";
            position: absolute;
            inset: -6px -4px;
          }
          [data-v3-selectable-preview="true"] [data-v3-decoration]:hover {
            outline: 1.5px dashed rgba(37, 99, 235, 0.55);
            outline-offset: 3px;
            border-radius: 2px;
          }
        `}</style>
      ) : null}

      {chromeModes.header !== "hidden" ? renderSectionNode(doc.chrome.header) : null}

      <main className="flex-1">
        {page.sections.map((section) => renderSectionNode(section, true))}
      </main>

      {chromeModes.footer !== "hidden" ? renderSectionNode(doc.chrome.footer) : null}

      {showMobileBar && mobileActionBar ? (
        <div
          data-v3-role="mobile-action-bar"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[var(--v3-border)] bg-[var(--v3-bg)]/95 px-4 py-2.5 backdrop-blur-sm md:hidden"
        >
          {mobileActionBar.phoneAction && doc.brand.phone.trim() ? (
            <V3Link
              target={{ type: "phone", value: doc.brand.phone }}
              doc={doc}
              currentPageId={page.id}
              interactive={selectionEnabled ? false : interactive}
              onNavigate={handleNavigate}
              className="flex min-h-[40px] flex-1 items-center justify-center border border-[var(--v3-border-strong)] px-3 text-xs font-medium text-[var(--v3-text)]"
            >
              Call
            </V3Link>
          ) : null}
          {mobileActionBar.primaryLabel?.trim() ? (
            <V3Link
              target={mobileActionBar.primaryTarget ?? { type: "page", value: doc.homePageId }}
              doc={doc}
              currentPageId={page.id}
              interactive={selectionEnabled ? false : interactive}
              onNavigate={handleNavigate}
              className="flex min-h-[40px] flex-1 items-center justify-center bg-[var(--v3-primary)] px-3 text-xs font-medium text-[var(--v3-on-primary)]"
            >
              {mobileActionBar.primaryLabel}
            </V3Link>
          ) : null}
        </div>
      ) : null}
    </div>
    </V3MediaBrandContext.Provider>
  );
}
