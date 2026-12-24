import { V3FooterFadedDirectory } from "./V3FooterFadedDirectory";
// Client-facing v3 Site Footer component rendering core.footer/multi-column and core.footer/simple.
// Respects footerMode overrides ("inherit", "minimal", "hidden"), column count options (2-4),
// {{name}} brand interpolation, optional socials, quickLinks, and mobile action bar padding.

import { hasVisibleMobileActions, safeSocialHref } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3BusinessLogo } from "./V3BusinessLogo";
import { renderEditorialFooterVariant } from "./V3FooterEditorial";
import { V3FooterCompactDirectory } from "./V3FooterCompactDirectory";
import { V3FooterPosterWordmark } from "./V3FooterPosterWordmark";
import { V3Link } from "./V3Link";

function readQuickLinks(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry) && typeof (entry as { id?: unknown }).id === "string",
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

export function V3Footer(props: V3SectionRenderProps) {
  const { section, variant, context } = props;
  const { doc, page, footerMode, interactive, onNavigate } = context;

  if (footerMode === "hidden") return null;

  const rawSummary = typeof section.data.summary === "string" ? section.data.summary : "";
  const summary = rawSummary ? interpolateBrandTokens(rawSummary, doc.brand) : "";
  const rawCopyright = typeof section.data.copyright === "string" ? section.data.copyright : `© ${doc.brand.name}`;
  const copyright = interpolateBrandTokens(rawCopyright, doc.brand);
  const showSocials = section.options?.showSocials !== false;
  const socials = showSocials ? getSocialLinks(doc.brand) : [];
  const mobileBarEnabled = hasVisibleMobileActions(doc);
  const bottomBarPad = mobileBarEnabled ? "pb-20 md:pb-10" : "pb-10";

  if (footerMode === "minimal") {
    return (
      <footer
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="footer"
        data-v3-footer-mode={footerMode}
        className={`border-t border-[var(--v3-border)] bg-[var(--v3-bg)] pt-8 text-[var(--v3-text)] ${bottomBarPad}`}
      >
        <div className="mx-auto flex w-full max-w-[var(--v3-content-max)] flex-col items-start justify-between gap-4 px-5 text-xs text-[var(--v3-text-muted)] sm:flex-row sm:items-center sm:px-8 lg:px-12">
          <span data-v3-field="copyright">{copyright}</span>
          <div className="flex flex-wrap items-center gap-6">
            {doc.chrome.navigation.slice(0, 4).map((item) => (
              <V3Link
                key={item.id}
                target={item.target}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className="hover:text-[var(--v3-text)]"
              >
                <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
              </V3Link>
            ))}
          </div>
        </div>
      </footer>
    );
  }

  if (variant.id === "compact-directory") {
    return <V3FooterCompactDirectory {...props} />;
  }

  if (variant.id === "poster-wordmark") {
    return <V3FooterPosterWordmark {...props} />;
  }

  if (variant.id === "monument-wordmark" && section.options?.fadedTop === true) {
    return <V3FooterFadedDirectory {...props} />;
  }

  const editorial = renderEditorialFooterVariant({ section, variant, context }, bottomBarPad);
  if (editorial) return editorial;

  if (variant.id === "simple") {
    return (
      <footer
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="footer"
        data-v3-footer-mode={footerMode}
        className={`border-t border-[var(--v3-border)] bg-[var(--v3-bg)] pt-14 text-[var(--v3-text)] ${bottomBarPad}`}
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div className="max-w-md">
              <p className="text-xl font-medium tracking-[-0.015em]">
                <V3BusinessLogo
                  brand={doc.brand}
                  imgClassName="h-8 sm:h-9 w-auto max-w-[180px] object-contain shrink-0"
                  renderName={() => (
                    <span data-v3-field="brand.name" style={{ fontFamily: "var(--v3-font-display)" }}>
                      {doc.brand.name}
                    </span>
                  )}
                />
              </p>
              {summary ? (
                <p
                  data-v3-field="summary"
                  className="mt-3 whitespace-pre-line text-sm leading-[1.65] text-[var(--v3-text-muted)]"
                >
                  {summary}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col items-start gap-2 text-sm text-[var(--v3-text-muted)] md:items-end">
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
              {socials.length > 0 ? (
                <div className="mt-1 flex items-center gap-4 text-xs uppercase tracking-[0.12em]">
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

          <div className="mt-10 border-t border-[var(--v3-border)] pt-6 text-xs text-[var(--v3-text-muted)]">
            <span data-v3-field="copyright">{copyright}</span>
          </div>
        </div>
      </footer>
    );
  }

  // core.footer/multi-column
  const quickLinks = readQuickLinks(section.data.quickLinks);
  const configuredColumns = Math.min(4, Math.max(2, Number(section.options?.columns ?? 3)));
  // No social links means no fourth group; use the existing three-column layout.
  const columnCount = configuredColumns === 4 && socials.length === 0 ? 3 : configuredColumns;
  const gridClass =
    columnCount === 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-12"
      : columnCount === 2
        ? "grid-cols-1 md:grid-cols-12"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-12";

  return (
    <footer
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="footer"
      data-v3-footer-mode={footerMode}
      className={`border-t border-[var(--v3-border)] bg-[var(--v3-surface)] pt-16 text-[var(--v3-text)] ${bottomBarPad}`}
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div className={`grid gap-10 lg:gap-12 ${gridClass}`}>
          {/* Brand Summary */}
          <div className={columnCount === 2 ? "md:col-span-6" : columnCount === 4 ? "sm:col-span-2 lg:col-span-4" : "sm:col-span-2 lg:col-span-5"}>
            <p className="text-2xl font-medium tracking-[-0.02em]">
              <V3BusinessLogo
                brand={doc.brand}
                imgClassName="h-8 sm:h-10 w-auto max-w-[180px] object-contain shrink-0"
                renderName={() => (
                  <span data-v3-field="brand.name" style={{ fontFamily: "var(--v3-font-display)" }}>
                    {doc.brand.name}
                  </span>
                )}
              />
            </p>
            {summary ? (
              <p
                data-v3-field="summary"
                className="mt-4 max-w-[38ch] whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)]"
              >
                {summary}
              </p>
            ) : null}
          </div>

          {/* Quick Links / Navigation */}
          <div className={columnCount === 2 ? "md:col-span-6" : columnCount === 4 ? "lg:col-span-3" : "lg:col-span-3"}>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)]">
              Directory
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {(quickLinks.length > 0 ? quickLinks : doc.chrome.navigation).map((entry, idx) => {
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
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Contact & Studio Info */}
          {columnCount >= 3 ? (
            <div className={columnCount === 4 ? "lg:col-span-3" : "lg:col-span-4"}>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)]">
                Contact
              </h3>
              <div className="mt-4 space-y-2.5 text-sm text-[var(--v3-text-muted)]">
                {doc.brand.address ? (
                  <p data-v3-field="brand.address" className="whitespace-pre-line text-[var(--v3-text)]">
                    {doc.brand.address}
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
                {doc.brand.email ? (
                  <p>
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
                  </p>
                ) : null}
                {doc.brand.hours ? (
                  <p data-v3-field="brand.hours" className="whitespace-pre-line pt-1 text-xs">
                    {doc.brand.hours}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Socials Column (when columns === 4) */}
          {columnCount === 4 ? (
            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--v3-text-muted)]">
                Follow
              </h3>
              {socials.length > 0 ? (
                <ul className="mt-4 space-y-2.5 text-sm">
                  {socials.map((s) => (
                    <li key={s.id}>
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (!interactive) e.preventDefault();
                        }}
                        className="text-[var(--v3-text)] transition-colors hover:text-[var(--v3-accent)]"
                      >
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[var(--v3-border)] pt-6 text-xs text-[var(--v3-text-muted)] sm:flex-row sm:items-center">
          <span data-v3-field="copyright">{copyright}</span>
          {columnCount < 4 && socials.length > 0 ? (
            <div className="flex items-center gap-6 uppercase tracking-[0.12em]">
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
