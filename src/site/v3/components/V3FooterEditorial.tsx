// Milestone 3C Editorial & Monument Footer variants rendered from V3Footer:
// - core.footer/monument-wordmark: Oversized fluidly scaled wordmark with balanced directory, contact, and socials
// - core.footer/editorial-signature: Centered refined hospitality/studio signature framed by crisp rules

import type { CSSProperties } from "react";
import { safeSocialHref } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";

function readQuickLinks(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

function getSocialLinks(brand: V3SectionRenderProps["context"]["doc"]["brand"]) {
  const entries: { id: string; label: string; href: string }[] = [];
  const specs = [
    { key: "instagram" as const, label: "Instagram" },
    { key: "linkedin" as const, label: "LinkedIn" },
    { key: "facebook" as const, label: "Facebook" },
  ];
  for (const spec of specs) {
    const raw = brand[spec.key];
    if (!raw) continue;
    const href = safeSocialHref(spec.key, raw);
    if (href) entries.push({ id: spec.key, label: spec.label, href });
  }
  return entries;
}

function resolveMonumentWordmarkSize(name: string): string {
  const length = name.trim().length;
  if (length <= 14) {
    return "text-[clamp(2.75rem,11vw,8.5rem)] leading-[0.9] tracking-[-0.038em]";
  }
  if (length <= 26) {
    return "text-[clamp(2.15rem,7.2vw,5.75rem)] leading-[0.94] tracking-[-0.032em]";
  }
  return "text-[clamp(1.75rem,4.6vw,3.9rem)] leading-[1.02] tracking-[-0.025em]";
}

export function renderEditorialFooterVariant(
  { section, variant, context }: V3SectionRenderProps,
  bottomBarPad: string,
) {
  if (variant.id !== "monument-wordmark" && variant.id !== "editorial-signature") {
    return null;
  }

  const { doc, page, footerMode, interactive, onNavigate } = context;
  const rawSummary = typeof section.data.summary === "string" ? section.data.summary : "";
  const summary = rawSummary ? interpolateBrandTokens(rawSummary, doc.brand) : "";
  const rawCopyright =
    typeof section.data.copyright === "string" ? section.data.copyright : `© ${doc.brand.name}`;
  const copyright = interpolateBrandTokens(rawCopyright, doc.brand);
  const showSocials = section.options?.showSocials !== false;
  const socials = showSocials ? getSocialLinks(doc.brand) : [];
  const footerLabel=(key:string,fallback:string)=>typeof section.data[key]==="string"&&section.data[key] ? interpolateBrandTokens(section.data[key] as string,doc.brand) : fallback;
  const quickLinks = readQuickLinks(section.data.quickLinks);
  const navLinks = quickLinks.length > 0 ? quickLinks : doc.chrome.navigation;

  if (variant.id === "monument-wordmark") {
    const showContact = section.options?.showContact !== false;
    const wideWordmark = section.options?.wideWordmark === true;
    const wordmarkSizeClass = resolveMonumentWordmarkSize(doc.brand.name);
    const wordmarkFit = Math.max(3.0,Array.from(doc.brand.name).length * .65);

    return (
      <footer
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="footer"
        data-v3-footer-mode={footerMode}
        className={`border-t border-[var(--v3-border)] bg-[var(--v3-surface)] pt-14 text-[var(--v3-text)] sm:pt-20 ${bottomBarPad}`}
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-12 lg:pb-16">
            <div className="sm:col-span-2 lg:col-span-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)]" data-v3-field={section.data.summaryLabel ? "summaryLabel" : undefined}>
                {footerLabel("summaryLabel","Practice")}
              </p>
              {summary ? (
                <p
                  data-v3-field="summary"
                  className="mt-4 max-w-[38ch] text-sm leading-[1.7] text-[var(--v3-text)] sm:text-base whitespace-pre-line"
                >
                  {summary}
                </p>
              ) : null}
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)]" data-v3-field={section.data.linksLabel ? "linksLabel" : undefined}>
                {footerLabel("linksLabel","Index")}
              </h3>
              <ul className="mt-4 space-y-2 text-sm">
                {navLinks.map((entry, idx) => {
                  const label = "label" in entry && typeof entry.label === "string" ? entry.label : "";
                  const target = entry.target as LinkTargetV3 | undefined;
                  return (
                    <li key={entry.id} data-v3-item-id={entry.id}>
                      <V3Link
                        target={target}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        className="inline-flex min-h-[32px] items-center text-[var(--v3-text)] transition-colors hover:text-[var(--v3-accent)]"
                      >
                        <span
                          data-v3-field={
                            quickLinks.length > 0 ? `quickLinks[${idx}].label` : `nav.${entry.id}.label`
                          }
                        >
                          {label}
                        </span>
                      </V3Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {showContact ? (
              <div className="lg:col-span-4">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)]" data-v3-field={section.data.contactLabel ? "contactLabel" : undefined}>
                  {footerLabel("contactLabel","Studio")}
                </h3>
                <div className="mt-4 space-y-2 text-sm text-[var(--v3-text-muted)]">
                  {doc.brand.address ? (
                    <p data-v3-field="brand.address" className="whitespace-pre-line text-[var(--v3-text)]">
                      {doc.brand.address}
                    </p>
                  ) : null}
                  {doc.brand.email ? (
                    <p>
                      <V3Link
                        target={{ type: "email", value: doc.brand.email }}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        className="break-all hover:text-[var(--v3-text)]"
                      >
                        <span data-v3-field="brand.email">{doc.brand.email}</span>
                      </V3Link>
                    </p>
                  ) : null}
                  {doc.brand.phone ? (
                    <p>
                      <V3Link
                        target={{ type: "phone", value: doc.brand.phone }}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        className="hover:text-[var(--v3-text)]"
                      >
                        <span data-v3-field="brand.phone">{doc.brand.phone}</span>
                      </V3Link>
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className={`border-t border-[var(--v3-border)] py-8 sm:py-12 ${wideWordmark ? "v3-footer-wide-wrap" : ""}`}>
            <p
              data-v3-field="brand.name"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance", ...(wideWordmark ? {"--v3-wide-word-fit":wordmarkFit} : {}) } as CSSProperties}
              className={`w-full max-w-full break-words font-normal text-[var(--v3-text)] ${wideWordmark ? "v3-footer-wide-word" : wordmarkSizeClass}`}
            >
              {doc.brand.name}
            </p>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--v3-border)] pt-6 text-xs text-[var(--v3-text-muted)] sm:flex-row sm:items-center">
            <span data-v3-field="copyright">{copyright}</span>
            {socials.length > 0 ? (
              <div className="flex flex-wrap items-center gap-6 uppercase tracking-[0.14em]">
                {socials.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!interactive) e.preventDefault();
                    }}
                    className="hover:text-[var(--v3-text)]"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </footer>
    );
  }

  // core.footer/editorial-signature
  const showRules = section.options?.showRules !== false;

  return (
    <footer
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="footer"
      data-v3-footer-mode={footerMode}
      className={`border-t border-[var(--v3-border)] bg-[var(--v3-bg)] pt-16 text-[var(--v3-text)] sm:pt-20 ${bottomBarPad}`}
    >
      <div className="mx-auto flex w-full max-w-[var(--v3-content-max)] flex-col items-center px-5 text-center sm:px-8 lg:px-12">
        <p
          data-v3-field="brand.name"
          style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
          className="max-w-full break-words text-[clamp(1.85rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.02em]"
        >
          {doc.brand.name}
        </p>

        {summary ? (
          <p
            data-v3-field="summary"
            className="mt-4 max-w-[46ch] text-sm leading-[1.68] text-[var(--v3-text-muted)] whitespace-pre-line"
          >
            {summary}
          </p>
        ) : null}

        {navLinks.length > 0 ? (
          <nav
            aria-label="Footer navigation"
            className={`mt-9 flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-8 gap-y-3 py-5 text-xs uppercase tracking-[0.16em] ${
              showRules ? "border-y border-[var(--v3-border)]" : ""
            }`}
          >
            {navLinks.map((entry, idx) => {
              const label = "label" in entry && typeof entry.label === "string" ? entry.label : "";
              const target = entry.target as LinkTargetV3 | undefined;
              return (
                <V3Link
                  key={entry.id}
                  target={target}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  className="text-[var(--v3-text)] transition-colors hover:text-[var(--v3-accent)]"
                >
                  <span
                    data-v3-field={
                      quickLinks.length > 0 ? `quickLinks[${idx}].label` : `nav.${entry.id}.label`
                    }
                  >
                    {label}
                  </span>
                </V3Link>
              );
            })}
          </nav>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--v3-text-muted)]">
          {doc.brand.email ? (
            <V3Link
              target={{ type: "email", value: doc.brand.email }}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              className="hover:text-[var(--v3-text)]"
            >
              <span data-v3-field="brand.email">{doc.brand.email}</span>
            </V3Link>
          ) : null}
          {doc.brand.phone ? (
            <V3Link
              target={{ type: "phone", value: doc.brand.phone }}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              className="hover:text-[var(--v3-text)]"
            >
              <span data-v3-field="brand.phone">{doc.brand.phone}</span>
            </V3Link>
          ) : null}
          {doc.brand.hours ? (
            <span data-v3-field="brand.hours" className="whitespace-pre-line">
              {doc.brand.hours}
            </span>
          ) : null}
        </div>

        {socials.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-6 text-[11px] uppercase tracking-[0.16em] text-[var(--v3-text-muted)]">
            {socials.map((s) => (
              <a
                key={s.id}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!interactive) e.preventDefault();
                }}
                className="transition-colors hover:text-[var(--v3-text)]"
              >
                {s.label}
              </a>
            ))}
          </div>
        ) : null}

        <div className="mt-10 w-full border-t border-[var(--v3-border)] pt-6 text-xs text-[var(--v3-text-muted)]">
          <span data-v3-field="copyright">{copyright}</span>
        </div>
      </div>
    </footer>
  );
}
