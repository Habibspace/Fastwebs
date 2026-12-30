// Shared structured commercial sections. Each keeps schema field addresses intact;
// no location tracking, booking service, embedded map, external widget or new state system.
import type { ReactNode } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import type { LinkTargetV3, ListItemV3, MediaAssetV3 } from "../types";
import { interpolateBrandTokens } from "../theme";
import { hasV3MediaSource, resolveV3LinkTarget } from "../blueprint";
import { V3Media } from "./V3Media";
import { V3Link } from "./V3Link";
import { V3Button } from "./V3Button";

function str(v: unknown) { return typeof v === "string" ? v : ""; }
function list(v: unknown): ListItemV3[] { return Array.isArray(v) ? v : []; }
function media(v:unknown): MediaAssetV3 | undefined { return v && typeof v === "object" && "url" in v && "alt" in v ? v as MediaAssetV3 : undefined; }
function link(v: unknown): LinkTargetV3 | undefined { return v && typeof v === "object" && "type" in v && "value" in v ? v as LinkTargetV3 : undefined; }
const shell = "mx-auto max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12";
const headingClass = "break-words text-[clamp(2rem,4.2vw,3.7rem)] font-normal leading-[1.06] tracking-[-.025em]";
const bodyClass = "whitespace-pre-line break-words text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base";
const linkClass = "inline-flex min-h-11 items-center gap-2 break-words underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-text)]";
function dataText(props: V3SectionRenderProps, raw: unknown) { return interpolateBrandTokens(str(raw),props.context.doc.brand); }
function Frame({props,children}: {props:V3SectionRenderProps;children:ReactNode}) {
 const {section}=props;
 return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type} data-v3-section-variant={section.variant} data-v3-role="body"
    className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]" style={{paddingBlock:"var(--v3-section-py)"}}><div className={shell}>{children}</div></section>;
}
function Intro({props,descriptionKey="description"}:{props:V3SectionRenderProps;descriptionKey?:string}) {
 const {section}=props,txt=(key:string)=>dataText(props,section.data[key]);
 return <div className="min-w-0 max-w-2xl">
   {txt("eyebrow") && <p data-v3-field="eyebrow" className="mb-3 text-xs uppercase tracking-[.15em] text-[var(--v3-accent)]">{txt("eyebrow")}</p>}
   <h2 data-v3-field="heading" style={{fontFamily:"var(--v3-font-display)",textWrap:"balance"}} className={headingClass}>{txt("heading")}</h2>
   {txt(descriptionKey) && <p data-v3-field={descriptionKey} className={"mt-4 "+bodyClass}>{txt(descriptionKey)}</p>}
 </div>;
}
function Action({props}:{props:V3SectionRenderProps}) {
 const {section,variant,context}=props,slot=variant.buttons?.find(b=>b.id==="cta");
 const target=link(section.data.ctaLink);
 if(!slot || !str(section.data.ctaLabel) || (context.interactive && !resolveV3LinkTarget(section.buttons?.cta?.link??target,context.doc,context.page.id))) return null;
 return <div className="mt-6 flex flex-wrap"><V3Button slot={slot} fallbackLink={target} env={{section,variant,doc:context.doc,currentPageId:context.page.id,interactive:context.interactive,onNavigate:context.onNavigate}} className="max-w-full! whitespace-normal! break-words text-center min-h-11!"/></div>;
}
function ItemLink({props,target,children}:{props:V3SectionRenderProps;target:unknown;children:ReactNode}) {
 const {context}=props;
 return <V3Link target={link(target)} doc={context.doc} currentPageId={context.page.id} interactive={context.interactive} onNavigate={context.onNavigate} className={linkClass}>{children}</V3Link>;
}

