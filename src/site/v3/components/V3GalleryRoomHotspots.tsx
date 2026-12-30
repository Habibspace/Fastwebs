import { nextTabIndex } from "../rovingTabs";
// Reusable architectural room study gallery with interactive hotspots (core.gallery/room-hotspots).
// Supports two layouts via section.options.layout:
// - "feature": Home room carousel with prev/next arrows and interactive pins.
// - "studio": Full room study view with room tabs, pin inspection, architectural notes, and pieces grid.
// Hotspots are stored as editable multiline strings: "Name|Spec|$Price|xPercent,yPercent".

import { useState } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

interface ParsedHotspot {
  id: string;
  name: string;
  spec: string;
  price: string;
  xPercent: number;
  yPercent: number;
}

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function readItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) {
    return undefined;
  }
  return obj as unknown as LinkTargetV3;
}

function parseHotspots(raw: unknown): ParsedHotspot[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw
    .split("\n")
    .map((line, idx) => {
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length < 4) return null;
      const [name, spec, price, coords] = parts;
      const [xStr, yStr] = coords.split(",").map((c) => c.trim());
      const xPercent = Math.min(92, Math.max(8, Number(xStr) || 50));
      const yPercent = Math.min(90, Math.max(10, Number(yStr) || 50));
      if (!name) return null;
      return { id: `hs-${idx}`, name, spec: spec ?? "", price: price ?? "", xPercent, yPercent };
    })
    .filter((entry): entry is ParsedHotspot => entry !== null);
}

