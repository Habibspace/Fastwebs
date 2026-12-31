// Reusable editorial poster hero variants:
// - core.hero/poster-editorial: Two-row monumental condensed poster headline with floating product studies
//   and distinct desktop, tablet, and mobile compositions.
// - core.hero/poster-page-header: Oversized condensed subpage header with right-aligned metadata stack.

import type { ReactNode } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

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

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) {
    return undefined;
  }
  return obj as unknown as LinkTargetV3;
}

export function renderPosterHeroVariant(props: V3SectionRenderProps): ReactNode | null {
  const { section, variant, context } = props;
  const { doc, page, interactive, onNavigate } = context;

  if (variant.id === "poster-page-header") {
    const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
    const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
    const metaLine1 = interpolateBrandTokens(readText(section.data, "metaLine1"), doc.brand);
    const metaLine2 = interpolateBrandTokens(readText(section.data, "metaLine2"), doc.brand);
    const metaLine3 = interpolateBrandTokens(readText(section.data, "metaLine3"), doc.brand);

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        className="w-full bg-[var(--v3-bg)] pt-10 pb-8 text-[var(--v3-text)] sm:pt-14 sm:pb-10"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 border-b border-[var(--v3-primary)]/30 pb-8 md:flex-row md:items-end">
            <div className="min-w-0">
              {eyebrow.trim() ? (
                <p
                  data-v3-field="eyebrow"
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mb-1.5 text-sm uppercase tracking-[0.2em] text-[var(--v3-primary)] sm:text-base"
                >
                  {eyebrow}
                </p>
              ) : null}
              <h1
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-headline)" }}
                className="m-0 break-words text-[clamp(3.25rem,12vw,7.5rem)] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
              >
                {heading}
              </h1>
            </div>

            {metaLine1.trim() || metaLine2.trim() || metaLine3.trim() ? (
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="shrink-0 space-y-0.5 text-left text-sm uppercase leading-relaxed tracking-[0.14em] text-[var(--v3-primary)] sm:text-base md:text-right"
              >
                {metaLine1.trim() ? <p data-v3-field="metaLine1">{metaLine1}</p> : null}
                {metaLine2.trim() ? <p data-v3-field="metaLine2">{metaLine2}</p> : null}
                {metaLine3.trim() ? (
                  <p data-v3-field="metaLine3" className="text-[var(--v3-text)]/70">
                    {metaLine3}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (variant.id !== "poster-editorial") return null;

  const headlineTop = interpolateBrandTokens(readText(section.data, "headlineTop"), doc.brand);
  const headlineBottom = interpolateBrandTokens(readText(section.data, "headlineBottom"), doc.brand);
  const note = interpolateBrandTokens(readText(section.data, "note"), doc.brand);
  const ctaLabel = interpolateBrandTokens(readText(section.data, "primaryLabel"), doc.brand);
  const ctaLink = asLinkTarget(section.data.primaryLink);
  const rightMetaLabel = interpolateBrandTokens(readText(section.data, "rightMetaLabel"), doc.brand);
  const rightMetaCode = interpolateBrandTokens(readText(section.data, "rightMetaCode"), doc.brand);
  const leftMetaLabel = interpolateBrandTokens(readText(section.data, "leftMetaLabel"), doc.brand);
  const leftMetaSpec = interpolateBrandTokens(readText(section.data, "leftMetaSpec"), doc.brand);
  const leftMetaPrice = interpolateBrandTokens(readText(section.data, "leftMetaPrice"), doc.brand);
  const featureLabel = interpolateBrandTokens(readText(section.data, "featureLabel"), doc.brand);
  const featureSpec = interpolateBrandTokens(readText(section.data, "featureSpec"), doc.brand);
  const featurePrice = interpolateBrandTokens(readText(section.data, "featurePrice"), doc.brand);
  const arrivalsHeading = interpolateBrandTokens(readText(section.data, "arrivalsHeading"), doc.brand);
  const arrivalsIndex = interpolateBrandTokens(readText(section.data, "arrivalsIndex"), doc.brand);
  const arrivalItems = readItems(section.data.items).slice(0, 2);

  const renderArrivalGrid = (compact = false) =>
    arrivalItems.length > 0 ? (
      <div className="grid grid-cols-2 gap-2.5">
        {arrivalItems.map((item, idx) => (
          <V3Link
            key={item.id}
            target={asLinkTarget(item.link)}
            doc={doc}
            currentPageId={page.id}
            interactive={interactive}
            onNavigate={onNavigate}
            className="group block"
          >
            <V3Media
              media={item.image}
              fieldKey={`items[${idx}].image`}
              loading={compact ? "lazy" : "eager"}
              sizes="(min-width: 1024px) 220px, 50vw"
              className="aspect-[4/3] w-full bg-[var(--v3-surface-muted)]"
            />
          </V3Link>
        ))}
      </div>
    ) : null;

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="relative w-full bg-[var(--v3-bg)] pt-6 pb-10 text-[var(--v3-primary)] sm:pt-8 sm:pb-14 lg:pb-16"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* ================= MOBILE (< 768px) ================= */}
        <div className="block md:hidden">
          <h1
            data-v3-field="headlineTop"
            aria-label={[headlineTop, headlineBottom].filter(Boolean).join(" ")}
            style={{ fontFamily: "var(--v3-font-headline)" }}
            className="m-0 min-w-0 max-w-full break-words text-left text-[clamp(3.25rem,18vw,5.25rem)] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
          >
            {headlineTop}
          </h1>
          <p
            data-v3-field="headlineBottom"
            aria-hidden="true"
            style={{ fontFamily: "var(--v3-font-headline)" }}
            className="mt-0.5 min-w-0 max-w-full break-words text-left text-[clamp(3.25rem,18vw,5.25rem)] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
          >
            {headlineBottom}
          </p>

          <div
            style={{ fontFamily: "var(--v3-font-condensed)" }}
            className="mt-3 mb-4 flex flex-wrap items-end justify-between gap-3 uppercase tracking-[0.14em]"
          >
            <p data-v3-field="note" className="whitespace-pre-line text-xs leading-tight text-[var(--v3-primary)] sm:text-sm">
              {note}
            </p>
            {ctaLabel && ctaLink ? (
              <V3Link
                target={ctaLink}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                dataField="primaryLink"
                className="min-w-0 max-w-full break-words pb-0.5 text-xs text-[var(--v3-primary)] transition-colors hover:text-[var(--v3-text)] sm:text-sm"
              >
                <span data-v3-field="primaryLabel">{ctaLabel}</span>
              </V3Link>
            ) : null}
          </div>

          <V3Media
            media={section.data.featureMedia}
            fieldKey="featureMedia"
            loading="eager"
            sizes="calc(100vw - 32px)"
            fetchPriority="high"
            className="aspect-[16/10] w-full bg-[var(--v3-surface-muted)]"
          />

          <div
            style={{ fontFamily: "var(--v3-font-condensed)" }}
            className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-2 text-sm uppercase tracking-[0.14em]"
          >
            <span className="min-w-0 break-words">
              <span data-v3-field="featureLabel">{featureLabel}</span>{" "}
              <span data-v3-field="featureSpec">{featureSpec}</span>
            </span>
            <span data-v3-field="featurePrice" className="shrink-0 tabular-nums">
              {featurePrice}
            </span>
          </div>

          <div
            style={{ fontFamily: "var(--v3-font-condensed)" }}
            className="mb-2 flex flex-wrap items-center justify-between gap-1 text-sm uppercase tracking-[0.14em]"
          >
            <span data-v3-field="arrivalsHeading">{arrivalsHeading}</span>
            <span data-v3-field="arrivalsIndex" className="tabular-nums">
              {arrivalsIndex}
            </span>
          </div>
          {renderArrivalGrid(true)}
        </div>

        {/* ================= TABLET (768px - 1023px) ================= */}
        <div className="hidden md:block lg:hidden">
          <div className="flex items-start justify-between gap-4 pt-1">
            <h1
              data-v3-field="headlineTop"
              aria-label={[headlineTop, headlineBottom].filter(Boolean).join(" ")}
              style={{ fontFamily: "var(--v3-font-headline)" }}
              className="m-0 min-w-0 max-w-full break-words text-[12.2vw] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
            >
              {headlineTop}
            </h1>
            <div className="mt-1 flex min-w-0 max-w-[45%] shrink-0 items-center gap-3 break-words">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="min-w-0 break-words text-sm uppercase leading-tight tracking-[0.14em]"
              >
                <p data-v3-field="rightMetaLabel" className="whitespace-pre-line">
                  {rightMetaLabel}
                </p>
                <p data-v3-field="rightMetaCode" className="mt-2 text-[var(--v3-primary)]/90">
                  {rightMetaCode}
                </p>
              </div>
              <V3Media
                media={section.data.rightMedia}
                fieldKey="rightMedia"
                loading="eager"
                sizes="120px"
                className="h-20 w-24 shrink-0 bg-[var(--v3-surface-muted)]"
              />
            </div>
          </div>

          <div className="mt-3 flex items-end justify-between gap-5">
            <div className="flex min-w-0 max-w-[40%] shrink-0 items-end gap-3 pb-1 break-words">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="min-w-0 break-words text-sm uppercase leading-tight tracking-[0.12em]"
              >
                <p data-v3-field="leftMetaLabel">{leftMetaLabel}</p>
                <p data-v3-field="leftMetaSpec" className="text-xs text-[var(--v3-primary)]/90">
                  {leftMetaSpec}
                </p>
                <p data-v3-field="leftMetaPrice" className="mt-2 tabular-nums">
                  {leftMetaPrice}
                </p>
              </div>
              <V3Media
                media={section.data.leftMedia}
                fieldKey="leftMedia"
                loading="eager"
                sizes="96px"
                className="h-18 w-18 shrink-0 bg-[var(--v3-surface)]"
              />
            </div>

            <p
              data-v3-field="headlineBottom"
              aria-hidden="true"
              style={{ fontFamily: "var(--v3-font-headline)" }}
              className="m-0 min-w-0 max-w-full break-words text-[11.2vw] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
            >
              {headlineBottom}
            </p>
          </div>

          <div
            style={{ fontFamily: "var(--v3-font-condensed)" }}
            className="mt-5 mb-6 flex items-end justify-between gap-4 uppercase tracking-[0.14em]"
          >
            <p data-v3-field="note" className="whitespace-pre-line text-sm leading-snug">
              {note}
            </p>
            {ctaLabel && ctaLink ? (
              <V3Link
                target={ctaLink}
                doc={doc}
                currentPageId={page.id}
                interactive={interactive}
                onNavigate={onNavigate}
                dataField="primaryLink"
                className="whitespace-nowrap text-sm text-[var(--v3-primary)] transition-colors hover:text-[var(--v3-text)]"
              >
                <span data-v3-field="primaryLabel">{ctaLabel}</span>
              </V3Link>
            ) : null}
          </div>

          <div className="grid grid-cols-12 items-end gap-5">
            <div className="col-span-7 min-w-0">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-1.5 flex flex-wrap items-center justify-between gap-1 break-words text-sm uppercase tracking-[0.14em]"
              >
                <span>
                  <span data-v3-field="featureLabel">{featureLabel}</span>{" "}
                  <span data-v3-field="featureSpec">{featureSpec}</span>
                </span>
                <span data-v3-field="featurePrice" className="tabular-nums">
                  {featurePrice}
                </span>
              </div>
              <V3Media
                media={section.data.featureMedia}
                fieldKey="featureMedia"
                loading="eager"
                sizes="58vw"
                className="aspect-[16/9] w-full bg-[var(--v3-surface-muted)]"
              />
            </div>
            <div className="col-span-5 min-w-0">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-1.5 flex flex-wrap items-center justify-between gap-1 break-words text-sm uppercase tracking-[0.14em]"
              >
                <span data-v3-field="arrivalsHeading">{arrivalsHeading}</span>
                <span data-v3-field="arrivalsIndex" className="tabular-nums">
                  {arrivalsIndex}
                </span>
              </div>
              {renderArrivalGrid(true)}
            </div>
          </div>
        </div>

        {/* ================= DESKTOP (>= 1024px) ================= */}
        <div className="hidden lg:block">
          {/* Row 1: Top Headline + Collection 2026 Floating Study */}
          <div className="flex items-start justify-between gap-6 pt-2">
            <h1
              data-v3-field="headlineTop"
              aria-label={[headlineTop, headlineBottom].filter(Boolean).join(" ")}
              style={{ fontFamily: "var(--v3-font-headline)" }}
              className="m-0 min-w-0 max-w-full break-words text-left text-[clamp(5.8rem,8.4vw,7.8rem)] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
            >
              {headlineTop}
            </h1>

            <div className="mt-2 flex min-w-0 max-w-[38%] shrink-0 items-center gap-3.5 break-words">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="min-w-0 break-words text-left text-base uppercase leading-tight tracking-[0.14em]"
              >
                <p data-v3-field="rightMetaLabel" className="whitespace-pre-line">
                  {rightMetaLabel}
                </p>
                <p data-v3-field="rightMetaCode" className="mt-3 text-[var(--v3-primary)]/90">
                  {rightMetaCode}
                </p>
              </div>
              <V3Media
                media={section.data.rightMedia}
                fieldKey="rightMedia"
                loading="eager"
                sizes="140px"
                className="h-22 w-32 shrink-0 bg-[var(--v3-surface-muted)]"
              />
            </div>
          </div>

          {/* Row 2: Dining Chair Study + Bottom Headline + Explore Link */}
          <div className="mt-4 flex items-end justify-between gap-6">
            <div className="flex min-w-0 max-w-[35%] shrink-0 items-end gap-3.5 pb-1 break-words">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="min-w-0 break-words text-base uppercase leading-tight tracking-[0.12em]"
              >
                <p data-v3-field="leftMetaLabel">{leftMetaLabel}</p>
                <p data-v3-field="leftMetaSpec" className="text-sm text-[var(--v3-primary)]/90">
                  {leftMetaSpec}
                </p>
                <p data-v3-field="leftMetaPrice" className="mt-2.5 tabular-nums">
                  {leftMetaPrice}
                </p>
              </div>
              <V3Media
                media={section.data.leftMedia}
                fieldKey="leftMedia"
                loading="eager"
                sizes="96px"
                className="h-20 w-20 shrink-0 bg-[var(--v3-surface)]"
              />
            </div>

            <p
              data-v3-field="headlineBottom"
              aria-hidden="true"
              style={{ fontFamily: "var(--v3-font-headline)" }}
              className="m-0 min-w-0 max-w-full break-words text-[clamp(5.6rem,8.4vw,7.8rem)] font-normal uppercase leading-[0.88] tracking-[-0.01em] text-[var(--v3-primary)]"
            >
              {headlineBottom}
            </p>

            {ctaLabel && ctaLink ? (
              <div className="min-w-0 max-w-[25%] shrink-0 pb-2">
                <V3Link
                  target={ctaLink}
                  doc={doc}
                  currentPageId={page.id}
                  interactive={interactive}
                  onNavigate={onNavigate}
                  dataField="primaryLink"
                  className="inline-block break-words text-base uppercase tracking-[0.16em] text-[var(--v3-primary)] transition-all duration-200 hover:tracking-[0.2em] hover:text-[var(--v3-text)] xl:text-lg"
                >
                  <span data-v3-field="primaryLabel" style={{ fontFamily: "var(--v3-font-condensed)" }}>
                    {ctaLabel}
                  </span>
                </V3Link>
              </div>
            ) : null}
          </div>

          {/* Row 3: Welcome Note + Wide Modular Sofa Study + New Arrivals Duo */}
          <div className="mt-14 grid grid-cols-12 items-end gap-8 pt-2">
            <div
              style={{ fontFamily: "var(--v3-font-condensed)" }}
              className="col-span-3 pb-1 text-base uppercase leading-snug tracking-[0.14em] xl:text-lg"
            >
              <p data-v3-field="note" className="whitespace-pre-line">
                {note}
              </p>
            </div>

            <div className="col-span-5 flex min-w-0 flex-col">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-1.5 flex flex-wrap items-center gap-3 break-words text-base uppercase tracking-[0.14em]"
              >
                <span data-v3-field="featureLabel">{featureLabel}</span>
                <span data-v3-field="featureSpec">{featureSpec}</span>
              </div>
              <V3Media
                media={section.data.featureMedia}
                fieldKey="featureMedia"
                loading="eager"
                sizes="(min-width: 1280px) 560px, 42vw"
                fetchPriority="high"
                className="aspect-[16/9] w-full bg-[var(--v3-surface-muted)]"
              />
              <p
                data-v3-field="featurePrice"
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mt-1.5 text-base uppercase tracking-wider tabular-nums"
              >
                {featurePrice}
              </p>
            </div>

            <div className="col-span-4 flex min-w-0 flex-col">
              <div
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-1.5 flex flex-wrap items-center justify-between gap-1 break-words text-base uppercase tracking-[0.14em]"
              >
                <span data-v3-field="arrivalsHeading">{arrivalsHeading}</span>
                <span data-v3-field="arrivalsIndex" className="tabular-nums">
                  {arrivalsIndex}
                </span>
              </div>
              {renderArrivalGrid(false)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
