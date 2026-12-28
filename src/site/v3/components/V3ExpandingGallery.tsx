import { useState } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { ListItemV3 } from "../types";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";

export function V3ExpandingGallery({ section, context }: V3SectionRenderProps) {
  const items = Array.isArray(section.data.items) ? section.data.items as ListItemV3[] : [];
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const active = items.find(item => item.id === (context.interactive ? hovered ?? selected : null)) ?? items[0];
  const text = (value: unknown) => typeof value === "string" ? interpolateBrandTokens(value, context.doc.brand) : "";
  const heading = text(section.data.heading);
  const showTitles = section.options?.showTitles !== false;
  return (
    <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
      data-v3-section-variant={section.variant} data-v3-role="body"
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]" style={{ paddingBlock:"var(--v3-section-py)" }}>
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-4 sm:px-7 lg:px-10">
        {heading && <h2 id={section.id + "-title"} data-v3-field="heading"
          className="mb-5 text-[clamp(1.65rem,3.5vw,3rem)] leading-tight tracking-tight"
          style={{fontFamily:"var(--v3-font-display)"}}>{heading}</h2>}
        <div role="group" aria-labelledby={heading ? section.id + "-title" : undefined}
          aria-label={!heading ? "Image gallery" : undefined} className="v3-expanding-gallery" onPointerLeave={() => setHovered(null)}>
          {items.map((item, i) => {
            const label = text(item.title) || `Image ${i + 1}`;
            const expanded = active?.id === item.id;
            return (
              <div key={item.id} className="v3-expanding-panel" data-expanded={expanded} data-v3-gallery-panel
                onPointerEnter={context.interactive && section.options?.hoverExpand !== false ? e => {
                  if (e.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) setHovered(item.id);
                } : undefined}>
                <V3Media media={item.image} fieldKey={`items[${i}].image`}
                  className="absolute inset-0 h-full w-full" sizes="(min-width: 1200px) 900px, 85vw" />
                {showTitles && <span className="v3-expanding-caption" data-v3-field={`items[${i}].title`}>
                  {label}</span>}
                {context.interactive && <button type="button" className="v3-expanding-select" aria-label={label}
                  aria-pressed={expanded} onFocus={() => { setHovered(null); setSelected(item.id); }}
                  onClick={() => { setHovered(null); setSelected(item.id); }} />}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