export function V3PracticeHours(props:V3SectionRenderProps) {
 const {section}=props,txt=(key:string)=>dataText(props,section.data[key]),imageLeft=section.options?.imagePosition==="left";
 return <Frame props={props}><div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)] lg:gap-16">
  <div className={imageLeft?"lg:order-2":""}>
   <Intro props={props} descriptionKey="intro"/>
   <dl className="mt-6 divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]">
    {list(section.data.hours).map((item,index)=><div key={item.id} data-v3-item-id={item.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-4 sm:gap-6">
      <dt data-v3-field={`hours[${index}].day`} className="min-w-0 break-words font-medium">{dataText(props,item.day)}</dt>
      <dd data-v3-field={`hours[${index}].window`} className="min-w-0 break-words text-end text-[var(--v3-text-muted)]">{dataText(props,item.window)}</dd>
    </div>)}
   </dl>
   <Action props={props}/>
  </div>
  <div className={imageLeft?"lg:order-1":""}>
   <V3Media media={section.data.media} fieldKey="media" sizes="(max-width: 1023px) 96vw, 45vw" className="aspect-[16/10] w-full rounded-xl lg:aspect-[5/4]"/>
   <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
    <p data-v3-field="address" className="min-w-0 whitespace-pre-line break-words text-sm leading-relaxed">{txt("address")}</p>
    {txt("directionsLabel") && (section.data.directionsLink || !props.context.interactive) ? <ItemLink props={props} target={section.data.directionsLink}><span data-v3-field="directionsLabel">{txt("directionsLabel")}</span><span aria-hidden="true">↗</span></ItemLink>:null}
   </div>
  </div>
 </div></Frame>;
}

export function V3AtelierFolio(props:V3SectionRenderProps) {
 const {section}=props,items=list(section.data.projects),editorial=section.options?.arrangement!=="grid",landscape=section.options?.aspectRatio==="landscape";
 return <Frame props={props}><Intro props={props} descriptionKey="intro"/>
  <div className="mt-8 grid grid-cols-1 items-start gap-x-8 gap-y-9 sm:grid-cols-2 lg:gap-x-12 lg:gap-y-14">
   {items.map((item,index)=>{
    const key=`projects[${index}]`,odd=editorial&&index%2===1;
    return <article key={item.id} data-v3-item-id={item.id} className={`min-w-0 ${odd?"lg:mt-20":""} ${items.length%2===1&&index===items.length-1?"sm:col-span-2 sm:mx-auto sm:w-[min(100%,760px)]":""}`}>
      <V3Media media={item.image} fieldKey={key+".image"} sizes="(max-width: 639px) 95vw, 46vw" className={`w-full ${landscape?"aspect-[4/3]":"aspect-[4/5]"}`}/>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
       <h3 className="min-w-0 break-words text-[clamp(1.2rem,2.4vw,1.8rem)] leading-tight" style={{fontFamily:"var(--v3-font-display)"}}>
        {item.link ? <ItemLink props={props} target={item.link}><span data-v3-field={key+".title"}>{dataText(props,item.title)}</span><span aria-hidden="true">↗</span></ItemLink> : <span data-v3-field={key+".title"}>{dataText(props,item.title)}</span>}
       </h3>
       <p data-v3-field={key+".location"} className="break-words text-xs uppercase tracking-wide text-[var(--v3-text-muted)]">{dataText(props,item.location)}</p>
      </div>
      {str(item.notes) && <p data-v3-field={key+".notes"} className={"mt-2 "+bodyClass}>{dataText(props,item.notes)}</p>}
    </article>;
   })}
  </div>
 </Frame>;
}

export function V3CredentialDirectory(props:V3SectionRenderProps) {
 const {section}=props,grid=section.options?.credentialLayout==="grid";
 return <Frame props={props}><div className={grid?"":"grid gap-8 lg:grid-cols-[minmax(0,.65fr)_minmax(0,1fr)] lg:gap-14"}>
  <Intro props={props}/>
  <ul role="list" className={grid?"mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3":"divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]"}>
   {list(section.data.items).map((item,index)=>{
    const key=`items[${index}]`,hasMark=hasV3MediaSource(media(item.image));
    return <li key={item.id} data-v3-item-id={item.id} className={`min-w-0 ${grid?"rounded-lg border border-[var(--v3-border)] bg-[var(--v3-surface)] p-5":"py-5"}`}>
      <div className="flex items-start gap-4">
       {hasMark && <V3Media media={item.image} fieldKey={key+".image"} fitMode="contain" sizes="80px" className="size-[72px] shrink-0 rounded-md bg-[var(--v3-surface)] sm:size-20"/>}
       <div className="min-w-0">
        <h3 data-v3-field={key+".name"} className="break-words text-lg font-medium">{dataText(props,item.name)}</h3>
        {str(item.issuer) && <p data-v3-field={key+".issuer"} className="mt-1 break-words text-sm text-[var(--v3-text-muted)]">{dataText(props,item.issuer)}</p>}
        {str(item.detail) && <p data-v3-field={key+".detail"} className={"mt-2 "+bodyClass}>{dataText(props,item.detail)}</p>}
        {item.link ? <ItemLink props={props} target={item.link}><span data-v3-field={key+".linkLabel"} className="text-sm">{dataText(props,item.linkLabel)||"View source"}</span><span aria-hidden="true">↗</span></ItemLink>:null}
       </div>
      </div>
    </li>;
   })}
  </ul>
 </div></Frame>;
}

