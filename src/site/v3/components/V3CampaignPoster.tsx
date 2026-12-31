import type { CSSProperties } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3ButtonGroup } from "./V3Button";
import { V3Media } from "./V3Media";

/** A general, responsive editorial campaign lead. No template-specific rendering. */
export function V3CampaignPoster({ section, context, variant }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (key: string) => typeof section.data[key] === "string" ? interpolateBrandTokens(section.data[key], doc.brand) : "";
  const heading = text("heading");
  const longest = Math.max(1, ...heading.split(/\s+/u).map(word => Array.from(word).length));
  const wide = doc.design.typography?.displayFontId && !["anton", "bebas-neue"].includes(doc.design.typography.displayFontId);
  const fit = Math.max(3.8, Math.min(longest, 35) * (wide ? .86 : .43));
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-campaign"
    data-campaign-side={section.options?.mediaSide === "left" ? "left" : "right"}
    data-campaign-accent={section.options?.accentLines !== false}
    data-campaign-uppercase={section.options?.uppercase !== false}
    style={{ "--v3-campaign-fit": fit } as CSSProperties}>
    <div className="v3-campaign-inner">
      <div className="v3-campaign-title">
        {section.options?.showEyebrow !== false && text("eyebrow") && <p data-v3-field="eyebrow" className="v3-campaign-kicker">{text("eyebrow")}</p>}
        <h1 data-v3-field="heading">{heading}</h1>
      </div>
      <figure className="v3-campaign-image">
        <V3Media media={section.data.media} fieldKey="media" responsiveFrame className="v3-campaign-photo" loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 64vw, (min-width: 768px) 55vw, 100vw" />
        {text("caption") && <figcaption data-v3-field="caption">{text("caption")}</figcaption>}
      </figure>
      <div className="v3-campaign-actions">
        {text("body") && <p data-v3-field="body">{text("body")}</p>}
        <V3ButtonGroup groupId="actions" env={{ section, variant, doc, currentPageId: page.id, interactive, onNavigate }} className="v3-campaign-buttons" />
      </div>
    </div>
  </section>;
}
