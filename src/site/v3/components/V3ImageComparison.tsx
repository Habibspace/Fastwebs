// A shared, native comparison control. The visitor's range is ephemeral, not document state.
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";

export function V3ImageComparison({ section, context }: V3SectionRenderProps) {
  const text = (key: string) => interpolateBrandTokens(typeof section.data[key] === "string" ? section.data[key] as string : "", context.doc.brand);
  const [position,setPosition] = useState(50);
  const slider = context.interactive && section.options?.comparisonLayout !== "plates";
  const ratio = section.options?.imageRatio === "landscape" ? "4 / 3" : section.options?.imageRatio === "square" ? "1 / 1" : "16 / 9";
  const activePointer = useRef<{id:number;x:number;y:number;drag:boolean}|null>(null);
  const setFromPointer=(event:PointerEvent<HTMLDivElement>)=>{const rect=event.currentTarget.getBoundingClientRect();if(rect.width>0)setPosition(Math.round(Math.max(0,Math.min(100,100*(event.clientX-rect.left)/rect.width))));};
  const labels = [text("beforeLabel"),text("afterLabel")];
  const photo = (key: "before" | "after", className: string) => <V3Media media={section.data[key]} fieldKey={key} sizes={slider ? "(max-width: 1023px) 95vw, 70vw" : "(max-width: 639px) 95vw, 45vw"} className={className} />;
  return <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type} data-v3-section-variant={section.variant} data-v3-role="body" className="bg-[var(--v3-bg)] text-[var(--v3-text)]" style={{paddingBlock:"var(--v3-section-py)"}}>
    <div className="mx-auto max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.65fr)] lg:items-end">
        <div>{text("eyebrow") && <p data-v3-field="eyebrow" className="mb-3 text-xs uppercase tracking-[.15em] text-[var(--v3-accent)]">{text("eyebrow")}</p>}
          <h2 data-v3-field="heading" className="break-words text-[clamp(2rem,4.2vw,3.75rem)] leading-[1.05]" style={{fontFamily:"var(--v3-font-display)"}}>{text("heading")}</h2>
        </div>
        {text("intro") && <p data-v3-field="intro" className="whitespace-pre-line text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base">{text("intro")}</p>}
      </div>
      <figure className="mt-7 sm:mt-10">
        {slider ? <>
          <div className="relative isolate cursor-ew-resize overflow-hidden rounded-xl border border-[var(--v3-border)] bg-[var(--v3-surface)]" data-v3-comparison-frame="" role="group" aria-label="Image comparison"
            style={{"--comparison-ratio":ratio,touchAction:"pan-y pinch-zoom"} as CSSProperties}
            onDragStart={event=>event.preventDefault()}
            onPointerDown={event=>{
              if(event.button!==0||!event.isPrimary)return;
              activePointer.current={id:event.pointerId,x:event.clientX,y:event.clientY,drag:event.pointerType==="mouse"};
              event.currentTarget.setPointerCapture(event.pointerId);
              if(event.pointerType==="mouse")setFromPointer(event);
            }}
            onPointerMove={event=>{
              const active=activePointer.current;if(!active||active.id!==event.pointerId)return;
              if(!active.drag&&Math.abs(event.clientX-active.x)>8&&Math.abs(event.clientX-active.x)>Math.abs(event.clientY-active.y))active.drag=true;
              if(active.drag)setFromPointer(event);
            }}
            onPointerUp={event=>{
              const active=activePointer.current;if(!active||active.id!==event.pointerId)return;
              if(active.drag||Math.hypot(event.clientX-active.x,event.clientY-active.y)<8)setFromPointer(event);
              activePointer.current=null;
            }}
            onPointerCancel={()=>{activePointer.current=null;}} onLostPointerCapture={()=>{activePointer.current=null;}}>
            {photo("after","absolute inset-0 h-full w-full")}
            <div className="absolute inset-0" data-v3-comparison-first="" style={{clipPath:`inset(0 ${100-position}% 0 0)`}}>{photo("before","h-full w-full")}</div>
            {position>0 && position<100 ? <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-10 w-px bg-white shadow-[0_0_0_1px_#222]" style={{left:`${position}%`}}>
              <span className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-black/30 bg-white text-neutral-900 shadow-sm">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m8 7-5 5 5 5m8-10 5 5-5 5M12 5v14"/></svg>
              </span>
            </div> : null}
          </div>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-2 sm:gap-5">
            <button type="button" onClick={()=>setPosition(100)} aria-pressed={position===100} className="min-h-11 min-w-0 break-words rounded-md border border-[var(--v3-border-strong)] px-2 py-2 text-xs hover:bg-[var(--v3-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-text)] sm:text-sm" data-v3-field="beforeLabel">{labels[0]}</button>
            <input type="range" min={0} max={100} step={1} value={position} onChange={e=>setPosition(Number(e.currentTarget.value))} aria-label="Compare photographs" aria-valuetext={`${position}% ${labels[0]}, ${100-position}% ${labels[1]}`} className="h-11 w-full min-w-0 cursor-ew-resize accent-[var(--v3-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-text)]"/>
            <button type="button" onClick={()=>setPosition(0)} aria-pressed={position===0} className="min-h-11 min-w-0 break-words rounded-md border border-[var(--v3-border-strong)] px-2 py-2 text-xs hover:bg-[var(--v3-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-text)] sm:text-sm" data-v3-field="afterLabel">{labels[1]}</button>
          </div>
        </> : <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          {(["before","after"] as const).map((key,index)=><div key={key} className="min-w-0">
            <div className="overflow-hidden rounded-xl" style={{aspectRatio:ratio}}>{photo(key,"h-full w-full")}</div>
            <p data-v3-field={key+"Label"} className="mt-2.5 break-words text-sm font-medium">{labels[index]}</p>
          </div>)}
        </div>}
        {text("caption") && <figcaption data-v3-field="caption" className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--v3-text-muted)]">{text("caption")}</figcaption>}
      </figure>
    </div>
  </section>;
}
