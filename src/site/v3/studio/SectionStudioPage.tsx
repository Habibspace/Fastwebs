// Isolated Internal Section Studio workbench (dev-only).
// Dynamically discovers every registered component and variant from defaultV3Registry and
// defaultV3RendererRegistry, renders the selected section in the real v3 preview iframe,
// and exposes schema-driven live controls via PropertiesPanel.
// Zero Subframe or external UI-kit dependencies.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { updateDesign } from "../operations";
import { defaultV3RendererRegistry } from "../starterRenderers";
import { defaultV3Registry } from "../starterSchemas";
import { V3_FONT_PAIRINGS } from "../typography";
import type { ComponentRoleV3, WebsiteDocumentV3 } from "../types";
import { PropertiesPanel, type StudioInspectorTab } from "./PropertiesPanel";
import { createStudioDocumentForComponent } from "./sampleData";
import { discoverStudioCatalog, findStudioVariant, type StudioCatalog } from "./studioModel";
import { getInspectedSection } from "./studioOperations";

type ViewportMode = "desktop" | "tablet" | "mobile";
type RoleFilter = "all" | ComponentRoleV3;

const VIEWPORT_WIDTHS: Record<ViewportMode, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

function resolveInitialSelection(catalog: StudioCatalog): { type: string; variantId: string } {
  const galleryComp = catalog.components.find((c) => c.type === "core.gallery");
  const defaultComp = galleryComp ?? catalog.components.find((c) => c.type === "core.hero") ?? catalog.components[0];
  const preferredVariant =
    defaultComp.variants.find((v) => v.variantId === "curated-mosaic") ?? defaultComp.variants[0];

  if (typeof window === "undefined") {
    return { type: defaultComp.type, variantId: preferredVariant.variantId };
  }

  const params = new URLSearchParams(window.location.search);
  const reqType = params.get("component") ?? defaultComp.type;
  const matchedComp = catalog.components.find((c) => c.type === reqType) ?? defaultComp;
  const reqVariant = params.get("variant");
  const matchedVariant = reqVariant
    ? matchedComp.variants.find((v) => v.variantId === reqVariant)
    : matchedComp.type === defaultComp.type
      ? preferredVariant
      : matchedComp.variants[0];

  return {
    type: matchedComp.type,
    variantId: (matchedVariant ?? matchedComp.variants[0]).variantId,
  };
}

