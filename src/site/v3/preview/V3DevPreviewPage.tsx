// Isolated development workbench for testing v3 website blueprints across pages,
// responsive viewports (Desktop 1440px, Tablet 768px, Mobile 390px), palettes, and typography pairings.
// Not linked from any public page, catalogue, or dashboard.

import { useCallback, useEffect, useRef, useState } from "react";
import { createDemoStudioDocument } from "../demoBlueprint";
import { createMaisonWebsiteDocument } from "../maisonBlueprint";
import { setSectionOption, setSectionStyle, updateDesign } from "../operations";
import { V3_FONT_PAIRINGS, V3_PALETTES } from "../theme";
import type { WebsiteDocumentV3 } from "../types";
import type { SectionSpacing, SiteTheme } from "../../sharedTypes";

type ViewportMode = "desktop" | "tablet" | "mobile";
type BlueprintChoiceId = "maison-architecture" | "alder-atelier";

const VIEWPORT_WIDTHS: Record<ViewportMode, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

const BLUEPRINT_OPTIONS: readonly {
  id: BlueprintChoiceId;
  label: string;
  createDoc: () => WebsiteDocumentV3;
}[] = [
  {
    id: "maison-architecture",
    label: "Maison (Architecture & Interiors)",
    createDoc: () => createMaisonWebsiteDocument(),
  },
  {
    id: "alder-atelier",
    label: "Alder Architecture (Demo)",
    createDoc: () => createDemoStudioDocument(),
  },
];

function resolveInitialBlueprintId(): BlueprintChoiceId {
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("blueprint");
    if (param === "alder" || param === "alder-atelier") {
      return "alder-atelier";
    }
  }
  return "maison-architecture";
}

function createDocumentForBlueprint(blueprintId: BlueprintChoiceId): WebsiteDocumentV3 {
  const entry = BLUEPRINT_OPTIONS.find((b) => b.id === blueprintId) ?? BLUEPRINT_OPTIONS[0];
  return entry.createDoc();
}

