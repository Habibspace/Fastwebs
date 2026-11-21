// Shared section blocks for layout pages: a title, a statement, numbered feature columns, property cards and an index,
// a facts table, a filterable article grid, an FAQ, office columns and a visual enquiry form. Each is generic: it draws
// plain text and images it is given, and any template may use it. Styling uses the theme tokens, so palettes apply.
//
// Interaction stays local to the block that needs it: the article filter holds its own selection, the FAQ uses native
// <details>, and property cards link to pages through the renderer (no state here). Nothing here submits anything.

import React, { useMemo, useState } from "react";

const eyebrowClass = "text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-text-muted";
const headingClass = "text-web-heading-2 font-web-heading-2 text-text-primary mobile:text-web-heading-3 mobile:font-web-heading-3";
const bodyClass = "text-web-body font-web-body text-text-secondary";

/** A block's text, or nothing when it is empty. */
const shown = (value: string | undefined) => (value && value.trim() !== "" ? value : null);

export function PageTitle({ eyebrow, title, note }: { eyebrow?: string; title: string; note?: string }) {
  return (
    <section className="flex w-full flex-col items-start gap-6 px-16 pt-16 mobile:px-5 mobile:pt-10">
      <div className="flex w-full items-end justify-between gap-10 mobile:flex-col mobile:items-start">
        <div className="flex flex-col items-start gap-3">
          {shown(eyebrow) ? <span className={eyebrowClass}>{eyebrow}</span> : null}
          <h1 className="text-web-display-l font-web-display-l uppercase text-text-primary mobile:text-web-heading-1">{title}</h1>
        </div>
        {shown(note) ? <p className="max-w-[300px] whitespace-pre-line text-web-small font-web-small text-text-muted">{note}</p> : null}
      </div>
    </section>
  );
}

export function Statement({ statement, body }: { statement: string; body?: string[] }) {
  return (
    <section className="flex w-full items-start justify-between gap-16 px-16 py-16 mobile:flex-col mobile:gap-6 mobile:px-5">
      <h2 className="w-[56%] text-web-heading-2 font-web-heading-2 text-text-primary mobile:w-full mobile:text-web-heading-3 mobile:font-web-heading-3">{statement}</h2>
      <div className="flex w-[36%] flex-col items-start gap-5 mobile:w-full">
        {(body ?? []).filter((b) => b.trim() !== "").map((b, i) => (
          <p key={i} className={bodyClass}>{b}</p>
        ))}
      </div>
    </section>
  );
}

