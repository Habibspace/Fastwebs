import { useState, type MouseEvent } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { LinkTargetV3, ListItemV3, MediaAssetV3 } from "../types";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";
import { V3Link } from "./V3Link";
import { V3ImageLightbox } from "./V3ImageLightbox";
import { galleryTransitionPreset, photoHoverPreset } from "../interactionPresets";
import { GlassActionIcon } from "./V3GlassHeader";

export function V3EditorialProducts({section,context}:V3SectionRenderProps) {
  const {doc,page,interactive,onNavigate}=context;
  const data=section.data, layout=section.options?.productLayout==="alternating"?"alternating":section.options?.productLayout==="grid"?"grid":"offset";
  const items=Array.isArray(data.items)?data.items:[];
  const text=(value:unknown)=>typeof value==="string"?interpolateBrandTokens(value,doc.brand):"";
  const [step,setStep]=useState(0),[lightbox,setLightbox]=useState<{id:string;opener:HTMLElement}|null>(null);
  const showRail=layout==="offset"&&interactive&&section.options?.showRailControls!==false&&items.length>3;
  const pages=Math.max(1,Math.ceil(items.length/3)),active=Math.min(step,pages-1);
  const relevant=items.map((item,index)=>({item,index}));
  const groups=layout==="offset"?Array.from({length:pages},(_,i)=>relevant.slice(i*3,i*3+3)):[relevant];
  const lightboxEnabled=interactive&&section.options?.lightbox===true;
  const hover=photoHoverPreset(section.options);
  const images=items.flatMap(item=>{
    const primary={id:item.id,media:item.image,title:text(item.title),caption:text(item.description)};
    const alternate=item.alternateImage as MediaAssetV3|undefined;
    return hover==="swap"&&alternate?.url?[primary,{id:item.id+":alternate",media:alternate,title:text(item.title)+" — alternate view",caption:alternate.alt}]:[primary];
  });
  const open=(item:ListItemV3)=>lightboxEnabled?(event:MouseEvent<HTMLButtonElement>,alternate?:boolean)=>setLightbox({id:alternate?item.id+":alternate":item.id,opener:event.currentTarget}):undefined;
  function card({item,index}:{item:ListItemV3;index:number},position:number) {
    const key=(f:string)=>`items[${index}].${f}`;
    const link=item.link as LinkTargetV3|undefined;
    const showPrice=section.options?.showPrice!==false&&text(item.price);
    return <li data-v3-item-id={item.id} className="v3-ep-product" data-plate={position+1} key={item.id}>
      <V3Media media={item.image} fieldKey={key("image")} responsiveFrame={layout!=="offset"} fitMode={item.imageFit==="contain"?"contain":undefined}
        className="v3-ep-photo" sizes={layout==="alternating"?"(min-width: 1024px) 720px, 95vw":"(min-width: 1024px) 400px, (min-width: 768px) 44vw, 90vw"}
        loading="lazy" photoHover={hover} alternateMedia={item.alternateImage} interactivePhoto={interactive}
        decorativePhotoMotion={context.decorativeMotion===true&&doc.motion!=="off"}
        onActivate={open(item)} activateLabel={lightboxEnabled?`Open photograph: ${text(item.title)}`:undefined}/>
      {layout==="offset"&&position===0&&text(data.featureKicker)&&<p className="v3-ep-first-label" data-v3-field="featureKicker">{text(data.featureKicker)}</p>}
      <div className="v3-ep-product-info">
        <div className="v3-ep-product-copy">
          {layout!=="offset"&&text(item.category)&&<p className="v3-ep-category" data-v3-field={key("category")}>{text(item.category)}</p>}
          <h3 data-v3-field={key("title")}>{text(item.title)}</h3>
          {showPrice&&<p className="v3-ep-price"><span data-v3-field={key("price")}>{text(item.price)}</span>{layout!=="offset"&&text(data.priceNotice)&&<small data-v3-field="priceNotice">{text(data.priceNotice)}</small>}</p>}
          {layout!=="offset"&&text(item.description)&&<p className="v3-ep-description" data-v3-field={key("description")}>{text(item.description)}</p>}
          {layout!=="offset"&&text(item.specs)&&<p className="v3-ep-specs" data-v3-field={key("specs")}>{text(item.specs)}</p>}
          {layout!=="offset"&&section.options?.showDetails===true&&<dl className="v3-ep-facts">
            {(["dimensions","materials","finish"] as const).filter(field=>text(item[field])).map(field=><div key={field}><dt>{field}</dt><dd data-v3-field={key(field)}>{text(item[field])}</dd></div>)}
          </dl>}
        </div>
        {link&&text(item.linkLabel)&&<V3Link target={link} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate}
          dataField={key("linkLabel")} className={layout==="offset"?"v3-ep-round-action":"v3-ep-text-action"}>
          <span className={layout==="offset"?"sr-only":""}>{text(item.linkLabel)}{layout==="offset"?` — ${text(item.title)}`:""}</span><GlassActionIcon icon="arrow"/>
        </V3Link>}
      </div>
    </li>;
  }
  const intro=<div className="v3-ep-intro">{text(data.eyebrow)&&<p className="v3-ep-kicker" data-v3-field="eyebrow">{text(data.eyebrow)}</p>}{text(data.intro)&&<p data-v3-field="intro">{text(data.intro)}</p>}{text(data.priceNotice)&&<p className="v3-ep-notice" data-v3-field="priceNotice">{text(data.priceNotice)}</p>}</div>;
  const collectionLink=text(data.ctaLabel)&&data.ctaLink&&<V3Link target={data.ctaLink as LinkTargetV3} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} className="v3-ep-collection-link" dataField="ctaLabel">{text(data.ctaLabel)}<span><GlassActionIcon icon="arrow"/></span></V3Link>;
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-editorial-products" data-product-layout={layout}>
    <div className="v3-ep-inner">
      <header className="v3-ep-heading"><h2 data-v3-field="heading">{text(data.heading)}</h2>
        {layout!=="alternating"&&collectionLink}
      </header>
      {layout!=="offset"&&intro}
      {groups.map((group,i)=>(!showRail||i===active)&&<div className="v3-ep-stage" key={i}>
        {layout==="offset"&&i===(!showRail?0:active)&&intro}
        {showRail&&<div className="v3-ep-controls" role="group" aria-label="Collection pages">
          <button type="button" aria-label="Previous products" disabled={active===0} onClick={()=>setStep(Math.max(0,active-1))}>‹</button>
          <button type="button" aria-label="Next products" disabled={active===pages-1} onClick={()=>setStep(Math.min(pages-1,active+1))}>›</button>
          <span className="sr-only" aria-live="polite">Page {active+1} of {pages}</span>
        </div>}
        <ul className="v3-ep-products" role="list">{group.map(card)}</ul>
      </div>)}
      {layout==="alternating"&&collectionLink&&<div className="v3-ep-bottom-cta">{collectionLink}</div>}
      {lightboxEnabled&&lightbox&&images.some(x=>x.id===lightbox.id)&&<V3ImageLightbox images={images} initialId={lightbox.id} opener={lightbox.opener} onClose={()=>setLightbox(null)} transition={galleryTransitionPreset(section.options)} motion={doc.motion!=="off"&&context.decorativeMotion===true}/>}
    </div>
  </section>;
}
