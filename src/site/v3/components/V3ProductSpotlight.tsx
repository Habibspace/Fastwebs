import { useId, useState, type CSSProperties } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { LinkTargetV3 } from "../types";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";
import { V3Button, type V3ButtonEnv } from "./V3Button";
import { V3Link } from "./V3Link";
import { GlassActionIcon, GlassUtilityLinks } from "./V3GlassHeader";

export function V3ProductSpotlight(props: V3SectionRenderProps) {
  const { section, variant, context }=props; const { doc,page,interactive,onNavigate,headerMode }=context;
  const data=section.data;
  const text=(key:string)=>typeof data[key]==="string"?interpolateBrandTokens(data[key],doc.brand):"";
  const heading=text("heading");
  // Give unusually long editable copy additional vertical room instead of
  // allowing the glass panel to obscure the editorial description.
  const denseCopy=text("body").length>165||[text("productTitle"),text("productNote"),text("productPrice")].join(" ").length>118;
  const slots=variant.buttons ?? [];
  const env:V3ButtonEnv={section,variant,doc,currentPageId:page.id,interactive,onNavigate};
  const [expanded,setExpanded]=useState(true); const panelId=useId();
  const showPanel=section.options?.showProductPanel!==false && Boolean(text("productTitle")||text("productPrice")||text("productNote"));
  const annotation=showPanel&&section.options?.showAnnotation!==false;
  const open=!annotation||!interactive||expanded;
  const x=Number(section.options?.annotationX??72),y=Number(section.options?.annotationY??59);
  const size=Math.max(3.15,Math.max(...heading.split(/\s+/).map(t=>t.length))*0.66);
  const quick=Array.isArray(data.quickLinks)?data.quickLinks:[];
  const utility=Array.isArray(data.utilityLinks)?data.utilityLinks:[];
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-product-spotlight"
    data-spotlight-overlay={headerMode==="overlay"?"true":undefined} data-spotlight-dense-copy={denseCopy?"true":undefined} style={{"--spot-x":`${x}%`,"--spot-y":`${y}%`,"--spot-fit":size} as CSSProperties}>
    <div className="v3-spotlight-frame">
      <V3Media media={data.media} fieldKey="media" className="v3-spotlight-photo" loading="eager" fetchPriority="high" sizes="(min-width: 1440px) 1380px, 100vw" />
      <div className="v3-spotlight-scrim" aria-hidden="true"/>
      <div className="v3-spotlight-title">
        <h1 data-v3-field="heading">{heading}</h1>
        {slots[0]&&<V3Button slot={slots[0]} env={env}/>}
      </div>
      {section.options?.showDescription!==false&&text("body")&&<p className="v3-spotlight-description" data-v3-field="body">{text("body")}</p>}
      {annotation&&<>
        <svg className="v3-spotlight-connector" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`M${x} ${y} H86 Q90 ${y} 90 ${Math.min(80,y+8)} V76`} fill="none" stroke="currentColor" strokeWidth=".15"/></svg>
        <button type="button" className="v3-spotlight-marker" aria-label={open?"Hide product information":"Show product information"} aria-expanded={open} aria-controls={panelId} disabled={!interactive} onClick={()=>setExpanded(!expanded)}><span aria-hidden="true" className="v3-spotlight-marker-dot"/><span className="v3-spotlight-marker-label">{open?"Hide product details":"Show product details"}</span></button>
      </>}
      {showPanel&&<aside className="v3-spotlight-panel" id={panelId} hidden={!open}>
        {text("productTitle")&&<p data-v3-field="productTitle" className="v3-spotlight-product-name">{text("productTitle")}</p>}
        {text("productNote")&&<p data-v3-field="productNote" className="v3-spotlight-product-note">{text("productNote")}</p>}
        <div className="v3-spotlight-product-meta">
          {text("productPrice")&&<span data-v3-field="productPrice">{text("productPrice")}</span>}
          {text("productLinkLabel")&&data.productLink&&<V3Link doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} target={data.productLink as LinkTargetV3} dataField="productLinkLabel" className="v3-spotlight-product-link">{text("productLinkLabel")} <GlassActionIcon icon="arrow"/></V3Link>}
        </div>
      </aside>}
      <div className="v3-spotlight-bottom">
        <div className="v3-spotlight-pills">{quick.map((item,i)=><V3Link key={item.id} className="v3-spotlight-pill" target={item.link as LinkTargetV3} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} dataField={`quickLinks[${i}].label`}>
          {interpolateBrandTokens(String(item.label??""),doc.brand)} <GlassActionIcon icon="arrow"/></V3Link>)}</div>
        <GlassUtilityLinks props={props} items={utility} fieldKey="utilityLinks"/>
      </div>
    </div>
  </section>;
}

export function V3GlassFeature({ section,variant,context }:V3SectionRenderProps) {
  const {doc,page,interactive,onNavigate}=context;const data=section.data;
  const text=(key:string)=>typeof data[key]==="string"?interpolateBrandTokens(data[key],doc.brand):"";
  const env:V3ButtonEnv={section,variant,doc,currentPageId:page.id,interactive,onNavigate};
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-glass-feature" data-photo-side={section.options?.imagePosition==="right"?"right":"left"}>
    <div className="v3-glass-feature-room">
      <V3Media media={data.background} fieldKey="background" className="v3-glass-feature-background" sizes="(min-width: 1200px) 1240px, 100vw"/>
      <div className="v3-glass-feature-card">
        <V3Media media={data.media} fieldKey="media" responsiveFrame className="v3-glass-feature-product" sizes="(min-width: 1024px) 390px, 80vw" fitMode="contain"/>
        <div className="v3-glass-feature-copy">
          {text("eyebrow")&&<p className="v3-glass-feature-kicker" data-v3-field="eyebrow">{text("eyebrow")}</p>}
          <h2 data-v3-field="heading">{text("heading")}</h2>
          {text("body")&&<p data-v3-field="body">{text("body")}</p>}
          {text("specs")&&<p className="v3-glass-feature-specs" data-v3-field="specs">{text("specs")}</p>}
          {section.options?.showPrice!==false&&text("price")&&<strong data-v3-field="price">{text("price")}</strong>}
          {variant.buttons?.[0]&&<V3Button slot={variant.buttons[0]} env={env}/>}
        </div>
      </div>
    </div>
  </section>;
}
