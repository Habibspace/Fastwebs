import type React from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { LinkTargetV3, ListItemV3, NavItemV3 } from "../types";
import { V3BusinessLogo } from "./V3BusinessLogo";
import { V3Link } from "./V3Link";
import { interpolateBrandTokens } from "../theme";

export function GlassActionIcon({ icon }: { icon: unknown }) {
  const path = icon === "instagram" ? <><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".7" fill="currentColor"/></>
    : icon === "facebook" ? <path d="M14.5 21v-8h2.8l.5-3.1h-3.3V8.1c0-1 .3-1.7 1.8-1.7H18V3.6c-.5-.1-1.5-.3-2.6-.3-2.8 0-4.6 1.7-4.6 4.8v1.8H8v3.1h2.8v8"/>
    : icon === "linkedin" ? <><path d="M5 9v11M5 4v.1M10 20V9m0 4c.5-2.3 2-4 4.5-4 3 0 4.5 2 4.5 5v6"/><circle cx="5" cy="4.5" r=".6" fill="currentColor"/></>
    : icon === "search" ? <><circle cx="10.5" cy="10.5" r="5.8"/><path d="m15 15 4.5 4.5"/></>
    : icon === "collection" ? <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>
    : icon === "message" ? <><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.8 7 7.2 5.8L19.2 7"/></>
    : icon === "info" ? <><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".6" fill="currentColor"/></>
    : <path d="M5 12h14m-5-5 5 5-5 5"/>;
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>;
}

export function GlassUtilityLinks({ props, items, fieldKey }: { props: V3SectionRenderProps; items: ListItemV3[]; fieldKey: string }) {
  const { doc, page, interactive, onNavigate } = props.context;
  return <div className="v3-glass-utilities">{items.map((item,index) =>
    <V3Link key={item.id} target={item.link as LinkTargetV3|undefined} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} className="v3-glass-icon" dataField={`${fieldKey}[${index}].link`}>
      <GlassActionIcon icon={item.iconStyle}/><span className="sr-only" data-v3-field={`${fieldKey}[${index}].label`}>{interpolateBrandTokens(String(item.label ?? ""),doc.brand)}</span>
    </V3Link>)}</div>;
}

export function V3GlassHeader({ props, navItems, renderDesktopNavItem, mobileDrawer, toggleProps, mobileOpen, isOverlay, isSticky, isMinimalOverride }: {
  props:V3SectionRenderProps; navItems:readonly NavItemV3[];
  renderDesktopNavItem:(item:NavItemV3)=>React.ReactNode; mobileDrawer:React.ReactNode;
  toggleProps:React.ComponentPropsWithRef<"button">; mobileOpen:boolean; isOverlay:boolean;isSticky:boolean;isMinimalOverride:boolean;
}) {
  const { section, context }=props; const {doc,page,interactive,onNavigate,headerMode}=context;
  const links=Array.isArray(section.data.utilityLinks)?section.data.utilityLinks:[];
  const editorial=section.options?.chromePresentation==="editorial-bar";
  return <header id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="header" data-v3-header-mode={headerMode} data-v3-glass-presentation={editorial?"editorial-bar":undefined} data-v3-glass-long-name={editorial&&doc.brand.name.trim().length>20?"true":undefined}
    className={`v3-glass-header ${isOverlay?"v3-glass-header-overlay":isSticky?"v3-glass-header-sticky":""}`}>
    <div className="v3-glass-header-row">
      <V3Link target={{type:"page",value:doc.homePageId}} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} className="v3-glass-brand">
        <V3BusinessLogo brand={doc.brand} renderName={()=><span data-v3-field="brand.name">{doc.brand.name}</span>}/>
      </V3Link>
      {navItems.length>0&&<nav className="v3-glass-pill" aria-label="Primary navigation">{navItems.map(renderDesktopNavItem)}</nav>}
      <div className="v3-glass-header-tools">
        {!isMinimalOverride&&<GlassUtilityLinks props={props} items={links} fieldKey="utilityLinks"/>}
        <button type="button" {...toggleProps} className="v3-glass-icon v3-glass-toggle">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={mobileOpen?"M6 6l12 12M18 6 6 18":"M4 8h16M4 16h16"}/></svg>
        </button>
      </div>
    </div>
    {mobileDrawer}
  </header>;
}
