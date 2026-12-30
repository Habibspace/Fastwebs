import { scrollPhotoPreset, photoHoverPreset } from "../interactionPresets";
import { resolveCuratedComposition } from "../composition";
import { useId, useRef, useState } from "react";
import { V3EditorialIcon } from "./V3EditorialIcon";
import { preferredScrollBehavior } from "../../scrollBehavior";
import type { V3SectionRenderProps } from "../renderRegistry";
import { elementEntranceAttrs } from "../entranceMotion";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3, MediaAssetV3 } from "../types";
import { V3Button } from "./V3Button";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

export const editorialText = (v: unknown) => typeof v === "string" ? v : "";
export const editorialItems = (v: unknown) => Array.isArray(v) ? v as ListItemV3[] : [];

function Heading({ value, highlight }: {value: string; highlight: string}) {
  const i = highlight.trim() ? value.toLocaleLowerCase().indexOf(highlight.trim().toLocaleLowerCase()) : -1;
  if (i < 0) return <>{value}</>;
  return <>{value.slice(0, i)}<em>{value.slice(i, i + highlight.trim().length)}</em>{value.slice(i + highlight.trim().length)}</>;
}

export function V3EditorialRail(props: V3SectionRenderProps) {
  const { section, variant, context, elementMotion, elementChoreography } = props;
  const { doc, page, interactive, onNavigate } = context;
  const about = section.type === "core.about";
  const services = section.type === "core.services";
  const projects = !about && !services;
  const grid = projects && section.options?.projectLayout === "grid";
  const composition = resolveCuratedComposition(section.options, variant);
  const sculptedGrid = !composition.active && grid && section.options?.sculptedSurface === true;
  const filtersOn = projects && section.options?.showFilter !== false;
  const p = (k: string) => interpolateBrandTokens(editorialText(section.data[k]), doc.brand);
  const cards = editorialItems(section.data.items).map((item, index) => ({item, index}));
  const filters = [...new Set(cards.map(({item}) => editorialText(item.category).trim()).filter(Boolean))];
  const [category, setCategory] = useState<string | null>(null);
  const active = filtersOn && category && filters.includes(category) ? category : null;
  const visible = active ? cards.filter(({item}) => editorialText(item.category).trim() === active) : cards;
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const scroll = (direction: number) => {
    const node = rail.current;
    const card = node?.querySelector<HTMLElement>("article");
    if (node && card) node.scrollBy({left: direction * (card.offsetWidth + 14), behavior: preferredScrollBehavior(doc.motion === "off")});
  };
  const controls = <div className="v3-ed-arrows">
    <button type="button" aria-label="Previous cards" aria-controls={id} onClick={() => scroll(-1)} disabled={!interactive || visible.length < 2}><V3EditorialIcon name="left" className="size-4"/></button>
    <button type="button" aria-label="Next cards" aria-controls={id} onClick={() => scroll(1)} disabled={!interactive || visible.length < 2}><V3EditorialIcon name="right" className="size-4"/></button>
  </div>;
  const cta = variant.buttons?.[0];
  const action = cta ? <V3Button slot={cta} env={{section,variant,doc,currentPageId:page.id,interactive,onNavigate}} className="v3-ed-cta" /> : null;
  const copy = <div className="v3-ed-copy">{p("eyebrow") && <span className="v3-ed-tag" data-v3-field="eyebrow">{p("eyebrow")}</span>}
    <h2 data-v3-field="heading" {...elementEntranceAttrs(section.id, "heading", elementMotion, elementChoreography)}><Heading value={p("heading")} highlight={p("highlight")}/></h2>
    {p("body") && <p data-v3-field="body" {...elementEntranceAttrs(section.id, "body", elementMotion, elementChoreography)}>{p("body")}</p>}
  </div>;
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type} data-v3-section-variant={section.variant} data-v3-role="body" {...composition.attrs} data-v3-ed-active={interactive ? "" : undefined} className={`v3-ed-frame v3-ed-panel ${about ? "v3-ed-about" : services ? "v3-ed-services" : "v3-ed-projects"}`}>
    {about ? <>
      <div className="v3-ed-about-top"><div>{copy}{action}</div>
        <div className="v3-ed-about-photo" {...elementEntranceAttrs(section.id, "media", elementMotion, elementChoreography)}>
          <V3Media media={section.data.media as MediaAssetV3} fieldKey="media" sizes="(max-width: 700px) 94vw, 48vw" className="h-full w-full"/>
          <div className="v3-ed-photo-tags">{editorialItems(section.data.tags).map((tag, n) => <span key={tag.id} data-v3-field={`tags[${n}].label`}>{editorialText(tag.label)}</span>)}</div>
        </div>
      </div>
      {p("statement") && <p className="v3-ed-statement" data-v3-field="statement"><Heading value={p("statement")} highlight={p("statementHighlight")}/></p>}
      <div className="v3-ed-tools">{controls}{action}</div>
    </> : services ? <div className="v3-ed-service-top">
      <div>{copy}{controls}</div>
      <div>{p("secondaryBody") && <p data-v3-field="secondaryBody">{p("secondaryBody")}</p>}{action}</div>
    </div> : <>{copy}<div className="v3-ed-tools">{!grid && controls}
      {filtersOn && filters.length > 0 && <div className="v3-ed-filters" role="group" aria-label="Project categories">
        {[null, ...filters].map((f) => <button key={f ?? "__all"} type="button" aria-pressed={active === f} onClick={() => {setCategory(f);rail.current?.scrollTo({left:0,behavior:"instant"});}} disabled={!interactive}>{f ?? (p("allLabel") || "All")}</button>)}
      </div>}
    </div></>}
    <div data-v3-single-card={visible.length === 1 ? "" : undefined} className={grid ? "v3-ed-rail v3-ed-photo-grid" : "v3-ed-rail"} id={id} ref={rail} role="region" aria-label={about ? "Featured work" : services ? "Services" : "Projects"} tabIndex={interactive ? 0 : undefined}>
      {visible.map(({item,index}, visibleIndex) => {
        const root = `items[${index}]`;
        const target = item.link as LinkTargetV3 | undefined;
        const title = interpolateBrandTokens(editorialText(item.title),doc.brand);
        return <article key={item.id} className="v3-ed-card" data-v3-stagger-item={section.motion === "stagger" && visibleIndex < 4 ? "" : undefined} data-v3-stagger-observe={section.motion === "stagger" && visibleIndex === 0 ? "" : undefined}>
          <div className="v3-ed-card-image">
            <V3Media media={item.image as MediaAssetV3} scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined} photoHover={projects ? photoHoverPreset(section.options) : undefined} alternateMedia={item.alternateImage} revealCaption={interpolateBrandTokens(editorialText(item.description),doc.brand) || title} interactivePhoto={interactive} decorativePhotoMotion={context.decorativeMotion} fieldKey={`${root}.image`} compositionMask={composition.mask} sizes={sculptedGrid ? index === 0 ? "(max-width: 680px) 78vw, 60vw" : "(max-width: 680px) 78vw, 35vw" : "(max-width: 640px) 79vw, (max-width: 1000px) 40vw, 30vw"} className="w-full h-full"/>
            {target && <V3Link target={target} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} className="v3-ed-card-link"><V3EditorialIcon name="external" className="size-[17px]"/><span className="sr-only">View {title}</span></V3Link>}
          </div>
          <div className="v3-ed-card-caption">
            {sculptedGrid && item.category && <span className="v3-sculpted-category" data-v3-field={`${root}.category`}>{editorialText(item.category)}</span>}
            <h3 data-v3-field={`${root}.title`}>{title}</h3>
            {services && section.options?.showNumbers !== false && <span aria-hidden="true">/{String(index+1).padStart(2,"0")}</span>}
            {item.description && <p data-v3-field={`${root}.description`}>{editorialText(item.description)}</p>}
          </div>
        </article>;
      })}
    </div>
    {projects && !grid && <div className="v3-ed-mobile-controls">{controls}</div>}
  </section>;
}

