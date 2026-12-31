import { useState, type ReactNode } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3, MediaAssetV3 } from "../types";
import { V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

const text = (v: unknown) => typeof v === "string" ? v.trim() : "";
const list = (v: unknown) => Array.isArray(v) ? v as ListItemV3[] : [];

const shapes: Record<string,string> = {
  home:"M3 10l9-7 9 7v10h-6v-6H9v6H3z", search:"M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13ZM16 16l4.5 4.5",
  collection:"M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z", contact:"M4 4h16v12H9l-5 4V4Zm4 5h8M8 12h5",
  buy:"M4 16l6-6 4 4 6-8M15 6h5v5", rent:"M4 10a4 4 0 1 0 8 0 4 4 0 0 0-8 0Zm8 2 8 7m-4-3 2-2",
  pin:"M12 22s6-6 6-12a6 6 0 0 0-12 0c0 6 6 12 6 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  chevron:"m6 9 6 6 6-6", arrow:"M6 18 18 6M8 6h10v10",
  heart:"M12 20s-9-6.2-9-11a4.5 4.5 0 0 1 9-1.4A4.5 4.5 0 0 1 21 9c0 4.8-9 11-9 11Z",
  bookmark:"M6 3h12v18l-6-4-6 4z", share:"M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2",
  space:"M3 3h18v18H3zm5 12 7-7M8 10V8h2m4 7h2v-2",
  bed:"M3 19V8m18 11v-6H3m4 0V9h6v4m0-4h5l3 4",
  bath:"M3 13h18m-16 0v3a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4v-3M6 13V6a3 3 0 0 1 6 0v1",
};
function Icon({name}:{name:string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[name] ?? shapes.arrow}/></svg>;
}

function ListingActions({storageKey, enabled, shareUrl}:{storageKey:string; enabled:boolean; shareUrl?:string}) {
  const [flags,setFlags] = useState(() => {
    try { const old = localStorage.getItem(storageKey); return { liked: old?.includes("l") ?? false, saved: old?.includes("s") ?? false }; }
    catch { return { liked:false,saved:false }; }
  });
  const [notice,setNotice]=useState("");
  function toggle(kind:"liked"|"saved") {
    const next={...flags,[kind]:!flags[kind]};
    setFlags(next);
    setNotice(next[kind] ? kind === "liked" ? "Added to favourites on this device." : "Saved on this device." : "Removed on this device.");
    try { localStorage.setItem(storageKey, (next.liked?"l":"")+(next.saved?"s":"")); } catch { /* Current visit still works. */ }
  }
  async function share() {
    const url = shareUrl ?? (window.parent === window && /^https?:$/.test(location.protocol) && !location.pathname.startsWith("/site-frame/") ? location.href : undefined);
    if (!url) {setNotice("Use Share preview to share your website."); return;}
    try {
      if (typeof navigator.share === "function") await navigator.share({ url, title:document.title });
      else { await navigator.clipboard.writeText(url); setNotice("Page link copied."); }
    } catch(error) {
      if (!(error instanceof Error && error.name==="AbortError")) setNotice("Copy the page address to share it.");
    }
  }
  return <div className="v3-showcase-visitor-actions">
    <button className="v3-showcase-round" type="button" disabled={!enabled} aria-label="Favourite this property" aria-pressed={flags.liked} onClick={()=>toggle("liked")}><Icon name="heart"/></button>
    <button className="v3-showcase-round" type="button" disabled={!enabled} aria-label="Bookmark this property" aria-pressed={flags.saved} onClick={()=>toggle("saved")}><Icon name="bookmark"/></button>
    <button className="v3-showcase-round" type="button" disabled={!enabled} aria-label="Share this page" onClick={()=>void share()}><Icon name="share"/></button>
    <span className="sr-only" role="status">{notice}</span>
  </div>;
}
type ShowcaseProps = Pick<V3SectionRenderProps,"section"|"context"> & {buttonEnv:V3ButtonEnv; badPair:boolean};
export function V3DepthShowcase({section,context,buttonEnv,badPair}: ShowcaseProps) {
  const {doc,page,interactive,onNavigate}=context;
  const data=section.data;
  const copy=(v:unknown)=>interpolateBrandTokens(text(v),doc.brand);
  const links=list(data.quickLinks);
  const tools=list(data.showcaseTools);
  const emblem=section.options?.showBrandEmblem===true ? doc.brand.logo : undefined;
  const thumbs=list(data.showcaseThumbnails);
  const facts=list(data.showcaseFacts);
  const metrics=list(data.metrics);
  const jump=(target:unknown,child:ReactNode,attributes?:{field?:string; current?:boolean; cls?:string; key?:string},after?:()=>void)=>
    <V3Link key={attributes?.key} target={target as LinkTargetV3} doc={doc} currentPageId={page.id} interactive={interactive}
      onNavigate={onNavigate} dataField={attributes?.field} ariaCurrent={attributes?.current ? "page" : undefined}
      className={attributes?.cls} onAfterClick={after}>{child}</V3Link>;
  return <>
    {copy(data.showcaseIntro) && <p className="v3-depth-showcase-intro" data-v3-field="showcaseIntro">{copy(data.showcaseIntro)}</p>}
    {links.length>0 && <nav className="v3-showcase-dock-top" aria-label="Browse properties">
      <svg className="v3-showcase-valley" aria-hidden="true" viewBox="0 0 1000 75" preserveAspectRatio="none">
        <path d="M217 0H784C751 0 736 12 723 28C707 48 692 73 652 73H350C309 73 294 48 278 28C264 11 250 0 217 0Z"/>
      </svg>
      <div className="v3-showcase-dock-links" data-link-count={links.length}>
      {links.map((entry,i)=>{
        const edge=i===0 || i===links.length-1;
        const name=copy(entry.label), caption=copy(entry.caption);
        const label=<span data-v3-field={`quickLinks[${i}].label`}>{name}</span>;
        return <div className="v3-showcase-dock-link" key={entry.id}>
          {edge ? jump(entry.target,<>{i===0 && <Icon name="arrow"/>}{label}{i>0 && <Icon name="arrow"/>}</>,{cls:"v3-showcase-edge"}) :
          interactive ? <details name={`showcase-${section.id}`} onKeyDown={(e)=>{
            if(e.key==="Escape" && e.currentTarget.open){e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector("summary")?.focus();}
          }}>
            <summary><Icon name={text(entry.icon)}/><span><small data-v3-field={`quickLinks[${i}].caption`}>{caption}</small>{label}</span><Icon name="chevron"/></summary>
            <div className="v3-showcase-popover" onClick={e=>{if((e.target as Element).closest("a"))e.currentTarget.closest("details")?.removeAttribute("open");}}>
              {jump(entry.target,name,{field:`quickLinks[${i}].label`})}
              {text(entry.alternateLabel) && Boolean(entry.alternateTarget) && jump(entry.alternateTarget,copy(entry.alternateLabel),{field:`quickLinks[${i}].alternateLabel`})}
            </div>
          </details> : <span className="v3-showcase-edit-summary"><Icon name={text(entry.icon)}/><span><small data-v3-field={`quickLinks[${i}].caption`}>{caption}</small>{label}</span><Icon name="chevron"/></span>}
        </div>;
      })}
      </div>
    </nav>}
    {tools.length>0 && <nav className="v3-showcase-toolbar" aria-label="Property shortcuts">
      {[{name:"primary",start:0,items:tools.slice(0,3)},{name:"tab",start:3,items:tools.slice(3,4)},{name:"secondary",start:4,items:tools.slice(4)}].map(({name,start,items})=>items.length>0 &&
        <div key={name} className="v3-showcase-toolbar-group" data-v3-rail-group={name}>
          {items.map((entry,i)=>jump(entry.target,<><Icon name={text(entry.icon)}/><span className="sr-only">{copy(entry.label)}</span></>,{
            cls:"v3-showcase-round",key:entry.id,field:`showcaseTools[${start+i}].label`,
            current:text(entry.icon)==="home" && page.id===doc.homePageId,
          }))}
        </div>)}
    </nav>}
    <div className="v3-depth-showcase-dock">
      {(copy(data.noteHeading)||copy(data.noteBody)||metrics.length>0||thumbs.length>0) && <div className="v3-depth-showcase-note">
        <svg viewBox="0 0 460 250" preserveAspectRatio="none" className="v3-showcase-note-shape" aria-hidden="true">
          <path d="M0 250C46 245 80 222 80 175V85C80 34 104 0 155 0H325C378 0 399 30 399 84V166C399 213 417 236 460 250Z"/>
        </svg>
        {copy(data.noteHeading) && <h2 data-v3-field="noteHeading">{copy(data.noteHeading)}</h2>}
        {copy(data.noteBody) && <p data-v3-field="noteBody">{copy(data.noteBody)}</p>}
        <div className="v3-showcase-note-bottom">
          {metrics.length>0 && <dl>{metrics.map((m,i)=><div key={m.id}><dt data-v3-field={`metrics[${i}].label`}>{copy(m.label)}</dt><dd data-v3-field={`metrics[${i}].value`}>{copy(m.value)}</dd></div>)}</dl>}
          {thumbs.length>0 && <div className="v3-showcase-thumbs" aria-hidden="true">
            {thumbs.map((item,i)=><V3Media key={item.id} media={item.image as MediaAssetV3} fieldKey={`showcaseThumbnails[${i}].image`}
              sizes="44px" loading="lazy" className="v3-showcase-thumb"/>)}
          </div>}
          {Boolean(data.showcaseFinderTarget) && jump(data.showcaseFinderTarget,<><Icon name="arrow"/><span className="sr-only">{copy(data.showcaseFinderLabel)||"Browse properties"}</span></>,
            {cls:"v3-showcase-round",field:"showcaseFinderLabel"})}
        </div>
      </div>}
      <div className="v3-depth-showcase-listing" data-circle-action={section.options?.showcaseCircleAction===true ? "" : undefined} data-has-emblem={emblem ? "" : undefined}>
        <div className="v3-showcase-glass" aria-hidden="true"/>
        <h2 data-v3-field="heading">{copy(data.heading)}</h2>
        {copy(data.showcaseLocation) && <p className="v3-showcase-location" data-v3-field="showcaseLocation"><Icon name="pin"/>{copy(data.showcaseLocation)}</p>}
        {copy(data.eyebrow) && section.options?.showEyebrow!==false && <span className="v3-depth-showcase-kicker" data-v3-field="eyebrow">{copy(data.eyebrow)}</span>}
        {copy(data.body) && <p data-v3-field="body">{copy(data.body)}</p>}
        {facts.length>0 && <ul className="v3-showcase-facts">{facts.map((fact,i)=><li key={fact.id}><Icon name={text(fact.icon)}/>
          <span data-v3-field={`showcaseFacts[${i}].label`}>{copy(fact.label)}</span></li>)}</ul>}
        {badPair && !interactive && <p role="status">Depth is off: export both images from the same uncropped canvas.</p>}
        <V3ButtonGroup groupId="actions" env={buttonEnv} className="v3-depth-showcase-actions"/>
        {section.options?.showListingActions===true && <ListingActions key={`${doc.websiteId}:${section.id}`} storageKey={`v3-showcase:${doc.websiteId}:${section.id}`} enabled={interactive} shareUrl={context.shareUrl}/>}
        {emblem && <div className="v3-showcase-emblem" aria-hidden="true">
          <V3Media media={emblem} loading="lazy" sizes="70px" className="v3-showcase-emblem-img" decorativeLayer/>
        </div>}
      </div>
    </div>
  </>;
}
