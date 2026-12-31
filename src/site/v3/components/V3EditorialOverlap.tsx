import type { CSSProperties } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";
import { V3Button } from "./V3Button";
import { GlassUtilityLinks } from "./V3GlassHeader";

/** Reusable architectural cover: the display word intentionally crosses a
 * split photograph. Only the decorative numeral is clipped to the panel. */
export function V3EditorialOverlap(props: V3SectionRenderProps) {
  const {section,variant,context}=props;
  const {doc,page,interactive,onNavigate,headerMode}=context;
  const text=(key:string)=>typeof section.data[key]==="string"?interpolateBrandTokens(section.data[key],doc.brand):"";
  const first=text("headingPrefix"),heading=text("heading"),body=text("body");
  const numeral=text("backgroundNumeral");
  const split=section.options?.panelWidth==="wide"?54:section.options?.panelWidth==="balanced"?49:44.6;
  const scale=section.options?.displayScale==="restrained"?13:section.options?.displayScale==="extra"?17:15.35;
  const maxWord=Math.max(1,...heading.split(/\s+/u).map(word=>Array.from(word).length));
  const wide=doc.design.typography?.displayFontId && ["unbounded","anton","syne","bricolage-grotesque","gloock"].includes(doc.design.typography.displayFontId);
  const fit=Math.max(2.9,maxWord*(wide ? .82 : .51));
  const dense=heading.length>14||heading.includes("\n")||first.length>24||body.length>205||doc.design.typography?.leading==="relaxed";
  const rail=Array.isArray(section.data.sideLinks)?section.data.sideLinks:[];
  const showRail=section.options?.showSideLinks!==false&&rail.length>0;
  const primary=variant.buttons?.find(slot=>slot.id==="primary");
  const flags={ "--v3-cover-split":split+"%", "--v3-cover-size":scale+"vw",
    "--v3-cover-fit":fit, "--v3-cover-numeral-fit":Math.max(2,Array.from(numeral).length) } as CSSProperties;
  return <section id={section.id} className="v3-overlap-hero" data-v3-section-id={section.id}
    data-v3-section-type={section.type} data-v3-section-variant={section.variant} data-v3-role="body"
    data-overlap-header={headerMode==="overlay"?"true":undefined}
    data-overlap-dense={dense?"true":undefined} data-overlap-rail={showRail?"true":"false"}
    data-overlap-mobile={section.options?.mobileComposition==="text-led"?"text-led":"photo-led"}
    data-overlap-panel={section.options?.panelTreatment==="theme"?"theme":section.options?.panelTreatment==="espresso"?"espresso":"charcoal"}
    data-overlap-glow={section.options?.showGlow!==false?"true":"false"} style={flags}>
    <div className="v3-overlap-art" aria-hidden="true" data-v3-decoration="">
      {section.options?.showNumeral!==false&&numeral&&<span className="v3-overlap-numeral" data-v3-field="backgroundNumeral">{numeral}</span>}
    </div>
    <V3Media media={section.data.media} fieldKey="media" className="v3-overlap-photo"
      loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 52vw, (min-width: 768px) 55vw, 100vw"/>
    <div className="v3-overlap-photo-shade" aria-hidden="true"/>
    <div className="v3-overlap-title">
      <h1>
        {first&&<><span data-v3-field="headingPrefix" className="v3-overlap-prefix">{first}</span>{" "}</>}
        <span data-v3-field="heading" className="v3-overlap-display">{heading}</span>
      </h1>
    </div>
    <div className="v3-overlap-copy">
      {body&&<p data-v3-field="body">{body}</p>}
      {primary&&<V3Button slot={primary} env={{section,variant,doc,currentPageId:page.id,interactive,onNavigate}}
        className="v3-overlap-cta"/>}
    </div>
    {showRail&&<aside className="v3-overlap-rail" aria-label="More from the studio">
      <GlassUtilityLinks props={props} items={rail} fieldKey="sideLinks"/>
    </aside>}
  </section>;
}