export function V3ServiceAreas(props:V3SectionRenderProps) {
 const {section}=props,grid=section.options?.coverageLayout==="grid",items=list(section.data.items);
 return <Frame props={props}><div className="grid gap-8 lg:grid-cols-[minmax(0,.75fr)_minmax(0,1fr)] lg:gap-16">
  <div><Intro props={props} descriptionKey="intro"/><Action props={props}/></div>
  <ul role="list" className={grid?"grid gap-2 sm:grid-cols-2":"grid grid-cols-1 gap-x-6 sm:grid-cols-2"}>
    {items.map((item,index)=>{
      const k=`items[${index}]`;
      return <li key={item.id} data-v3-item-id={item.id} className={`min-w-0 ${grid?"rounded-lg border border-[var(--v3-border)] bg-[var(--v3-surface)] p-4":"border-b border-[var(--v3-border)] py-4"}`}>
       <h3 className="break-words font-medium text-lg">{item.link?<ItemLink props={props} target={item.link}><span data-v3-field={k+".name"}>{dataText(props,item.name)}</span><span aria-hidden="true">↗</span></ItemLink>:<span data-v3-field={k+".name"}>{dataText(props,item.name)}</span>}</h3>
       {str(item.detail) && <p data-v3-field={k+".detail"} className={"mt-1 "+bodyClass}>{dataText(props,item.detail)}</p>}
      </li>;
    })}
  </ul>
 </div></Frame>;
}

export function V3AmenityDirectory(props:V3SectionRenderProps) {
 const {section}=props,groups=new Map<string,{item:ListItemV3,index:number}[]>();
 list(section.data.items).forEach((item,index)=>{const category=dataText(props,item.category).trim();const group=groups.get(category)??[];group.push({item,index});groups.set(category,group)});
 const columns=section.options?.amenityLayout==="columns",photo=hasV3MediaSource(media(section.data.media));
 return <Frame props={props}><div className={photo?"grid gap-7 lg:grid-cols-[minmax(0,.7fr)_minmax(0,1fr)] lg:gap-14":""}>
  <div><Intro props={props}/>{photo && <V3Media media={section.data.media} fieldKey="media" responsiveFrame sizes="(max-width: 1023px) 95vw, 39vw" className="mt-6 aspect-[16/10] w-full rounded-xl lg:aspect-[4/5]"/>}</div>
  <div className={`${photo?"":"mt-8"} ${columns?"grid gap-4 sm:grid-cols-2":"space-y-6"}`}>
   {[...groups].map(([category,entries])=><div key={category} className="min-w-0 border-t border-[var(--v3-border)] pt-4">
     <h3 className="break-words text-[clamp(1.2rem,2vw,1.65rem)] leading-tight" style={{fontFamily:"var(--v3-font-display)"}}>{category}</h3>
     <ul className="mt-3 space-y-3" role="list">{entries.map(({item,index})=><li data-v3-item-id={item.id} key={item.id} className="min-w-0">
      <span data-v3-field={`items[${index}].title`} className="break-words font-medium">{dataText(props,item.title)}</span>
      {str(item.description) && <p data-v3-field={`items[${index}].description`} className={"mt-1 "+bodyClass}>{dataText(props,item.description)}</p>}
     </li>)}</ul>
   </div>)}
  </div>
 </div></Frame>;
}
