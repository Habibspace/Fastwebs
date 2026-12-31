import { resolveV3LinkTarget } from "../blueprint";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, MediaAssetV3 } from "../types";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

/** Reusable image-first offer collection; all commercial facts are authored content, not availability. */
export function V3OfferCollection({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (value: unknown) => typeof value === "string" ? interpolateBrandTokens(value, doc.brand).trim() : "";
  const data = section.data;
  const items = Array.isArray(data.items) ? data.items : [];
  const factKeys = ["capacity", "configuration", "area"] as const;
  const factLabels = [text(data.capacityLabel) || "Capacity", text(data.configurationLabel) || "Configuration", text(data.areaLabel) || "Size"];
  const editorial = section.options?.offerLayout !== "grid";
  return (
    <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
      data-v3-section-variant={section.variant} data-v3-role="body" className="v3-offers"
      data-offer-layout={editorial ? "editorial" : "grid"}>
      <div className="v3-offers-inner">
        <header className="v3-offers-intro">
          {text(data.eyebrow) && <p className="v3-offers-kicker" data-v3-field="eyebrow">{text(data.eyebrow)}</p>}
          <h2 data-v3-field="heading">{text(data.heading)}</h2>
          {section.options?.showIntro !== false && text(data.description) && <p className="v3-offers-lede" data-v3-field="description">{text(data.description)}</p>}
        </header>
        <ul className="v3-offers-grid" role="list">
          {items.map((item, index) => {
            const prefix = `items[${index}].`;
            const alt = item.alternateImage as MediaAssetV3 | undefined;
            const amenities = text(item.amenities).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
            const target = item.link as LinkTargetV3 | undefined;
            const hasLink = text(item.linkLabel) && resolveV3LinkTarget(target, doc, page.id);
            return <li key={item.id} data-v3-item-id={item.id} className="v3-offer">
              <div className="v3-offer-plates">
                <V3Media media={item.image} fieldKey={prefix + "image"} responsiveFrame loading="lazy"
                  className="v3-offer-plate" sizes={editorial && index === 0 ? "(min-width: 1024px) 55vw, 92vw" : "(min-width: 768px) 45vw, 92vw"}
                  motion="subtle-zoom" />
                {alt?.url && <V3Media media={alt} fieldKey={prefix + "alternateImage"} responsiveFrame loading="lazy"
                  className="v3-offer-secondary" sizes="(min-width: 768px) 28vw, 90vw" />}
              </div>
              <div className="v3-offer-copy">
                <span aria-hidden="true" className="v3-offer-index">{String(index + 1).padStart(2, "0")}</span>
                <h3 data-v3-field={prefix + "title"}>{text(item.title)}</h3>
                {text(item.description) && <p className="v3-offer-description" data-v3-field={prefix+"description"}>{text(item.description)}</p>}
                {section.options?.showFacts !== false && factKeys.some(key => text(item[key])) && <dl className="v3-offer-facts">
                  {factKeys.map((key, ki) => text(item[key]) ? <div key={key}><dt data-v3-field={["capacityLabel", "configurationLabel", "areaLabel"][ki]}>{factLabels[ki]}</dt><dd data-v3-field={prefix+key}>{text(item[key])}</dd></div> : null)}
                </dl>}
                {section.options?.showAmenities !== false && amenities.length > 0 && <div className="v3-offer-amenities">
                  <p data-v3-field="amenitiesLabel">{text(data.amenitiesLabel) || "Amenities"}</p>
                  <ul data-v3-field={prefix+"amenities"} role="list">{amenities.map((amenity, i) => <li key={i}>{amenity}</li>)}</ul>
                </div>}
                {section.options?.showRates === true && text(item.rate) && <p className="v3-offer-rate">
                  {text(item.currency) && <span data-v3-field={prefix+"currency"}>{text(item.currency)} </span>}
                  <span data-v3-field={prefix+"rate"}>{text(item.rate)}</span>
                  {text(item.rateNote) && <small data-v3-field={prefix+"rateNote"}>{text(item.rateNote)}</small>}
                </p>}
                {hasLink && <V3Link target={target} doc={doc} currentPageId={page.id} interactive={interactive}
                  onNavigate={onNavigate} dataField={prefix+"linkLabel"} className="v3-offer-link">{text(item.linkLabel)} <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3 8h9M8 4l4 4-4 4" /></svg></V3Link>}
              </div>
            </li>;
          })}
        </ul>
      </div>
    </section>
  );
}