export default function SectionStudioPage() {
  const catalog = useMemo(
    () => discoverStudioCatalog(defaultV3Registry, defaultV3RendererRegistry),
    [],
  );

  const initialSelection = useMemo(() => resolveInitialSelection(catalog), [catalog]);
  const initialComponent =
    catalog.components.find((c) => c.type === initialSelection.type) ?? catalog.components[0];

  const [selectedType, setSelectedType] = useState<string>(initialSelection.type);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialSelection.variantId);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [fitToView, setFitToView] = useState<boolean>(true);
  const [inspectorTab, setInspectorTab] = useState<StudioInspectorTab>("content");
  const [stageWidth, setStageWidth] = useState<number>(0);
  const [frameHeight, setFrameHeight] = useState<number>(720);

  const [bundle, setBundle] = useState(() =>
    createStudioDocumentForComponent(initialSelection.type, initialSelection.variantId, {
      applyRecommendedSample: true,
    }),
  );

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageMeasureRef = useRef<HTMLDivElement | null>(null);

  const syncFrame = useCallback((nextDoc: WebsiteDocumentV3, nextPageId: string) => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage(
      { type: "v3-preview:state", doc: nextDoc, pageId: nextPageId },
      window.location.origin,
    );
  }, []);

  useEffect(() => {
    syncFrame(bundle.doc, bundle.pageId);
  }, [bundle, syncFrame]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data as { type?: string; height?: number } | null;
      if (payload?.type === "v3-preview:ready") {
        syncFrame(bundle.doc, bundle.pageId);
      } else if (
        payload?.type === "v3-preview:height" &&
        typeof payload.height === "number" &&
        Number.isFinite(payload.height)
      ) {
        setFrameHeight(Math.max(420, Math.ceil(payload.height)));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [bundle, syncFrame]);

  useEffect(() => {
    const el = stageMeasureRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextWidth = Math.floor(el.getBoundingClientRect().width);
      if (nextWidth > 0) setStageWidth(nextWidth);
    };

    updateWidth();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectComponentVariant = (type: string, variantId: string) => {
    setSelectedType(type);
    setSelectedVariantId(variantId);
    setBundle((prev) =>
      createStudioDocumentForComponent(type, variantId, {
        theme: prev.doc.design.theme,
        applyRecommendedSample: true,
      }),
    );
  };

  const inspectedSection = getInspectedSection(
    bundle.doc,
    bundle.role,
    bundle.pageId,
    bundle.sectionId,
  );

  const activeVariantId = inspectedSection?.variant ?? selectedVariantId;
  const activeComponent = catalog.components.find((c) => c.type === selectedType) ?? initialComponent;
  const activeVariantEntry =
    findStudioVariant(catalog, activeComponent.type, activeVariantId) ?? activeComponent.variants[0];

  const handleChangeDoc = (nextDoc: WebsiteDocumentV3) => {
    setBundle((prev) => {
      const nextInspected = getInspectedSection(nextDoc, prev.role, prev.pageId, prev.sectionId);
      if (nextInspected && nextInspected.variant !== selectedVariantId) {
        setSelectedVariantId(nextInspected.variant);
      }
      return { ...prev, doc: nextDoc };
    });
  };

  const resetCurrentSection = () => {
    setBundle((prev) =>
      createStudioDocumentForComponent(activeComponent.type, activeVariantEntry.variantId, {
        theme: prev.doc.design.theme,
        paletteId: prev.doc.design.paletteId,
        fontPairingId: prev.doc.design.fontPairingId,
        brand: prev.doc.brand,
        applyRecommendedSample: false,
      }),
    );
  };

  const loadVariantSampleDesign = (variantIdOverride?: string) => {
    const targetVariantId = variantIdOverride ?? activeVariantEntry.variantId;
    setBundle((prev) =>
      createStudioDocumentForComponent(activeComponent.type, targetVariantId, {
        theme: prev.doc.design.theme,
        applyRecommendedSample: true,
      }),
    );
  };

  const resetDesign = () => {
    setBundle((prev) => ({
      ...prev,
      doc: updateDesign(prev.doc, {
        theme: "light",
        paletteId: "travertine-ink",
        fontPairingId: V3_FONT_PAIRINGS[0].id,
      }),
    }));
  };

  const frameWidth = VIEWPORT_WIDTHS[viewport];
  const scale =
    fitToView && stageWidth > 0 && frameWidth > stageWidth
      ? Math.max(0.2, stageWidth / frameWidth)
      : 1;
  const scaledWidth = Math.round(frameWidth * scale);
  const scaledHeight = Math.round(frameHeight * scale);
  const scalePct = Math.round(scale * 100);

  const activePairingLabel =
    V3_FONT_PAIRINGS.find((p) => p.id === bundle.doc.design.fontPairingId)?.label ??
    V3_FONT_PAIRINGS[0].label;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#111110] text-[#eceae4]">
      {/* Top Studio Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#171715] px-4 text-xs">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-semibold tracking-wide text-white whitespace-nowrap">
            Section Studio
          </span>
          <span className="hidden sm:inline-block h-3.5 w-[1px] bg-white/15" aria-hidden="true" />
          <span className="hidden xl:inline-block truncate text-white/55 tabular-nums">
            {catalog.totalComponents} components · {catalog.renderedVariants}/{catalog.totalVariants} rendered
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Viewport */}
          <div className="flex items-center border border-white/12 bg-[#111110]">
            {(
              [
                { id: "desktop", label: "Desktop 1440" },
                { id: "tablet", label: "Tablet 768" },
                { id: "mobile", label: "Mobile 390" },
              ] as const
            ).map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewport(vp.id)}
                className={`px-2.5 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  viewport === vp.id
                    ? "bg-white font-medium text-[#141311]"
                    : "text-white/65 hover:text-white"
                }`}
              >
                {vp.label}
              </button>
            ))}
          </div>

          {/* Fit to View / 100% Scale Toggle */}
          <div className="flex items-center border border-white/12 bg-[#111110]">
            <button
              type="button"
              data-studio-fit="fit"
              onClick={() => setFitToView(true)}
              className={`px-2 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                fitToView ? "bg-white font-medium text-[#141311]" : "text-white/65 hover:text-white"
              }`}
            >
              Fit
            </button>
            <button
              type="button"
              data-studio-fit="actual"
              onClick={() => setFitToView(false)}
              className={`px-2 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                !fitToView ? "bg-white font-medium text-[#141311]" : "text-white/65 hover:text-white"
              }`}
            >
              100%
            </button>
          </div>

          {/* Light / Dark */}
          <div className="flex items-center border border-white/12 bg-[#111110]">
            {(["light", "dark"] as const).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() =>
                  handleChangeDoc(updateDesign(bundle.doc, { theme }))
                }
                className={`px-2.5 py-1 text-[11px] capitalize transition-colors whitespace-nowrap shrink-0 ${
                  bundle.doc.design.theme === theme
                    ? "bg-white font-medium text-[#141311]"
                    : "text-white/65 hover:text-white"
                }`}
              >
                {theme}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-studio-load-sample="true"
            onClick={() => loadVariantSampleDesign()}
            className="border border-white/15 px-2.5 py-1 text-[11px] text-white/85 transition-colors hover:border-[#d9865b] hover:text-white whitespace-nowrap shrink-0"
          >
            Load Sample
          </button>

          <button
            type="button"
            onClick={resetCurrentSection}
            className="border border-white/15 px-2.5 py-1 text-[11px] text-white/80 transition-colors hover:border-white/40 hover:text-white whitespace-nowrap shrink-0"
          >
            Reset Section
          </button>

          <button
            type="button"
            onClick={resetDesign}
            className="border border-white/15 px-2.5 py-1 text-[11px] text-white/80 transition-colors hover:border-white/40 hover:text-white whitespace-nowrap shrink-0"
          >
            Reset Design
          </button>

          <a
            href="/__v3-preview"
            className="border border-[#d9865b]/50 bg-[#d9865b]/12 px-2.5 py-1 text-[11px] font-medium text-[#f3efe7] transition-colors hover:bg-[#d9865b]/25 whitespace-nowrap shrink-0"
          >
            V3 Site Preview
          </a>
        </div>
      </header>

      {/* Main 3-Pane Studio Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_340px]">
        {/* Left Sidebar: Dynamic Component & Variant Browser */}
        <aside className="flex min-h-0 flex-col border-b border-white/10 bg-[#151513] lg:border-b-0 lg:border-r">
          <div className="border-b border-white/10 px-3 py-2.5">
            <div className="grid grid-cols-4 border border-white/10 bg-[#111110]">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "header", label: "Head" },
                  { id: "body", label: "Body" },
                  { id: "footer", label: "Foot" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRoleFilter(f.id)}
                  className={`py-1 text-[11px] transition-colors whitespace-nowrap ${
                    roleFilter === f.id
                      ? "bg-white font-medium text-[#141311]"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-3">
            {catalog.tiers.map((tierGroup) => {
              const filtered = tierGroup.components.filter(
                (c) => roleFilter === "all" || c.role === roleFilter,
              );
              if (filtered.length === 0) return null;

              return (
                <div key={tierGroup.tier} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                      {tierGroup.label}
                    </span>
                    <span className="tabular-nums text-[10px] text-white/35">
                      {filtered.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {filtered.map((comp) => {
                      const isSelectedComp = comp.type === activeComponent.type;
                      return (
                        <div
                          key={comp.type}
                          className={`border transition-colors ${
                            isSelectedComp
                              ? "border-white/20 bg-[#1d1d1a]"
                              : "border-white/8 bg-[#141412]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              selectComponentVariant(comp.type, comp.variants[0].variantId)
                            }
                            className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[#eceae4]">
                                {comp.label}
                              </p>
                              <p className="truncate text-[10px] text-white/45">{comp.type}</p>
                            </div>
                            <span className="shrink-0 tabular-nums text-[10px] text-white/50">
                              {comp.variantCount}v
                            </span>
                          </button>

                          <div className="border-t border-white/8 px-1.5 py-1.5 space-y-1">
                            {comp.variants.map((v) => {
                              const isActiveVar =
                                isSelectedComp && v.variantId === activeVariantEntry.variantId;
                              return (
                                <button
                                  key={v.variantId}
                                  type="button"
                                  data-studio-variant={`${comp.type}/${v.variantId}`}
                                  onClick={() => selectComponentVariant(comp.type, v.variantId)}
                                  className={`flex w-full items-center justify-between gap-2 px-2 py-1 text-left text-[11px] transition-colors ${
                                    isActiveVar
                                      ? "bg-[#d9865b]/20 text-white font-medium"
                                      : "text-white/65 hover:bg-white/5 hover:text-white"
                                  }`}
                                >
                                  <span className="truncate">{v.variantLabel}</span>
                                  <span
                                    className={`shrink-0 text-[9px] uppercase tracking-[0.06em] ${
                                      v.isRendered ? "text-emerald-300/85" : "text-amber-300/80"
                                    }`}
                                  >
                                    {v.isRendered ? "Live" : "Schema"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Canvas: Isolated Responsive Section Frame */}
        <main className="flex min-h-0 flex-col bg-[#0d0d0c]">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#131312] px-4 py-2 text-[11px] text-white/60">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-[#eceae4] truncate">
                {activeComponent.label} / {activeVariantEntry.variantLabel}
              </span>
              <span className="text-white/30">·</span>
              <span className="truncate text-white/50">
                {bundle.doc.brand.name} · {activePairingLabel}
              </span>
            </div>
            <span data-studio-viewport-status="true" className="shrink-0 tabular-nums text-white/50">
              {frameWidth}px · {scalePct}% · {bundle.doc.design.theme}
            </span>
          </div>

          {!activeVariantEntry.isRendered ? (
            <div className="border-b border-amber-400/20 bg-amber-400/8 px-4 py-2 text-[11px] text-amber-200/90">
              Schema-only component: registered in schema registry without a React renderer yet.
              Inspect and test all schema fields, options, and validation in the properties panel.
            </div>
          ) : null}

          <div data-studio-stage="true" className="flex-1 overflow-auto p-4 sm:p-6">
            <div ref={stageMeasureRef} className="w-full">
              <div
                data-studio-frame-shell="true"
                style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
                className="relative mx-auto overflow-hidden border border-white/15 bg-white shadow-2xl"
              >
                <div
                  style={{
                    width: `${frameWidth}px`,
                    height: `${frameHeight}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                >
                  <iframe
                    ref={iframeRef}
                    title="Fastwebs Section Studio preview"
                    src="/__v3-preview/frame?studio=1"
                    style={{ width: `${frameWidth}px`, height: `${frameHeight}px` }}
                    className="block border-0 bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Right Panel: Schema-Driven Properties Inspector */}
        <div className="min-h-0 overflow-hidden">
          {inspectedSection ? (
            <PropertiesPanel
              doc={bundle.doc}
              pageId={bundle.pageId}
              section={inspectedSection}
              role={bundle.role}
              variant={activeVariantEntry.variant}
              allVariants={activeComponent.variants.map((v) => v.variant)}
              isRendered={activeVariantEntry.isRendered}
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              onChangeDoc={handleChangeDoc}
              onLoadSample={() => loadVariantSampleDesign()}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
