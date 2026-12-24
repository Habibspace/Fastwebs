import { useState, type CSSProperties } from "react";
import { arrivalAttrs, elementEntranceAttrs } from "../entranceMotion";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3ButtonGroup } from "./V3Button";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

const wrap = "mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12";
const display = "font-normal tracking-[-.045em]";
const displayStyle = { fontFamily: "var(--v3-font-display)" };
const glyph = "↗";

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}
function fields({ section, context }: V3SectionRenderProps) {
  return (key: string) => interpolateBrandTokens(str(section.data[key]), context.doc.brand);
}
function items(value: unknown): ListItemV3[] {
  return Array.isArray(value) ? value as ListItemV3[] : [];
}
function shell(section: V3SectionRenderProps["section"]) {
  return {
    id: section.id,
    "data-v3-section-id": section.id,
    "data-v3-section-type": section.type,
    "data-v3-section-variant": section.variant,
    "data-v3-role": "body",
  };
}

const staggerItem = (index: number): CSSProperties => ({
  "--v3-card-delay": `${Math.min(index, 6) * 50}ms`,
} as CSSProperties);

export function V3CutoutHero(props: V3SectionRenderProps) {
  const { section, variant, context } = props;
  const { doc, page, interactive, onNavigate } = context;
  const field = fields(props);
  const env = { section, variant, doc, currentPageId: page.id, interactive, onNavigate };
  const recipe = props.elementMotion;
  return (
    <section {...shell(section)} className="overflow-hidden bg-[var(--v3-bg)] text-[var(--v3-text)]">
      <div className={wrap + " pt-[min(var(--v3-section-py),3.75rem)]"}>
        <div className="mx-auto max-w-5xl text-center">
          {section.options?.showEyebrow !== false && field("eyebrow") && (
            <p {...arrivalAttrs(recipe?.heading && "fade-in")} data-v3-field="eyebrow" className="mb-5 inline-flex rounded-full border border-[var(--v3-border-strong)] px-4 py-1.5 text-xs sm:text-sm">{field("eyebrow")}</p>
          )}
          <h1 {...arrivalAttrs(recipe?.heading, 1)} data-v3-field="heading" style={displayStyle} className={display + " text-[clamp(2.15rem,6vw,5.25rem)] leading-[1.07]"}>{field("heading")}</h1>
          <p {...arrivalAttrs(recipe?.heading, 1)} data-v3-field="profession" style={displayStyle} className={display + " mt-1 text-[clamp(2.15rem,5.8vw,5.1rem)] leading-[1.08] text-[var(--v3-primary)]"}>{field("profession")}</p>
          <p {...arrivalAttrs(recipe?.body, 1)} data-v3-field="body" className="mx-auto mt-5 max-w-[53ch] text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base">{field("body")}</p>
        </div>
        <div className="relative mt-5 grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_minmax(0,32rem)_1fr]">
          <div className="relative isolate col-span-2 mx-auto grid h-[min(104vw,27rem)] w-full max-w-[32rem] grid-rows-[1fr] items-end lg:col-span-1 lg:col-start-2 lg:row-start-1">
            <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-[57%] w-[91%] -translate-x-1/2 rounded-t-full bg-[var(--v3-accent)]" />
            <V3Media media={section.data.media} loading="eager" fetchPriority="high" sizes="(min-width: 640px) 512px, 94vw" fieldKey="media" className="z-10 h-full w-full !bg-transparent" imgClassName="!object-contain !object-bottom" />
            <div className="absolute inset-x-0 bottom-[9%] z-20 mx-auto w-fit max-w-full rounded-[1.7rem] border border-[var(--v3-border)] bg-[var(--v3-surface)] p-1.5 shadow-lg">
              <V3ButtonGroup groupId="actions" env={env} className="justify-center" />
            </div>
          </div>
          {section.options?.showNotes !== false && (
            <>
              <p {...arrivalAttrs(recipe?.body && "reveal-left", 2)} data-v3-field="leftNote" className="pb-5 text-center text-xs leading-relaxed text-[var(--v3-text-muted)] lg:col-start-1 lg:row-start-1 lg:pb-16 lg:text-left">{field("leftNote")}</p>
              <p {...arrivalAttrs(recipe?.body && "reveal-right", 2)} data-v3-field="rightNote" className="pb-5 text-center text-xs leading-relaxed text-[var(--v3-text-muted)] lg:col-start-3 lg:row-start-1 lg:pb-16 lg:text-right">{field("rightNote")}</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function V3PortfolioBoard(props: V3SectionRenderProps) {
  const { section, context } = props;
  const { interactive, doc, page, onNavigate, visitorMotion } = context;
  const recipe = props.elementMotion;
  const field = fields(props);
  const list = items(section.data.items).map((item, i) => ({ item, i }));
  const [category, setCategory] = useState("");
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const canStagger = recipe?.body === "fade-up";
  const categories = Array.from(new Set(list.map(({ item }) => str(item.category).trim()).filter(Boolean)));
  const showFilters = interactive && section.options?.showFilters !== false && categories.length > 1;
  const filter = showFilters && categories.includes(category) ? category : "";
  const filtered = filter ? list.filter(({ item }) => str(item.category).trim() === filter) : list;
  const paged = interactive && section.options?.paged === true && filtered.length > 2;
  const last = Math.max(0, Math.ceil(filtered.length / 2) - 1);
  const current = Math.min(offset, last);
  const visible = paged ? filtered.slice(current * 2, current * 2 + 2) : filtered;
  const press = "min-h-11 rounded-full border border-[var(--v3-border)] px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]";
  return (
    <section {...shell(section)} className="bg-[var(--v3-bg)] py-[var(--v3-section-py)] text-[var(--v3-text)]">
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 {...arrivalAttrs(recipe?.heading)} data-v3-field="heading" style={displayStyle} className={display + " text-[clamp(2rem,5vw,4.4rem)] leading-[1.05]"}>{field("heading")}</h2>
            {field("intro") && <p data-v3-field="intro" className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base">{field("intro")}</p>}
          </div>
          {field("linkLabel") && (
            <V3Link target={section.data.link as LinkTargetV3 | undefined} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} dataField="link" className={press + " inline-flex items-center gap-2"}>
              <span data-v3-field="linkLabel">{field("linkLabel")}</span><span aria-hidden="true">{glyph}</span>
            </V3Link>
          )}
        </div>
        {showFilters && <div role="group" aria-label="Filter work" className="mt-6 flex flex-wrap gap-2">
          {["", ...categories].map(key => <button type="button" key={key} aria-pressed={filter === key} className={press + " aria-pressed:bg-[var(--v3-primary)] aria-pressed:text-[var(--v3-on-primary)]"} onClick={() => { if (key !== filter) setRevision(r => r + 1); setCategory(key); setOffset(0); }}>{key || "All work"}</button>)}
        </div>}
        <div {...elementEntranceAttrs(section.id, "body", recipe)}
          data-v3-card-stagger={canStagger ? (revision ? (paged ? "swap" : "arrival") : "scroll") : undefined}
          className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {visible.map(({ item, i }, index) => {
            const path = `items[${i}]`;
            const itemTitle = interpolateBrandTokens(str(item.title), doc.brand);
            return <article key={canStagger ? `${revision}:${item.id}` : item.id} data-v3-item-id={item.id}
              data-v3-card-interaction={visitorMotion && item.link ? "" : undefined}
              data-v3-card-step={canStagger ? "" : undefined} style={canStagger ? staggerItem(index) : undefined}
              className="group relative min-w-0 rounded-[1.3rem] border border-[var(--v3-border)] bg-[var(--v3-surface)] p-1.5 text-[var(--v3-text)]">
              <div className="relative">
                <V3Media media={item.image} fieldKey={path + ".image"} sizes="(min-width: 768px) 46vw, 94vw" className="aspect-[14/10] rounded-2xl" />
                {paged && interactive && !context.editing && item.link && (
                  <div aria-hidden="true" data-v3-card-scrim="" className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl bg-black/40 opacity-0 group-focus-within:opacity-100">
                    <span className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-neutral-950">View project {glyph}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
                <div className="min-w-0">
                  <p data-v3-field={path + ".category"} className="text-xs text-[var(--v3-text-muted)]">{str(item.category)}</p>
                  <h3 data-v3-field={path + ".title"} style={displayStyle} className={display + " break-words text-xl sm:text-2xl"}>{itemTitle}</h3>
                  {item.description && <p data-v3-field={path + ".description"} className="mt-1 text-sm text-[var(--v3-text-muted)]">{interpolateBrandTokens(str(item.description), doc.brand)}</p>}
                </div>
                {item.link && <V3Link target={item.link as LinkTargetV3} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate} dataField={path + ".link"} className={press + " grid shrink-0 place-items-center px-3 hover:border-[var(--v3-accent)]" + (interactive && !context.editing ? " after:absolute after:inset-0 after:rounded-[1.3rem]" : "")}>
                  <span aria-hidden="true" data-v3-card-arrow="">{glyph}</span><span className="sr-only">View {itemTitle}</span>
                </V3Link>}
              </div>
            </article>;
          })}
        </div>
        {paged && <div className="mt-5 flex items-center gap-3">
          <button type="button" aria-label="Previous projects" className={press + " disabled:opacity-45"} disabled={!current} onClick={() => { setOffset(current - 1); setRevision(r => r + 1); }}>←</button>
          <span role="status" className="text-sm text-[var(--v3-text-muted)]">{current + 1} / {last + 1}</span>
          <button type="button" aria-label="Next projects" className={press + " disabled:opacity-45"} disabled={current === last} onClick={() => { setOffset(current + 1); setRevision(r => r + 1); }}>→</button>
        </div>}
      </div>
    </section>
  );
}

export function V3ExperienceTimeline(props: V3SectionRenderProps) {
  const { section, context } = props;
  const field = fields(props);
  return (
    <section {...shell(section)} className="bg-[var(--v3-bg)] py-[var(--v3-section-py)] text-[var(--v3-text)]">
      <div className={wrap}>
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 {...elementEntranceAttrs(section.id, "heading", props.elementMotion)} data-v3-field="heading" style={displayStyle} className={display + " text-[clamp(2rem,5vw,4rem)] leading-tight"}>{field("heading")}</h2>
          {field("description") && <p data-v3-field="description" className="mt-4 text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base">{field("description")}</p>}
        </div>
        <ol {...elementEntranceAttrs(section.id, "body", props.elementMotion)} className="relative mx-auto max-w-5xl before:absolute before:inset-y-2 before:left-[.5rem] before:w-px before:bg-[var(--v3-border-strong)] md:before:left-1/2">
          {items(section.data.items).map((item, i) => {
            const path = `items[${i}]`;
            return <li key={item.id} data-v3-item-id={item.id} className="relative mb-8 grid gap-y-1 pl-9 last:mb-0 md:grid-cols-2 md:gap-x-16 md:pl-0">
              <span aria-hidden="true" className="absolute left-[.5rem] top-[.45rem] h-3 w-3 -translate-x-1/2 rounded-full bg-[var(--v3-primary)] ring-4 ring-[var(--v3-bg)] md:left-1/2" />
              <div className={i % 2 === 0 ? "md:text-right" : "md:col-start-2 md:row-start-1"}>
                <span data-v3-field={path + ".period"} className="inline-block rounded-md border border-[var(--v3-border)] px-2.5 py-1 text-xs text-[var(--v3-text-muted)]">{str(item.period)}</span>
                <h3 data-v3-field={path + ".title"} style={displayStyle} className={display + " mt-2 text-xl sm:text-2xl"}>{interpolateBrandTokens(str(item.title), context.doc.brand)}</h3>
                <p data-v3-field={path + ".company"} className="text-sm text-[var(--v3-text-muted)]">{str(item.company)}</p>
              </div>
              <p data-v3-field={path + ".description"} className={`whitespace-pre-line break-words text-sm leading-relaxed text-[var(--v3-text-muted)] ${i % 2 === 1 ? "md:col-start-1 md:row-start-1 md:text-right" : ""}`}>{interpolateBrandTokens(str(item.description), context.doc.brand)}</p>
            </li>;
          })}
        </ol>
      </div>
    </section>
  );
}