export default function V3DevPreviewPage() {
  const [blueprintId, setBlueprintId] = useState<BlueprintChoiceId>(() => resolveInitialBlueprintId());
  const [doc, setDoc] = useState<WebsiteDocumentV3>(() => createDocumentForBlueprint(resolveInitialBlueprintId()));
  const [pageId, setPageId] = useState<string>("page-home");
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [spacing, setSpacing] = useState<SectionSpacing>("roomy");
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const syncFrame = useCallback(
    (nextDoc: WebsiteDocumentV3, nextPageId: string) => {
      const target = iframeRef.current?.contentWindow;
      if (!target) return;
      target.postMessage(
        { type: "v3-preview:state", doc: nextDoc, pageId: nextPageId },
        window.location.origin,
      );
    },
    [],
  );

  useEffect(() => {
    syncFrame(doc, pageId);
  }, [doc, pageId, syncFrame]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data as { type?: string; pageId?: string } | null;
      if (!payload) return;
      if (payload.type === "v3-preview:ready") {
        syncFrame(doc, pageId);
      } else if (payload.type === "v3-preview:page-changed" && typeof payload.pageId === "string") {
        setPageId(payload.pageId);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [doc, pageId, syncFrame]);

  const switchBlueprint = (nextBlueprintId: BlueprintChoiceId) => {
    const nextDoc = createDocumentForBlueprint(nextBlueprintId);
    setBlueprintId(nextBlueprintId);
    setDoc(nextDoc);
    setPageId(nextDoc.homePageId);
    setSpacing("roomy");
  };

  const applyTheme = (theme: SiteTheme) => {
    setDoc((prev) => updateDesign(prev, { theme }));
  };

  const applyPalette = (paletteId: string) => {
    setDoc((prev) => updateDesign(prev, { paletteId }));
  };

  const applyFontPairing = (fontPairingId: string) => {
    setDoc((prev) => {
      const { headingFont: _dropped, ...rest } = prev.design;
      return updateDesign({ ...prev, design: rest }, { fontPairingId });
    });
  };

  const activePage = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const leadSection = activePage?.sections[0];
  const leadMediaKey =
    leadSection?.options && "mediaPosition" in leadSection.options
      ? "mediaPosition"
      : leadSection?.options && "mediaSide" in leadSection.options
        ? "mediaSide"
        : null;
  const leadAlignKey =
    leadSection?.options && "contentAlign" in leadSection.options ? "contentAlign" : null;

  const toggleLeadMediaSide = (side: "left" | "right") => {
    if (!activePage || !leadSection || !leadMediaKey) return;
    setDoc((prev) => setSectionOption(prev, activePage.id, leadSection.id, leadMediaKey, side));
  };

  const toggleLeadContentAlign = (align: "bottom-left" | "center") => {
    if (!activePage || !leadSection || !leadAlignKey) return;
    setDoc((prev) => setSectionOption(prev, activePage.id, leadSection.id, leadAlignKey, align));
  };

  const applySpacing = (nextSpacing: SectionSpacing) => {
    setSpacing(nextSpacing);
    if (!activePage) return;
    setDoc((prev) => {
      let updated = prev;
      for (const sec of activePage.sections) {
        if (sec.type === "core.hero") continue;
        updated = setSectionStyle(updated, activePage.id, sec.id, {
          ...(sec.style ?? {}),
          spacing: nextSpacing,
        });
      }
      return updated;
    });
  };

  const resetDocument = () => {
    const freshDoc = createDocumentForBlueprint(blueprintId);
    setDoc(freshDoc);
    setPageId(freshDoc.homePageId);
    setSpacing("roomy");
  };

  const activePaletteId = doc.design.paletteId ?? V3_PALETTES[0].id;
  const activePairingId = doc.design.fontPairingId ?? "quiet-luxury";
  const frameWidth = VIEWPORT_WIDTHS[viewport];

  return (
    <div className="flex min-h-screen flex-col bg-[#141413] text-[#eceae4]">
      {/* Internal Preview Controls */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#191918] px-4 py-2.5 text-xs">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium tracking-wide text-white/90">V3 Website Preview</span>

            {/* Blueprint Selector */}
            <label className="flex items-center gap-1.5 text-white/70">
              <span>Template</span>
              <select
                aria-label="Template blueprint"
                value={blueprintId}
                onChange={(e) => switchBlueprint(e.target.value as BlueprintChoiceId)}
                className="border border-white/15 bg-[#141413] px-2 py-1 text-white"
              >
                {BLUEPRINT_OPTIONS.map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Page Switch */}
            <div className="flex flex-wrap items-center border border-white/15" role="group" aria-label="Pages">
              {doc.pages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPageId(p.id)}
                  className={`px-2.5 py-1 transition-colors ${
                    pageId === p.id
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>

            {/* Viewport Switch */}
            <div className="flex items-center border border-white/15" role="group" aria-label="Viewport size">
              {(["desktop", "tablet", "mobile"] as const).map((vp) => (
                <button
                  key={vp}
                  type="button"
                  onClick={() => setViewport(vp)}
                  className={`px-2.5 py-1 capitalize transition-colors ${
                    viewport === vp
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {vp} ({VIEWPORT_WIDTHS[vp]})
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Light / Dark */}
            <div className="flex items-center border border-white/15" role="group" aria-label="Color mode">
              {(["light", "dark"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => applyTheme(t)}
                  className={`px-2 py-1 capitalize ${
                    doc.design.theme === t
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Palette */}
            <label className="flex items-center gap-1.5 text-white/70">
              <span>Palette</span>
              <select
                aria-label="Color palette"
                value={activePaletteId}
                onChange={(e) => applyPalette(e.target.value)}
                className="border border-white/15 bg-[#141413] px-2 py-1 text-white"
              >
                {V3_PALETTES.map((pal) => (
                  <option key={pal.id} value={pal.id}>
                    {pal.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Typography Pairing */}
            <label className="flex items-center gap-1.5 text-white/70">
              <span>Typography</span>
              <select
                aria-label="Typography pairing"
                value={activePairingId}
                onChange={(e) => applyFontPairing(e.target.value)}
                className="border border-white/15 bg-[#141413] px-2 py-1 text-white"
              >
                {V3_FONT_PAIRINGS.map((pair) => (
                  <option key={pair.id} value={pair.id}>
                    {pair.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Contextual hero option toggle when schema exposes placement/align */}
            {leadSection && leadMediaKey ? (
              <div className="flex items-center border border-white/15">
                <button
                  type="button"
                  onClick={() => toggleLeadMediaSide("right")}
                  className={`px-2 py-1 ${
                    leadSection.options?.[leadMediaKey] !== "left"
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70"
                  }`}
                >
                  Photo Right
                </button>
                <button
                  type="button"
                  onClick={() => toggleLeadMediaSide("left")}
                  className={`px-2 py-1 ${
                    leadSection.options?.[leadMediaKey] === "left"
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70"
                  }`}
                >
                  Photo Left
                </button>
              </div>
            ) : leadSection && leadAlignKey ? (
              <div className="flex items-center border border-white/15">
                <button
                  type="button"
                  onClick={() => toggleLeadContentAlign("bottom-left")}
                  className={`px-2 py-1 ${
                    leadSection.options?.[leadAlignKey] !== "center"
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70"
                  }`}
                >
                  Bottom-Left
                </button>
                <button
                  type="button"
                  onClick={() => toggleLeadContentAlign("center")}
                  className={`px-2 py-1 ${
                    leadSection.options?.[leadAlignKey] === "center"
                      ? "bg-white text-[#141413] font-medium"
                      : "text-white/70"
                  }`}
                >
                  Centered
                </button>
              </div>
            ) : null}

            {/* Spacing */}
            <label className="flex items-center gap-1.5 text-white/70">
              <span>Spacing</span>
              <select
                aria-label="Section spacing"
                value={spacing}
                onChange={(e) => applySpacing(e.target.value as SectionSpacing)}
                className="border border-white/15 bg-[#141413] px-2 py-1 text-white"
              >
                <option value="default">Default</option>
                <option value="roomy">Roomy</option>
                <option value="spacious">Spacious</option>
              </select>
            </label>

            <button
              type="button"
              onClick={resetDocument}
              className="border border-white/20 px-2.5 py-1 text-white/80 hover:border-white/50 hover:text-white"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Frame Host */}
      <main className="flex flex-1 justify-center overflow-x-auto bg-[#0f0f0e] p-4 sm:p-6">
        <div
          style={{ width: `${frameWidth}px`, maxWidth: "100%" }}
          className="flex min-h-[780px] flex-col overflow-hidden border border-white/15 bg-black shadow-2xl transition-[width] duration-200"
        >
          <iframe
            ref={iframeRef}
            title="Fastwebs v3 development preview"
            src={`/__v3-preview/frame?blueprint=${blueprintId}`}
            className="h-full min-h-[780px] w-full flex-1 border-0 bg-white"
          />
        </div>
      </main>
    </div>
  );
}
