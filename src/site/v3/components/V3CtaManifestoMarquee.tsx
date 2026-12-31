// Reusable crimson/primary manifesto band with inline photographic chips and scrolling ticker strip
// (core.cta/manifesto-marquee). Respects [data-v3-motion-off] and prefers-reduced-motion via CSS.

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3 } from "../types";
import { V3Media } from "./V3Media";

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

export function V3CtaManifestoMarquee({ section, context }: V3SectionRenderProps) {
  const { doc } = context;

  const prefixBrand = interpolateBrandTokens(readText(section.data, "prefixBrand"), doc.brand);
  const lead = interpolateBrandTokens(readText(section.data, "lead"), doc.brand);
  const highlight = interpolateBrandTokens(readText(section.data, "highlight"), doc.brand);
  const middle = interpolateBrandTokens(readText(section.data, "middle"), doc.brand);
  const between = interpolateBrandTokens(readText(section.data, "between"), doc.brand);
  const ending = interpolateBrandTokens(readText(section.data, "ending"), doc.brand);
  const showTicker = section.options?.showTicker !== false;
  const compactBand = section.options?.compactBand === true;
  const tickerItems = readItems(section.data.items);
  const marqueeLoop = tickerItems.length > 0 ? [...tickerItems, ...tickerItems, ...tickerItems] : [];

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full overflow-x-clip bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
    >
      <div className={compactBand ? "mx-auto max-w-[1440px] px-4 py-5 text-center sm:px-8 sm:py-7" : "mx-auto max-w-[1320px] px-4 py-16 text-center sm:px-8 sm:py-24 md:py-28 lg:px-12"}>
        <div
          style={{ fontFamily: "var(--v3-font-serif)" }}
          className={compactBand ? "w-full break-words text-[clamp(1.7rem,6.2vw,5rem)] font-light leading-[1.05] tracking-[-0.02em] text-[var(--v3-on-primary)]" : "mx-auto max-w-5xl text-[clamp(1.7rem,4.5vw,4.35rem)] font-light leading-[1.22] tracking-[-0.015em] text-[var(--v3-on-primary)] lg:max-w-6xl"}
        >
          {prefixBrand.trim() ? (
            <span data-v3-field="prefixBrand" className="italic font-normal">
              {prefixBrand}
            </span>
          ) : null}{" "}
          <span data-v3-field="lead">{lead}</span>{" "}
          {highlight.trim() ? (
            <span
              data-v3-field="highlight"
              className="italic underline decoration-white/70 decoration-1 underline-offset-4"
            >
              {highlight}
            </span>
          ) : null}
          {middle.trim() ? <span data-v3-field="middle">{middle}</span> : null}{" "}
          {section.data.mediaLeft ? (
            <span className="mx-1.5 inline-flex align-middle">
              <V3Media
                media={section.data.mediaLeft}
                fieldKey="mediaLeft"
                loading="lazy"
                sizes="88px"
                className="h-11 w-11 bg-white/10 shadow-md sm:h-14 sm:w-14 md:h-[72px] md:w-[72px] lg:h-20 lg:w-20"
              />
            </span>
          ) : null}{" "}
          <span data-v3-field="between">{between}</span>{" "}
          {section.data.mediaRight ? (
            <span className="mx-1.5 inline-flex align-middle">
              <V3Media
                media={section.data.mediaRight}
                fieldKey="mediaRight"
                loading="lazy"
                sizes="88px"
                className="h-11 w-11 bg-white/10 shadow-md sm:h-14 sm:w-14 md:h-[72px] md:w-[72px] lg:h-20 lg:w-20"
              />
            </span>
          ) : null}{" "}
          <span data-v3-field="ending">{ending}</span>
        </div>
      </div>

      {showTicker && marqueeLoop.length > 0 ? (
        <div className="relative overflow-hidden border-t border-white/20 bg-black/15 py-3 sm:py-3.5">
          <div className="fw-v3-marquee-track items-center whitespace-nowrap">
            {marqueeLoop.map((item, idx) => {
              const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
              if (!title.trim()) return null;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  data-v3-item-id={idx < tickerItems.length ? item.id : undefined}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mx-4 flex items-center text-sm font-medium uppercase tracking-[0.2em] text-white/95 sm:mx-6 sm:text-base"
                >
                  <span data-v3-field={idx < tickerItems.length ? `items[${idx}].title` : undefined}>
                    {title}
                  </span>
                  <span aria-hidden="true" className="ml-8 text-white/55">
                    ✦
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