export function V3GalleryRoomHotspots({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const layout = section.options?.layout === "studio" ? "studio" : "feature";
  const items = readItems(section.data.items);
  const [activeRoomIdx, setActiveRoomIdx] = useState(0);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);

  const safeIdx = items.length > 0 ? Math.min(activeRoomIdx, items.length - 1) : 0;
  const room = items[safeIdx];

  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const footerCtaLabel = interpolateBrandTokens(readText(section.data, "footerCtaLabel"), doc.brand);
  const footerCtaLink = asLinkTarget(section.data.footerCtaLink);

  if (!room) return null;

  const title = typeof room.title === "string" ? interpolateBrandTokens(room.title, doc.brand) : "";
  const location = typeof room.location === "string" ? interpolateBrandTokens(room.location, doc.brand) : "";
  const dateLabel = typeof room.dateLabel === "string" ? room.dateLabel : "";
  const notes = typeof room.notes === "string" ? interpolateBrandTokens(room.notes, doc.brand) : "";
  const hotspots = parseHotspots(room.hotspots);
  const activeHotspot = hotspots.find((h) => h.id === activeHotspotId) ?? null;

  const goPrev = () => {
    setActiveHotspotId(null);
    setActiveRoomIdx((prev) => (prev - 1 + items.length) % items.length);
  };
  const goNext = () => {
    setActiveHotspotId(null);
    setActiveRoomIdx((prev) => (prev + 1) % items.length);
  };

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full border-t border-[var(--v3-border)] bg-[var(--v3-bg)] py-12 text-[var(--v3-text)] sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-12">
        {(heading.trim() || intro.trim()) ? (
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--v3-border)] pb-6 sm:pb-8 md:flex-row md:items-end">
            {heading.trim() ? (
              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)" }}
                className="text-[clamp(2rem,4.4vw,3.75rem)] font-medium tracking-tight text-[var(--v3-text)]"
              >
                {heading}
              </h2>
            ) : null}
            {intro.trim() ? (
              <p
                data-v3-field="intro"
                className="max-w-md text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base md:text-right"
              >
                {intro}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Room Tabs (studio layout) */}
        {layout === "studio" && items.length > 1 ? (
          <div role={interactive ? "tablist" : undefined} aria-label={interactive ? "Room scenes" : undefined} className="mt-6 flex flex-wrap gap-2">
            {items.map((entry, idx) => {
              const entryTitle = typeof entry.title === "string" ? interpolateBrandTokens(entry.title, doc.brand) : "";
              const active = idx === safeIdx;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setActiveRoomIdx(idx);
                    setActiveHotspotId(null);
                  }}
                  id={interactive ? `${section.id}-room-tab-${idx}` : undefined}
                  role={interactive ? "tab" : undefined} aria-selected={interactive ? active : undefined}
                  aria-controls={interactive ? `${section.id}-room-panel` : undefined}
                  aria-pressed={!interactive ? active : undefined}
                  tabIndex={interactive ? (active ? 0 : -1) : undefined}
                  onKeyDown={interactive ? event => {
                    const next = nextTabIndex(event.key, idx, items.length);
                    if (next === undefined) return;
                    event.preventDefault(); setActiveRoomIdx(next); setActiveHotspotId(null); event.currentTarget.ownerDocument.getElementById(`${section.id}-room-tab-${next}`)?.focus();
                  } : undefined}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className={`cursor-pointer border px-4 py-2 text-xs uppercase tracking-[0.16em] transition-colors sm:text-sm ${
                    active
                      ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
                      : "border-[var(--v3-border-strong)] bg-[var(--v3-surface)] text-[var(--v3-text)] hover:border-[var(--v3-primary)]"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")} · {entryTitle}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Main Interactive Room Frame */}
        <div id={interactive && layout === "studio" && items.length > 1 ? `${section.id}-room-panel` : undefined} role={interactive && layout === "studio" && items.length > 1 ? "tabpanel" : undefined} aria-labelledby={interactive && layout === "studio" && items.length > 1 ? `${section.id}-room-tab-${safeIdx}` : undefined} className="relative mt-8 bg-[var(--v3-surface-muted)] shadow-[0_16px_48px_rgba(0,0,0,0.06)]">
          <div className="relative">
            <V3Media disableArtDirection
              media={room.image}
              fieldKey={`items[${safeIdx}].image`}
              loading="lazy"
              sizes="(min-width: 1280px) 1344px, calc(100vw - 32px)"
              className="aspect-[16/9] w-full bg-[var(--v3-surface-muted)]"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/10" />

            {/* Hotspot Pins */}
            {hotspots.map((spot) => {
              const isActive = activeHotspotId === spot.id;
              return (
                <div
                  key={spot.id}
                  style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                >
                  <button
                    type="button"
                    onClick={() => setActiveHotspotId(isActive ? null : spot.id)}
                    onMouseEnter={() => setActiveHotspotId(spot.id)}
                    aria-label={`${spot.name}, ${spot.price}`}
                    aria-expanded={isActive}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white shadow-md transition-transform ${
                      isActive
                        ? "scale-115 bg-[var(--v3-primary)] text-white"
                        : "bg-[#1A1A1A]/85 text-white hover:scale-110 hover:bg-[var(--v3-primary)]"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-white" />
                  </button>

                  {isActive ? (
                    <div className="pointer-events-auto absolute bottom-full left-1/2 mb-2.5 w-52 -translate-x-1/2 border border-[var(--v3-border-strong)] bg-[var(--v3-bg)]/95 p-3 text-left text-[var(--v3-text)] shadow-xl backdrop-blur-xs">
                      <p
                        style={{ fontFamily: "var(--v3-font-serif)" }}
                        className="text-sm font-medium leading-snug"
                      >
                        {spot.name}
                      </p>
                      {spot.spec ? (
                        <p className="mt-0.5 text-[11px] text-[var(--v3-text-muted)]">{spot.spec}</p>
                      ) : null}
                      {spot.price ? (
                        <p
                          style={{ fontFamily: "var(--v3-font-condensed)" }}
                          className="mt-1.5 text-sm tracking-wider text-[var(--v3-primary)] tabular-nums"
                        >
                          {spot.price}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {/* Room Caption Bar */}
            <div className="pointer-events-none absolute right-0 bottom-0 left-0 flex items-end justify-between bg-gradient-to-t from-black/65 via-black/25 to-transparent p-4 text-white sm:p-6">
              <div>
                <p
                  data-v3-field={`items[${safeIdx}].title`}
                  style={{ fontFamily: "var(--v3-font-serif)" }}
                  className="text-lg font-normal sm:text-2xl"
                >
                  {title}
                </p>
                <p
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mt-0.5 text-xs uppercase tracking-[0.16em] text-white/85 sm:text-sm"
                >
                  <span className="inline-flex items-center gap-1">
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span data-v3-field={`items[${safeIdx}].location`}>{location}</span>
                  </span>
                  {dateLabel ? (
                    <>
                      {" · "}
                      <span data-v3-field={`items[${safeIdx}].dateLabel`}>{dateLabel}</span>
                    </>
                  ) : null}
                </p>
              </div>

              {items.length > 1 ? (
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous room"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/60 bg-black/35 text-white backdrop-blur-xs transition-colors hover:bg-[var(--v3-primary)] hover:border-[var(--v3-primary)]"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 12H5M11 18l-6-6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next room"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/60 bg-black/35 text-white backdrop-blur-xs transition-colors hover:bg-[var(--v3-primary)] hover:border-[var(--v3-primary)]"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Architectural Notes + Featured Room Pieces (studio layout) */}
        {layout === "studio" ? (
          <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[var(--v3-border)] pt-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-2 text-xs uppercase tracking-[0.2em] text-[var(--v3-primary)]"
              >
                Architectural Notes
              </p>
              {notes.trim() ? (
                <p
                  data-v3-field={`items[${safeIdx}].notes`}
                  className="text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base"
                >
                  {notes}
                </p>
              ) : null}
              {activeHotspot ? (
                <div className="mt-5 border border-[var(--v3-primary)]/30 bg-[var(--v3-surface)] p-4">
                  <p
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className="text-[11px] uppercase tracking-[0.18em] text-[var(--v3-primary)]"
                  >
                    Selected Marker
                  </p>
                  <p style={{ fontFamily: "var(--v3-font-serif)" }} className="mt-1 text-lg">
                    {activeHotspot.name}
                  </p>
                  <p className="text-xs text-[var(--v3-text-muted)]">{activeHotspot.spec}</p>
                  <p
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className="mt-1 text-base text-[var(--v3-primary)] tabular-nums"
                  >
                    {activeHotspot.price}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="lg:col-span-7">
              <p
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-3 text-xs uppercase tracking-[0.2em] text-[var(--v3-primary)]"
              >
                Pieces in This Room ({hotspots.length})
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {hotspots.map((spot) => {
                  const selected = activeHotspotId === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspotId(selected ? null : spot.id)}
                      aria-pressed={selected}
                      className={`cursor-pointer border p-4 text-left transition-colors ${
                        selected
                          ? "border-[var(--v3-primary)] bg-[var(--v3-surface)]"
                          : "border-[var(--v3-border)] bg-[var(--v3-bg)] hover:border-[var(--v3-primary)]/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span style={{ fontFamily: "var(--v3-font-serif)" }} className="text-base font-medium">
                          {spot.name}
                        </span>
                        <span
                          style={{ fontFamily: "var(--v3-font-condensed)" }}
                          className="shrink-0 text-sm tracking-wider text-[var(--v3-primary)] tabular-nums"
                        >
                          {spot.price}
                        </span>
                      </div>
                      {spot.spec ? (
                        <p className="mt-1 text-xs text-[var(--v3-text-muted)]">{spot.spec}</p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {footerCtaLabel.trim() && footerCtaLink ? (
          <div className="mt-10 border-t border-[var(--v3-primary)]/20 pt-8 text-center">
            <V3Link
              target={footerCtaLink}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              dataField="footerCtaLink"
              className="inline-block border border-[var(--v3-primary)] px-6 py-2.5 text-base uppercase tracking-[0.16em] text-[var(--v3-primary)] transition-colors hover:border-[var(--v3-text)] hover:text-[var(--v3-text)] sm:text-lg"
            >
              <span data-v3-field="footerCtaLabel" style={{ fontFamily: "var(--v3-font-condensed)" }}>
                {footerCtaLabel}
              </span>
            </V3Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
