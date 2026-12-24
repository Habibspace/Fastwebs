// Reusable material provenance & interactive swatch dossier section (core.features/swatch-dossier).
// Supports three layouts via section.options.layout:
// - "grid": 3-column provenance cards (origin, heading, body, specification footer).
// - "pillars": 4-column numbered principles cards on warm surface.
// - "interactive": tactile swatch selector tabs + detailed specification dossier + preview-only sample kit form.

import { useState, type FormEvent } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function readItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

function strField(item: ListItemV3, key: string): string {
  const val = item[key];
  return typeof val === "string" ? val : "";
}

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) {
    return undefined;
  }
  return obj as unknown as LinkTargetV3;
}

export function V3FeaturesSwatchDossier({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const layout =
    section.options?.layout === "interactive"
      ? "interactive"
      : section.options?.layout === "pillars"
        ? "pillars"
        : "grid";
  const items = readItems(section.data.items);

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const footerCtaLabel = interpolateBrandTokens(readText(section.data, "footerCtaLabel"), doc.brand);
  const footerCtaLink = asLinkTarget(section.data.footerCtaLink);
  const sampleTitle = interpolateBrandTokens(readText(section.data, "sampleTitle"), doc.brand);
  const sampleBody = interpolateBrandTokens(readText(section.data, "sampleBody"), doc.brand);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sampleName, setSampleName] = useState("");
  const [sampleEmail, setSampleEmail] = useState("");
  const [sampleAddress, setSampleAddress] = useState("");
  const [sampleSubmitted, setSampleSubmitted] = useState(false);

  const safeIdx = items.length > 0 ? Math.min(selectedIdx, items.length - 1) : 0;
  const current = items[safeIdx];

  const handleSampleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!sampleName.trim() || !sampleEmail.trim() || !sampleAddress.trim()) return;
    setSampleSubmitted(true);
  };

  if (layout === "pillars") {
    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        className="w-full border-t border-[var(--v3-border)] bg-[var(--v3-bg)] py-14 text-[var(--v3-text)] sm:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          {eyebrow.trim() ? (
            <p
              data-v3-field="eyebrow"
              style={{ fontFamily: "var(--v3-font-condensed)" }}
              className="mb-8 text-xs uppercase tracking-[0.2em] text-[var(--v3-primary)] sm:text-sm"
            >
              {eyebrow}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item, idx) => (
              <div
                key={item.id}
                data-v3-item-id={item.id}
                className="flex flex-col justify-between border border-[var(--v3-primary)]/25 bg-[var(--v3-surface)] p-6"
              >
                <div>
                  <p
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className="mb-4 text-xs tracking-[0.16em] text-[var(--v3-primary)] tabular-nums"
                  >
                    ({strField(item, "indexLabel") || String(idx + 1).padStart(2, "0")})
                  </p>
                  <h3
                    data-v3-field={`items[${idx}].title`}
                    style={{ fontFamily: "var(--v3-font-serif)" }}
                    className="mb-2 text-base font-medium uppercase tracking-wide text-[var(--v3-text)]"
                  >
                    {interpolateBrandTokens(strField(item, "title"), doc.brand)}
                  </h3>
                  <p
                    data-v3-field={`items[${idx}].description`}
                    className="text-xs leading-relaxed text-[var(--v3-text-muted)] sm:text-sm"
                  >
                    {interpolateBrandTokens(strField(item, "description"), doc.brand)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (layout === "interactive" && current) {
    const swatchHex = strField(current, "swatchColor") || "#D9CEBA";
    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        className="w-full bg-[var(--v3-bg)] py-10 text-[var(--v3-text)] sm:py-14"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          {/* Swatch Selector Tabs */}
          <div className="flex flex-wrap gap-2.5 border-b border-[var(--v3-border)] pb-6">
            {items.map((item, idx) => {
              const active = idx === safeIdx;
              const hex = strField(item, "swatchColor") || "#D9CEBA";
              return (
                <button
                  key={item.id}
                  type="button"
                  data-v3-item-id={item.id}
                  onClick={() => setSelectedIdx(idx)}
                  aria-pressed={active}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className={`inline-flex cursor-pointer items-center gap-2 border px-3.5 py-2 text-xs uppercase tracking-[0.14em] transition-colors sm:text-sm ${
                    active
                      ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
                      : "border-[var(--v3-border-strong)] bg-[var(--v3-surface)] text-[var(--v3-text)] hover:border-[var(--v3-primary)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: hex }}
                    className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                  />
                  <span data-v3-field={`items[${idx}].title`}>{strField(item, "title")}</span>
                </button>
              );
            })}
          </div>

          {/* Detailed Dossier Grid */}
          <div className="grid grid-cols-1 items-start gap-8 pt-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <div className="border border-[var(--v3-primary)]/25 bg-[var(--v3-surface)] p-7 sm:p-9">
                <div
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mb-5 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[var(--v3-primary)]"
                >
                  <span>{strField(current, "category")}</span>
                  <span>DOSSIER {String(safeIdx + 1).padStart(2, "0")}</span>
                </div>

                <div
                  style={{ backgroundColor: swatchHex }}
                  className="mb-6 flex aspect-[4/3] w-full flex-col justify-end border border-[var(--v3-primary)]/25 p-5 shadow-inner"
                >
                  <div className="max-w-xs bg-black/45 p-3 text-white backdrop-blur-xs">
                    <p
                      style={{ fontFamily: "var(--v3-font-condensed)" }}
                      className="text-[11px] uppercase tracking-wider opacity-90"
                    >
                      Swatch Specification
                    </p>
                    <p style={{ fontFamily: "var(--v3-font-serif)" }} className="mt-0.5 text-base font-medium">
                      {strField(current, "title")}
                    </p>
                  </div>
                </div>

                <dl className="space-y-3 text-xs sm:text-sm">
                  {[
                    ["Origin", strField(current, "origin")],
                    ["Certification", strField(current, "certification")],
                    ["Durability Grade", strField(current, "durability")],
                    ["Surface Finish", strField(current, "finish")],
                  ].map(([label, val]) =>
                    val ? (
                      <div key={label} className="flex justify-between gap-4 border-b border-[var(--v3-primary)]/15 pb-2">
                        <dt
                          style={{ fontFamily: "var(--v3-font-condensed)" }}
                          className="shrink-0 uppercase tracking-wider text-[var(--v3-primary)]"
                        >
                          {label}
                        </dt>
                        <dd className="text-right font-medium text-[var(--v3-text)]">{val}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="text-xs uppercase tracking-[0.25em] text-[var(--v3-primary)]"
              >
                Material Archive
              </p>
              <h2
                data-v3-field={`items[${safeIdx}].title`}
                style={{ fontFamily: "var(--v3-font-serif)" }}
                className="mt-2 mb-1 text-3xl font-normal text-[var(--v3-text)] sm:text-4xl"
              >
                {strField(current, "title")}
              </h2>
              {strField(current, "subhead") ? (
                <p
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mb-6 text-xs uppercase tracking-wider text-[var(--v3-primary)] sm:text-sm"
                >
                  {strField(current, "subhead")}
                </p>
              ) : null}

              <p
                data-v3-field={`items[${safeIdx}].description`}
                className="mb-8 text-sm leading-relaxed text-[var(--v3-text)]/85 sm:text-base"
              >
                {strField(current, "description")}
              </p>

              {strField(current, "care") ? (
                <div className="mb-8 border border-[var(--v3-primary)]/20 bg-[var(--v3-surface-muted)] p-6">
                  <div
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[var(--v3-primary)]"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2.69 5.66 9.03a9 9 0 1 0 12.68 0z" />
                    </svg>
                    <span>Care & Preservation Regime</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--v3-text)]/90 sm:text-sm">
                    {strField(current, "care")}
                  </p>
                </div>
              ) : null}

              {footerCtaLabel.trim() && footerCtaLink ? (
                <div className="border-t border-[var(--v3-primary)]/20 pt-5">
                  <V3Link
                    target={footerCtaLink}
                    doc={doc}
                    currentPageId={page.id}
                    interactive={interactive}
                    onNavigate={onNavigate}
                    className="inline-block bg-[var(--v3-primary)] px-6 py-2.5 text-xs uppercase tracking-[0.16em] text-[var(--v3-on-primary)] transition-colors hover:bg-[var(--v3-text)] sm:text-sm"
                  >
                    <span data-v3-field="footerCtaLabel" style={{ fontFamily: "var(--v3-font-condensed)" }}>
                      {footerCtaLabel}
                    </span>
                  </V3Link>
                </div>
              ) : null}
            </div>
          </div>

          {/* Preview-only Swatch Box Request */}
          {sampleTitle.trim() ? (
            <div className="mt-16 bg-[var(--v3-primary)] p-8 text-[var(--v3-on-primary)] sm:p-12">
              <div className="mx-auto max-w-4xl">
                <p
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mb-2 text-xs uppercase tracking-[0.25em] text-white/80 sm:text-sm"
                >
                  Complimentary Swatch Archive
                </p>
                <h3
                  data-v3-field="sampleTitle"
                  style={{ fontFamily: "var(--v3-font-serif)" }}
                  className="mb-3 text-2xl italic sm:text-4xl"
                >
                  {sampleTitle}
                </h3>
                {sampleBody.trim() ? (
                  <p
                    data-v3-field="sampleBody"
                    className="mb-6 max-w-2xl text-xs leading-relaxed text-white/90 sm:text-sm"
                  >
                    {sampleBody}
                  </p>
                ) : null}

                {sampleSubmitted ? (
                  <div className="flex items-center gap-3 border border-white/40 bg-white/10 p-4 text-sm">
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>Preview only — sample box request is not sent to a live backend.</span>
                  </div>
                ) : (
                  <form onSubmit={handleSampleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={sampleName}
                      onChange={(e) => setSampleName(e.target.value)}
                      className="border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-white/70 focus:border-white focus:bg-white/20 focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email Address"
                      value={sampleEmail}
                      onChange={(e) => setSampleEmail(e.target.value)}
                      className="border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-white/70 focus:border-white focus:bg-white/20 focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Mailing Address & City"
                      value={sampleAddress}
                      onChange={(e) => setSampleAddress(e.target.value)}
                      className="border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-white/70 focus:border-white focus:bg-white/20 focus:outline-none"
                    />
                    <div className="sm:col-span-3 mt-1 flex flex-wrap items-center gap-4">
                      <button
                        type="submit"
                        style={{ fontFamily: "var(--v3-font-condensed)" }}
                        className="inline-flex cursor-pointer items-center gap-2 bg-white px-7 py-3 text-sm font-bold uppercase tracking-[0.18em] text-[var(--v3-primary)] transition-colors hover:bg-[var(--v3-bg)]"
                      >
                        <span>Request sample box</span>
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                          <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
                        </svg>
                      </button>
                      <span className="text-[11px] text-white/75">
                        Preview form only — no external dispatch is connected.
                      </span>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  // Default: 3-column provenance grid
  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full border-t border-[var(--v3-border)] bg-[var(--v3-bg)] py-12 text-[var(--v3-text)] sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-12">
        {(heading.trim() || intro.trim()) ? (
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--v3-border)] pb-6 sm:pb-8 md:flex-row md:items-end">
            {heading.trim() ? (
              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)" }}
                className="text-[clamp(2rem,4vw,3.15rem)] font-medium tracking-tight text-[var(--v3-text)]"
              >
                {heading}
              </h2>
            ) : null}
            {intro.trim() ? (
              <p
                data-v3-field="intro"
                className="max-w-md text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base md:text-right"
              >
                {intro}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-8 pt-12 md:grid-cols-3">
          {items.map((item, idx) => (
            <article
              key={item.id}
              data-v3-item-id={item.id}
              className="flex flex-col justify-between border border-[var(--v3-border)] bg-[var(--v3-bg)] p-6 transition-all duration-300 hover:border-[var(--v3-text)]/40 hover:shadow-[0_12px_28px_rgba(0,0,0,0.04)] sm:p-8"
            >
              <div>
                {strField(item, "origin") ? (
                  <p
                    data-v3-field={`items[${idx}].origin`}
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className="mb-3 text-sm font-semibold uppercase tracking-widest text-[var(--v3-text-muted)] sm:text-base"
                  >
                    {interpolateBrandTokens(strField(item, "origin"), doc.brand)}
                  </p>
                ) : null}
                <h3
                  data-v3-field={`items[${idx}].title`}
                  style={{ fontFamily: "var(--v3-font-display)" }}
                  className="mb-3 text-xl font-semibold text-[var(--v3-text)] sm:text-2xl"
                >
                  {interpolateBrandTokens(strField(item, "title"), doc.brand)}
                </h3>
                <p
                  data-v3-field={`items[${idx}].description`}
                  className="text-sm font-light leading-relaxed text-[var(--v3-text-muted)] sm:text-base"
                >
                  {interpolateBrandTokens(strField(item, "description"), doc.brand)}
                </p>
              </div>
              {strField(item, "spec") ? (
                <p
                  data-v3-field={`items[${idx}].spec`}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mt-8 border-t border-[var(--v3-border)] pt-4 text-sm font-medium uppercase tracking-wider text-[var(--v3-text)]/75 sm:text-base"
                >
                  {strField(item, "spec")}
                </p>
              ) : null}
            </article>
          ))}
        </div>

        {footerCtaLabel.trim() && footerCtaLink ? (
          <div className="mt-10 border-t border-[var(--v3-primary)]/20 pt-8 text-center">
            <V3Link
              target={footerCtaLink}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              dataField="footerCtaLink"
              className="inline-block border border-[var(--v3-primary)] px-6 py-2.5 text-base uppercase tracking-[0.16em] text-[var(--v3-primary)] transition-colors hover:border-[var(--v3-text)] hover:text-[var(--v3-text)] sm:text-lg"
            >
              <span data-v3-field="footerCtaLabel" style={{ fontFamily: "var(--v3-font-condensed)" }}>
                {footerCtaLabel}
              </span>
            </V3Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
