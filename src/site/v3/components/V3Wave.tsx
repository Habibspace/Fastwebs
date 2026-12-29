import type { V3SectionRenderProps } from "../renderRegistry";
import { elementEntranceAttrs } from "../entranceMotion";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Button } from "./V3Button";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

export function V3WaveEdge({ edge = "bottom" }: { edge?: "top" | "bottom" }) {
  return <svg aria-hidden="true" focusable="false" className="v3-wave-edge" data-edge={edge}
    viewBox="0 0 1600 110" preserveAspectRatio="none">
    <path d="M0 68C185 35 316 2 502 16S834 89 1029 89s379-87 571-22v43H0Z" />
  </svg>;
}

export function V3WaveHero({ section, variant, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (v: unknown) => typeof v === "string" ? interpolateBrandTokens(v, doc.brand) : "";
  const env = { section, variant, doc, currentPageId: page.id, interactive, onNavigate };
  const cover = section.options?.waveMedia === "background";
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className={cover ? "v3-wave-hero v3-wave-hero--cover" : "v3-wave-hero"}>
    <div className="v3-wave-hero-inner">
      <div className="v3-wave-copy">
        {section.options?.showEyebrow !== false && text(section.data.eyebrow) &&
          <p className="v3-wave-kicker" data-v3-field="eyebrow">{text(section.data.eyebrow)}</p>}
        <h1 data-v3-field="heading">{text(section.data.heading)}</h1>
        {text(section.data.body) && <p data-v3-field="body">{text(section.data.body)}</p>}
        <div className="v3-wave-actions">{variant.buttons?.map(slot => <V3Button key={slot.id} slot={slot} env={env} />)}</div>
      </div>
      <V3Media media={section.data.media} fieldKey="media" className="v3-wave-hero-photo"
        loading="eager" fetchPriority="high" sizes={cover ? "100vw" : "(min-width:1050px) 64vw, (min-width:700px) 50vw, 100vw"} />
    </div>
    {section.options?.showWave !== false && <V3WaveEdge />}
  </section>;
}

export function V3PhotoTiles({ section, context, elementMotion }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (v: unknown) => typeof v === "string" ? interpolateBrandTokens(v, doc.brand) : "";
  const items = Array.isArray(section.data.items) ? section.data.items as ListItemV3[] : [];
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-photo-tiles">
    <header className="v3-photo-tiles-intro">
      <h2 data-v3-field="heading" {...elementEntranceAttrs(section.id,"heading",elementMotion)}>{text(section.data.heading)}</h2>
      {text(section.data.intro) && <p data-v3-field="intro">{text(section.data.intro)}</p>}
    </header>
    <ul className="v3-photo-tiles-grid">{items.map((item, i) => {
      const field = "items[" + i + "].";
      return <li key={item.id} className="v3-photo-tile">
        <div className="v3-photo-tile-top">
          {section.options?.showPhotos !== false && item.image != null &&
            <V3Media media={item.image} fieldKey={field+"image"} className="v3-photo-tile-image" sizes={section.options?.sculptedSurface === true ? "(max-width: 680px) 95vw, 48vw" : "64px"} />}
          {section.options?.showNumbers !== false && <span aria-hidden="true">{String(i+1).padStart(2,"0")}</span>}
        </div>
        <div className="v3-photo-tile-text">
          <h3 data-v3-field={field+"title"}>{text(item.title)}</h3>
          {text(item.description) && <p data-v3-field={field+"description"}>{text(item.description)}</p>}
        </div>
        {text(item.linkLabel) && item.link != null && <V3Link target={item.link as LinkTargetV3} doc={doc}
          currentPageId={page.id} interactive={interactive} onNavigate={onNavigate}
          dataField={field+"linkLabel"} className="v3-photo-tile-link">{text(item.linkLabel)} <span aria-hidden="true">↗</span></V3Link>}
      </li>;
    })}</ul>
  </section>;
}
