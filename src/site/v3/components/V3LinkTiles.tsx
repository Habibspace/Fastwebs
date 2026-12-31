import { useState } from "react";
import { resolveV3LinkTarget } from "../blueprint";
import { buildV3DestinationHref } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";

export function V3LinkTiles({section, context}: V3SectionRenderProps) {
  const {doc,page,interactive,onNavigate}=context;
  const [selected, setSelected]=useState("");
  const items=Array.isArray(section.data.items) ? section.data.items as ListItemV3[] : [];
  const heading=interpolateBrandTokens(String(section.data.heading ?? ""),doc.brand);
  const find=section.options?.layout==="finder";
  const target=items.find(x=>x.id===selected)?.link as LinkTargetV3 | undefined;
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="w-full bg-[var(--v3-bg)] py-6 text-[var(--v3-text)] md:py-9">
    <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-4 sm:px-7 lg:px-10">
      <div className={find?"rounded-xl border border-[var(--v3-border)] p-4 sm:p-6":""}>
        <h2 data-v3-field="heading" className={find?"mb-4 text-lg tracking-tight font-medium":"mb-7 text-center text-[clamp(1.8rem,3.5vw,3.6rem)] leading-none tracking-tight"}
          style={{fontFamily:"var(--v3-font-display)"}}>{heading}</h2>
        {find ? <form className="grid min-w-0 gap-3 sm:flex sm:flex-wrap sm:items-end" onSubmit={e=>{
          e.preventDefault();
          if (!interactive) return;
          const d=resolveV3LinkTarget(target,doc,page.id);
          if (!d) return;
          if (onNavigate && d.kind !== "href") onNavigate(d);
          else window.location.assign(buildV3DestinationHref(d));
        }}>
          <label className="grid min-w-0 flex-1 gap-1 break-words text-xs"><span data-v3-field="fieldLabel">{String(section.data.fieldLabel || "Collection")}</span>
            <select disabled={!interactive} value={selected} onChange={e=>setSelected(e.target.value)} className="h-11 w-full min-w-0 max-w-full rounded-md border border-[var(--v3-border)] bg-[var(--v3-surface-muted)] px-3 text-sm">
              <option value="">{String(section.data.placeholder || "Choose a collection")}</option>
              {items.map(item=><option value={item.id} key={item.id}>{String(item.title)}</option>)}
            </select>
          </label>
          <button type="submit" disabled={!selected || !interactive} data-v3-field="ctaLabel" className="min-h-11 min-w-0 max-w-full break-words rounded-md bg-[#201918] px-5 text-sm text-white disabled:opacity-55">{String(section.data.ctaLabel || "Explore")}</button>
        </form> : <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {items.map((item,i)=><li key={item.id}><V3Link target={item.link as LinkTargetV3} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate}
            className={`grid min-h-24 place-content-center rounded-xl px-3 py-4 text-center text-sm font-medium ${i===2?"bg-[#241c1b] text-white":"bg-[var(--v3-surface-muted)] hover:opacity-80"}`}>
            <svg className="mx-auto mb-2 size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20H4zM10 20v-6h4v6"/></svg>
            <span data-v3-field={`items[${i}].title`}>{String(item.title)}</span>
          </V3Link></li>)}
        </ul>}
      </div>
    </div>
  </section>;
}
