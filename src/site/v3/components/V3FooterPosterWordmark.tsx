// Reusable full-bleed poster footer with journal signup (preview-only), 3 sitemap columns,
// legal/contact meta bar, and oversized bottom watermark wordmark (core.footer/poster-wordmark).

import { useState, type FormEvent } from "react";
import { hasVisibleMobileActions } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3 } from "../types";
import { V3Link } from "./V3Link";

interface ParsedFooterLink {
  label: string;
  target: LinkTargetV3;
}

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function parseLinkLines(raw: string): ParsedFooterLink[] {
  if (!raw.trim()) return [];
  return raw
    .split("\n")
    .map((line) => {
      const [label, pageId] = line.split("|").map((s) => s.trim());
      if (!label || !pageId) return null;
      return {
        label,
        target: pageId.startsWith("http")
          ? { type: "url", value: pageId }
          : { type: "page", value: pageId },
      };
    })
    .filter((entry): entry is ParsedFooterLink => entry !== null);
}

export function V3FooterPosterWordmark({ section, context }: V3SectionRenderProps) {
  const { doc, page, footerMode, interactive, onNavigate } = context;
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (footerMode === "hidden") return null;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const copyright = interpolateBrandTokens(readText(section.data, "copyright"), doc.brand);
  const watermark = interpolateBrandTokens(readText(section.data, "watermark"), doc.brand) || doc.brand.name;
  const showWatermark = section.options?.showWatermark !== false;
  const showNewsletter = section.options?.showNewsletter !== false;

  const columns = [
    {
      headingKey: "col1Heading",
      linksKey: "col1Links",
      heading: interpolateBrandTokens(readText(section.data, "col1Heading"), doc.brand),
      links: parseLinkLines(readText(section.data, "col1Links")),
    },
    {
      headingKey: "col2Heading",
      linksKey: "col2Links",
      heading: interpolateBrandTokens(readText(section.data, "col2Heading"), doc.brand),
      links: parseLinkLines(readText(section.data, "col2Links")),
    },
    {
      headingKey: "col3Heading",
      linksKey: "col3Links",
      heading: interpolateBrandTokens(readText(section.data, "col3Heading"), doc.brand),
      links: parseLinkLines(readText(section.data, "col3Links")),
    },
  ].filter((c) => c.heading.trim() || c.links.length > 0);

  const mobileBarPad = hasVisibleMobileActions(doc) ? "pb-16 md:pb-0" : "pb-0";

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <footer
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="footer"
      data-v3-footer-mode={footerMode}
      className={`relative w-full overflow-x-clip bg-[var(--v3-primary)] pt-14 text-[var(--v3-on-primary)] sm:pt-18 ${mobileBarPad}`}
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 gap-12 border-b border-white/20 pb-16 sm:pb-24 lg:grid-cols-12 lg:gap-16">
          {/* Newsletter Column */}
          {showNewsletter ? (
            <div className="lg:col-span-5">
              {eyebrow.trim() ? (
                <p
                  data-v3-field="eyebrow"
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-white/90 sm:text-base"
                >
                  {eyebrow}
                </p>
              ) : null}
              <h3
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)" }}
                className="max-w-sm text-2xl font-medium leading-snug tracking-tight text-white sm:text-3xl md:text-4xl"
              >
                {heading}
              </h3>
              {body.trim() ? (
                <p
                  data-v3-field="body"
                  className="mt-3 max-w-md text-sm font-light leading-relaxed text-white/85 sm:text-base"
                >
                  {body}
                </p>
              ) : null}

              <form onSubmit={handleSubscribe} className="mt-8 flex max-w-md flex-col items-stretch gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  aria-label="Email address"
                  className="flex-1 border border-white/35 bg-white/10 px-4 py-3 text-sm text-white placeholder-white/70 focus:border-white focus:bg-white/15 focus:outline-none sm:text-base"
                />
                <button
                  type="submit"
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 bg-white px-6 py-3 text-sm font-bold uppercase tracking-widest text-[var(--v3-primary)] shadow-sm transition-colors hover:bg-[#F4F1EA]"
                >
                  {submitted ? (
                    <>
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                      <span>Preview saved</span>
                    </>
                  ) : (
                    <>
                      <span>Sign me up</span>
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </>
                  )}
                </button>
              </form>
              {submitted ? (
                <p className="mt-2 text-xs text-white/90">
                  Preview form only — no mailing list backend is connected.
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Sitemap Columns */}
          <div className={`${showNewsletter ? "lg:col-span-7" : "lg:col-span-12"} grid grid-cols-2 gap-8 sm:grid-cols-3`}>
            {columns.map((col, colIdx) => (
              <div key={col.headingKey} className={colIdx === 2 ? "col-span-2 sm:col-span-1" : ""}>
                <h4
                  data-v3-field={col.headingKey}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mb-4 border-b border-white/20 pb-2 text-base font-semibold uppercase tracking-[0.16em] text-white"
                >
                  {col.heading}
                </h4>
                <ul className="space-y-2.5 text-sm text-white/85">
                  {col.links.map((link) => (
                    <li key={`${col.headingKey}-${link.label}`}>
                      <V3Link
                        target={link.target}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        className="transition-colors hover:text-white"
                      >
                        {link.label}
                      </V3Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Legal & Contact Row */}
        <div
          style={{ fontFamily: "var(--v3-font-condensed)" }}
          className="flex flex-col items-start justify-between gap-4 pt-8 pb-10 text-sm uppercase tracking-[0.16em] text-white/85 md:flex-row md:items-center sm:text-base"
        >
          <p data-v3-field="brand.address">
            {doc.brand.name}
            {doc.brand.address ? ` · ${doc.brand.address}` : ""}
          </p>
          <p data-v3-field="copyright">{copyright}</p>
          <div className="flex flex-wrap items-center gap-3 text-white">
            {doc.brand.phone ? (
              <V3Link
                target={{ type: "phone", value: doc.brand.phone }}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className="transition-opacity hover:opacity-75"
              >
                <span data-v3-field="brand.phone">{doc.brand.phone}</span>
              </V3Link>
            ) : null}
            {doc.brand.phone && doc.brand.email ? <span aria-hidden="true">·</span> : null}
            {doc.brand.email ? (
              <V3Link
                target={{ type: "email", value: doc.brand.email }}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className="transition-opacity hover:opacity-75"
              >
                <span data-v3-field="brand.email">{doc.brand.email}</span>
              </V3Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Oversized Watermark Wordmark */}
      {showWatermark && watermark.trim() ? (
        <div className="pointer-events-none mt-2 w-full overflow-hidden select-none sm:mt-4">
          <div
            data-v3-field="watermark"
            style={{ fontFamily: "var(--v3-font-display)" }}
            className="translate-y-[18%] whitespace-nowrap text-center text-[17vw] font-black leading-none tracking-[0.22em] text-white/85 uppercase"
          >
            {watermark}
          </div>
        </div>
      ) : null}
    </footer>
  );
}
