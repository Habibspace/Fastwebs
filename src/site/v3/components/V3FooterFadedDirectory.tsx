import { useId, useState, type CSSProperties } from "react";
import { V3EditorialIcon, type V3EditorialIconName } from "./V3EditorialIcon";
import { safeSocialHref } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3 } from "../types";
import { V3Link } from "./V3Link";
import { editorialItems, editorialText } from "./V3EditorialRail";

export function V3FooterFadedDirectory({section,context}:V3SectionRenderProps) {
  const {doc,page,interactive,onNavigate,footerMode}=context;
  const [checked,setChecked]=useState(false);
  const id = useId();
  const brand=doc.brand.name.toLocaleUpperCase();
  const text=(k:string)=>interpolateBrandTokens(editorialText(section.data[k]),doc.brand);
  const quick=editorialItems(section.data.quickLinks);
  const links=quick.length ? quick : doc.chrome.navigation;
  const pass={doc,currentPageId:page.id,interactive,onNavigate};
  const socials: {name:string; target:string; icon:V3EditorialIconName}[]=[
    {name:"Instagram", target:safeSocialHref("instagram",doc.brand.instagram ?? ""), icon:"instagram" as const},
    {name:"LinkedIn", target:safeSocialHref("linkedin",doc.brand.linkedin ?? ""), icon:"linkedin" as const},
    {name:"Facebook", target:safeSocialHref("facebook",doc.brand.facebook ?? ""), icon:"facebook" as const},
  ].filter(x=>x.target);
  return <footer id={section.id} data-v3-role="footer" data-v3-section-id={section.id} data-v3-section-type={section.type} data-v3-section-variant={section.variant} data-v3-footer-mode={footerMode} className="v3-ed-frame v3-ed-fade-footer">
    <div aria-hidden="true" className="v3-ed-fade-word" style={{fontSize:`min(22cqw,${118/Math.max(4,brand.length)}cqw)`, "--v3-fade-word-fit":`min(22cqw,${90/Math.max(4,brand.length)}cqw)`} as CSSProperties}>{brand}</div>
    <div className="v3-ed-foot-grid">
      <div>
        <h2 data-v3-field="newsletterHeading">{text("newsletterHeading")}</h2>
        {text("summary") && <p className="text-sm" data-v3-field="summary">{text("summary")}</p>}
        {text("newsletterHeading") && <form onSubmit={e=>{e.preventDefault();if(interactive)setChecked(true)}}>
          <label className="sr-only" htmlFor={id}>Your email</label>
          <input type="email" id={id} placeholder="Your email" required autoComplete="email" maxLength={254} onChange={()=>setChecked(false)}/>
          <button aria-label="Validate newsletter email" type="submit"><V3EditorialIcon name="external" className="size-[17px]"/></button>
        </form>}
        {checked && <p role="status" className="mt-2 text-xs">Preview only. No subscription was created.</p>}
      </div>
      <div className="v3-ed-foot-social">
        {section.options?.showSocials !== false && socials.map(({name,target,icon})=><V3Link key={name} {...pass} target={{type:"url",value:String(target)}}><V3EditorialIcon name={icon} className="size-[15px]"/><span className="sr-only">{name}</span></V3Link>)}
      </div>
      <nav aria-label="Footer navigation">
        {links.map((item,index)=><V3Link key={item.id} {...pass} target={item.target as LinkTargetV3} dataField={quick.length ? `quickLinks[${index}].label` : `nav.${item.id}.label`}>{editorialText(item.label)}</V3Link>)}
      </nav>
      <div>
        {section.options?.showContact !== false && doc.brand.phone && <V3Link {...pass} target={{type:"phone",value:doc.brand.phone}} dataField="brand.phone">{doc.brand.phone}</V3Link>}
        {section.options?.showContact !== false && doc.brand.email && <V3Link {...pass} target={{type:"email",value:doc.brand.email}} dataField="brand.email">{doc.brand.email}</V3Link>}
      </div>
    </div>
    <div className="v3-ed-foot-legal">
      <span data-v3-field="copyright">{text("copyright")}</span>
      {text("privacyLabel") && <V3Link {...pass} target={section.data.privacyLink as LinkTargetV3} dataField="privacyLabel">{text("privacyLabel")}</V3Link>}
      {text("termsLabel") && <V3Link {...pass} target={section.data.termsLink as LinkTargetV3} dataField="termsLabel">{text("termsLabel")}</V3Link>}
    </div>
  </footer>;
}
