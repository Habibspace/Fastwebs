// Reusable v3 Footer variant: core.footer/compact-directory
// Clean light footer with brand identity, contact details, vertical navigation column,
// and functional hairline bottom legal row.

import { hasVisibleMobileActions } from "../linkHelpers";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3BusinessLogo } from "./V3BusinessLogo";
import { V3Link } from "./V3Link";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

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

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) return undefined;
  return obj as unknown as LinkTargetV3;
}

export function V3FooterCompactDirectory({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const tagline = interpolateBrandTokens(readText(section.data, "tagline"), doc.brand);
  const copyright = interpolateBrandTokens(readText(section.data, "copyright") || `© ${doc.brand.name}`, doc.brand);
  const privacyLabel = readText(section.data, "privacyLabel");
  const privacyLink = asLinkTarget(section.data.privacyLink);
  const showAddress = section.options?.showAddress !== false && Boolean(doc.brand.address?.trim());
  const showPhone = section.options?.showPhone !== false && Boolean(doc.brand.phone?.trim());
  const showEmail = section.options?.showEmail !== false && Boolean(doc.brand.email?.trim());
  const showBottomRule = section.options?.showBottomRule !== false;

  const customQuickLinks = readQuickLinks(section.data.quickLinks);
  const useCustom = customQuickLinks.length > 0;
  const mobileBarEnabled = hasVisibleMobileActions(doc);

  return (
    <footer
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="footer"
      className={`w-full bg-[var(--v3-bg)] pt-12 text-[var(--v3-text)] sm:pt-14 ${
        mobileBarEnabled ? "pb-24 md:pb-10" : "pb-10"
      }`}
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
          {/* Left: Brand identity & contact details */}
          <div className="min-w-0">
            <V3Link
              target={{ type: "page", value: doc.homePageId }}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2.5 text-[var(--v3-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v3-accent)]"
            >
              <V3BusinessLogo
                brand={doc.brand}
                imgClassName="h-8 w-8 shrink-0 object-contain"
                renderName={() => (
                  <span className="flex flex-col leading-none">
                    <span
                      data-v3-field="brand.name"
                      style={{ fontFamily: "var(--v3-font-display)" }}
                      className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--v3-primary)]"
                    >
                      {doc.brand.name}
                    </span>
                    {tagline.trim() ? (
                      <span
                        data-v3-field="tagline"
                        className="mt-1 text-[11px] font-normal tracking-[0.01em] text-[var(--v3-text-muted)]"
                      >
                        {tagline}
                      </span>
                    ) : null}
                  </span>
                )}
              />
            </V3Link>

            <div className="mt-5 flex flex-col gap-1.5 text-[13px] leading-[1.5] text-[var(--v3-text-muted)]">
              {showPhone ? (
                <V3Link
                  target={{ type: "phone", value: doc.brand.phone }}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  className="w-fit transition-colors hover:text-[var(--v3-text)]"
                >
                  <span data-v3-field="brand.phone">{doc.brand.phone}</span>
                </V3Link>
              ) : null}
              {showAddress ? (
                <p data-v3-field="brand.address" className="whitespace-pre-line">
                  {doc.brand.address}
                </p>
              ) : null}
              {showEmail ? (
                <V3Link
                  target={{ type: "email", value: doc.brand.email }}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  className="w-fit transition-colors hover:text-[var(--v3-text)]"
                >
                  <span data-v3-field="brand.email">{doc.brand.email}</span>
                </V3Link>
              ) : null}
            </div>
          </div>

          {/* Right: Single vertical navigation column */}
          <nav aria-label="Footer navigation" className="shrink-0">
            <ul role="list" className="flex flex-col gap-2.5 text-[13px] leading-[1.4]">
              {useCustom
                ? customQuickLinks.map((item, idx) => {
                    const target = asLinkTarget(item.target);
                    const label = interpolateBrandTokens(typeof item.label === "string" ? item.label : "", doc.brand);
                    if (!target) return null;
                    return (
                      <li key={item.id}>
                        <V3Link
                          target={target}
                          doc={doc}
                          currentPageId={page.id}
                          interactive={interactive}
                          onNavigate={onNavigate}
                          className="text-[var(--v3-text-muted)] transition-colors hover:text-[var(--v3-text)]"
                        >
                          <span data-v3-field={`quickLinks[${idx}].label`}>{label}</span>
                        </V3Link>
                      </li>
                    );
                  })
                : doc.chrome.navigation.map((item) => (
                    <li key={item.id}>
                      <V3Link
                        target={item.target}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        className="text-[var(--v3-text-muted)] transition-colors hover:text-[var(--v3-text)]"
                      >
                        <span data-v3-field={`nav.${item.id}.label`}>{item.label}</span>
                      </V3Link>
                    </li>
                  ))}
            </ul>
          </nav>
        </div>

        <div
          className={`mt-10 flex flex-col gap-2 text-[12px] text-[var(--v3-text-muted)] sm:mt-12 sm:flex-row sm:items-center sm:justify-between ${
            showBottomRule ? "border-t border-[var(--v3-border)] pt-5" : ""
          }`}
        >
          <p data-v3-field="copyright">{copyright}</p>
          {privacyLabel.trim() ? (
            privacyLink ? (
              <V3Link
                target={privacyLink}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                className="w-fit transition-colors hover:text-[var(--v3-text)]"
              >
                <span data-v3-field="privacyLabel">{privacyLabel}</span>
              </V3Link>
            ) : (
              <span data-v3-field="privacyLabel">{privacyLabel}</span>
            )
          ) : null}
        </div>
      </div>
    </footer>
  );
}