export function FeatureColumns({ heading, items }: { heading?: string; items: { title: string; body: string }[] }) {
  const list = items.filter((i) => i.title.trim() !== "");
  return (
    <section className="flex w-full flex-col items-start gap-8 px-16 py-12 mobile:px-5">
      {shown(heading) ? <h2 className={headingClass}>{heading}</h2> : null}
      <div className={`grid w-full gap-8 mobile:grid-cols-1 ${list.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
        {list.map((item) => (
          <div key={item.title} className="flex flex-col items-start gap-3 border-t border-solid border-border-subtle pt-5">
            <h3 className="text-web-heading-3 font-web-heading-3 text-text-primary">{item.title}</h3>
            <p className={bodyClass}>{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PropertyCards({ items }: { items: { image: string; alt: string; name: string; place: string; price: string; link: React.ReactNode }[] }) {
  const list = items.filter((i) => i.name.trim() !== "");
  return (
    <section className="grid w-full grid-cols-3 gap-8 px-16 py-12 mobile:grid-cols-1 mobile:px-5">
      {list.map((item) => (
        <article key={item.name} className="group flex flex-col items-start gap-4">
          <div className="h-[380px] w-full overflow-hidden mobile:h-72">
            {shown(item.image) ? (
              <img src={item.image} alt={item.alt} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none" />
            ) : null}
          </div>
          <div className="flex w-full items-end justify-between gap-4">
            <div className="flex flex-col items-start gap-1">
              <h3 className="text-web-heading-3 font-web-heading-3 uppercase text-text-primary">{item.link}</h3>
              <span className={eyebrowClass}>{item.place}</span>
            </div>
            {shown(item.price) ? <span className="text-web-small font-web-small text-text-primary">{item.price}</span> : null}
          </div>
        </article>
      ))}
    </section>
  );
}

export function PropertyIndex({ items }: { items: { number: string; name: string; place: string; link: React.ReactNode }[] }) {
  const list = items.filter((i) => i.name.trim() !== "");
  return (
    <section className="flex w-full flex-col items-start gap-0 px-16 py-12 mobile:px-5">
      {list.map((item) => (
        <div key={item.number} className="flex w-full items-center justify-between gap-6 border-t border-solid border-border-subtle py-6">
          <span className="w-12 text-web-small font-web-small text-text-muted">{item.number}</span>
          <h3 className="grow text-web-heading-3 font-web-heading-3 uppercase text-text-primary">{item.link}</h3>
          <span className={eyebrowClass}>{item.place}</span>
        </div>
      ))}
    </section>
  );
}

export function FactsTable({ heading, rows }: { heading?: string; rows: { label: string; value: string }[] }) {
  const list = rows.filter((r) => r.label.trim() !== "");
  return (
    <section className="flex w-full flex-col items-start gap-6 px-16 py-12 mobile:px-5">
      {shown(heading) ? <h2 className={headingClass}>{heading}</h2> : null}
      <dl className="grid w-full grid-cols-2 gap-x-16 mobile:grid-cols-1">
        {list.map((row) => (
          <div key={row.label} className="flex w-full items-baseline justify-between gap-6 border-t border-solid border-border-subtle py-5">
            <dt className="text-web-small font-web-small uppercase tracking-widest text-text-primary">{row.label}</dt>
            <dd className="text-right text-web-small font-web-small text-text-muted">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A grid of articles with a category filter. The selected category is local to this block. */
export function ArticleGrid({
  items,
}: {
  items: { image: string; alt: string; category: string; title: string; date: string; link: React.ReactNode }[];
}) {
  const list = items.filter((i) => i.title.trim() !== "");
  const categories = useMemo(() => Array.from(new Set(list.map((i) => i.category).filter((c) => c.trim() !== ""))), [list]);
  const [active, setActive] = useState<string>("All");
  const visible = active === "All" ? list : list.filter((i) => i.category === active);
  return (
    <section className="flex w-full flex-col items-start gap-10 px-16 py-12 mobile:px-5">
      <div role="group" aria-label="Filter articles" className="flex flex-wrap gap-2">
        {["All", ...categories].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={active === c}
            onClick={() => setActive(c)}
            className={`rounded-full border border-solid px-4 py-2 text-web-eyebrow font-web-eyebrow uppercase tracking-widest transition-colors motion-reduce:transition-none ${
              active === c ? "border-text-primary bg-text-primary text-surface-page" : "border-border-subtle text-text-primary hover:border-border-strong"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="grid w-full grid-cols-3 gap-x-8 gap-y-12 mobile:grid-cols-1">
        {visible.map((item) => (
          <article key={item.title} className="group flex flex-col items-start gap-4">
            <div className="h-[260px] w-full overflow-hidden">
              {shown(item.image) ? (
                <img src={item.image} alt={item.alt} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none" />
              ) : null}
            </div>
            <span className={eyebrowClass}>{item.category}</span>
            <h3 className="text-web-heading-3 font-web-heading-3 text-text-primary">{item.link}</h3>
            <span className={eyebrowClass}>{item.date}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

export function FaqAccordion({ heading, items }: { heading: string; items: { question: string; answer: string }[] }) {
  const list = items.filter((i) => i.question.trim() !== "");
  return (
    <section className="grid w-full grid-cols-3 gap-16 px-16 py-16 mobile:grid-cols-1 mobile:px-5">
      <h2 className={headingClass}>{heading}</h2>
      <div className="col-span-2 flex flex-col mobile:col-span-1">
        {list.map((item) => (
          <details key={item.question} className="group border-t border-solid border-border-subtle py-5 last:border-b">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-web-body font-web-body text-text-primary">
              {item.question}
              <span aria-hidden className="text-text-muted transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none">+</span>
            </summary>
            <p className={`${bodyClass} pt-3`}>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function OfficeColumns({ items }: { items: { title: string; lines: string[] }[] }) {
  const list = items.filter((i) => i.title.trim() !== "");
  return (
    <section className="grid w-full grid-cols-4 gap-10 border-t border-solid border-border-subtle px-16 py-12 mobile:grid-cols-1 mobile:px-5">
      {list.map((item) => (
        <div key={item.title} className="flex flex-col items-start gap-3">
          <span className={eyebrowClass}>{item.title}</span>
          {item.lines.filter((l) => l.trim() !== "").map((l) => (
            <span key={l} className={bodyClass}>{l}</span>
          ))}
        </div>
      ))}
    </section>
  );
}

/**
 * An enquiry form, drawn for appearance. It does not submit anywhere and says so, so a visitor is never led to think an
 * enquiry was sent. Connecting it to a backend is a separate, later piece of work.
 */
export function EnquiryForm({
  heading,
  intro,
  fields,
  messageLabel,
  submitLabel,
  note,
}: {
  heading: string;
  intro: string;
  fields: string[];
  messageLabel: string;
  submitLabel: string;
  note: string;
}) {
  const list = fields.filter((f) => f.trim() !== "");
  return (
    <section className="grid w-full grid-cols-3 gap-16 px-16 py-16 mobile:grid-cols-1 mobile:px-5">
      <div className="flex flex-col items-start gap-4">
        <h2 className={headingClass}>{heading}</h2>
        <p className={bodyClass}>{intro}</p>
      </div>
      <form className="col-span-2 grid grid-cols-2 gap-x-8 gap-y-6 mobile:col-span-1 mobile:grid-cols-1" onSubmit={(e) => e.preventDefault()} aria-describedby="enquiry-note">
        {list.map((label) => (
          <label key={label} className="flex flex-col gap-2 text-web-small font-web-small text-text-muted">
            {label}
            <input type="text" className="h-10 border-b border-solid border-border-strong bg-transparent text-web-body text-text-primary outline-none focus-visible:border-border-brand" />
          </label>
        ))}
        {shown(messageLabel) ? (
          <label className="col-span-2 flex flex-col gap-2 text-web-small font-web-small text-text-muted">
            {messageLabel}
            <textarea className="h-28 border-b border-solid border-border-strong bg-transparent py-2 text-web-body text-text-primary outline-none focus-visible:border-border-brand" />
          </label>
        ) : null}
        <div className="col-span-2 flex items-center justify-between gap-6 mobile:flex-col mobile:items-start">
          <p id="enquiry-note" className="max-w-[360px] text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-text-muted">{note}</p>
          <button type="button" disabled className="rounded-full bg-action-accent px-8 py-4 text-web-small font-web-small text-text-on-accent opacity-70">
            {submitLabel}
          </button>
        </div>
      </form>
    </section>
  );
}
