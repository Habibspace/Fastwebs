// Client-facing v3 Gallery components (Milestone 3C):
// - core.gallery/curated-mosaic: Asymmetric editorial gallery plates with varied proportions and intentional whitespace
// - core.gallery/project-journal: Alternating editorial project rows with large photography, unboxed metadata, and notes

import { useState, type MouseEvent } from "react";
import { scrollPhotoPreset, photoHoverPreset, galleryTransitionPreset } from "../interactionPresets";
import { hasV3MediaSource } from "../blueprint";
import type { MediaAssetV3 } from "../types";
import { V3ImageLightbox } from "./V3ImageLightbox";
import { resolveCuratedComposition } from "../composition";
import { optionalDisplayText, serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { editorialMosaicMediaSizes, V3_MEDIA_SIZES } from "../mediaSizes";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";
import { V3GalleryCatalogue } from "./V3GalleryCatalogue";
import { V3GalleryRoomHotspots } from "./V3GalleryRoomHotspots";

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
  if (typeof obj.type !== "string" || typeof obj.value !== "string") return undefined;
  if (!obj.value.trim()) return undefined;
  return obj as unknown as LinkTargetV3;
}

function getMosaicFrameLayout(
  idx: number,
  total: number,
): { colClass: string; aspectClass: string; span: number } {
  if (total === 1) {
    return {
      colClass: "md:col-span-10 md:col-start-2",
      aspectClass: "aspect-[16/10]",
      span: 10,
    };
  }
  if (total === 2) {
    return idx === 0
      ? { colClass: "md:col-span-7", aspectClass: "aspect-[4/3]", span: 7 }
      : { colClass: "md:col-span-5 md:pt-12", aspectClass: "aspect-[3/4]", span: 5 };
  }
  // When an odd final plate sits alone on the last row, present it as a balanced closing focal frame.
  if (idx === total - 1 && total % 2 === 1) {
    return {
      colClass: "md:col-span-8 md:col-start-3",
      aspectClass: "aspect-[16/10]",
      span: 8,
    };
  }
  const slot = idx % 4;
  if (slot === 0) return { colClass: "md:col-span-7", aspectClass: "aspect-[4/3]", span: 7 };
  if (slot === 1) return { colClass: "md:col-span-5 md:pt-12", aspectClass: "aspect-[3/4]", span: 5 };
  if (slot === 2) return { colClass: "md:col-span-5", aspectClass: "aspect-[3/4]", span: 5 };
  return { colClass: "md:col-span-7 md:pt-12", aspectClass: "aspect-[16/10]", span: 7 };
}

export function V3Gallery(props: V3SectionRenderProps) {
  const { variant } = props;
  if (variant.id === "product-catalogue") {
    return <V3GalleryCatalogue {...props} />;
  }
  if (variant.id === "room-hotspots") {
    return <V3GalleryRoomHotspots {...props} />;
  }
  return <EditorialGallery {...props} />;
}

function EditorialGallery({section, variant, context}: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showItemNumbers = section.options?.showItemNumbers !== false;
  const showIntro = section.options?.showIntro !== false && Boolean(intro.trim());
  const items = readItems(section.data.items);
  const composition = resolveCuratedComposition(section.options, variant);
  const [lightbox, setLightbox] = useState<{id: string; opener: HTMLElement} | null>(null);
  const lightboxEnabled = interactive && section.options?.lightbox === true;
  const hoverPreset = photoHoverPreset(section.options);
  const open = (id: string) => lightboxEnabled ? (event: MouseEvent<HTMLButtonElement>, alternate?: boolean) => {
    setLightbox({ id: alternate ? `${id}:alternate` : id, opener: event.currentTarget });
  } : undefined;
  const images = lightboxEnabled ? items.flatMap(item => {
    const title = interpolateBrandTokens(readText(item, "title"), doc.brand);
    const caption = interpolateBrandTokens(readText(item, "caption"), doc.brand);
    const primary = { id: item.id, media: item.image, title, caption };
    const alternate = item.alternateImage as MediaAssetV3 | undefined;
    return hoverPreset === "swap" && hasV3MediaSource(alternate)
      ? [primary, { id: `${item.id}:alternate`, media: alternate, title: `${title || "Photograph"} — alternate view`, caption: alternate?.alt || caption }]
      : [primary];
  }) : [];
  const dialog = lightboxEnabled && lightbox && images.some(image => image.id === lightbox.id)
    ? <V3ImageLightbox images={images} initialId={lightbox.id} opener={lightbox.opener} onClose={() => setLightbox(null)}
      transition={galleryTransitionPreset(section.options)} motion={doc.motion !== "off" && context.decorativeMotion === true} /> : null;
  if (variant.id === "project-journal") {
    const showMetadata = section.options?.showMetadata !== false;
    const alternateLayout = section.options?.alternateLayout !== false;

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        {...composition.attrs}
        style={{ paddingBlock: "var(--v3-section-py)" }}
        className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--v3-border)] pb-10 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              {showEyebrow ? (
                <div className="mb-4 flex items-center gap-3">
                  {showEyebrowRule ? (
                    <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
                  ) : null}
                  <p
                    data-v3-field="eyebrow"
                    className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                  >
                    {eyebrow}
                  </p>
                </div>
              ) : null}
              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line text-[clamp(2rem,3.8vw,3.35rem)] font-normal leading-[1.08] tracking-[-0.022em]"
              >
                {heading}
              </h2>
            </div>

            {showIntro ? (
              <p
                data-v3-field="intro"
                className="max-w-[44ch] text-sm leading-[1.68] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
              >
                {intro}
              </p>
            ) : null}
          </div>

          <div className="divide-y divide-[var(--v3-border)]">
            {items.map((item, idx) => {
              const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
              const metadata =
                typeof item.metadata === "string" ? interpolateBrandTokens(item.metadata, doc.brand) : "";
              const caption =
                typeof item.caption === "string" ? interpolateBrandTokens(item.caption, doc.brand) : "";
              const link = asLinkTarget(item.link);
              const flipRow = alternateLayout && idx % 2 === 1;
              const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
              const linkLabel = interpolateBrandTokens(
                optionalDisplayText(item.linkLabel, "Explore project"),
                doc.brand,
              );
              const hasIndex = showItemNumbers && Boolean(indexText.trim());
              const hasMeta = showMetadata && Boolean(metadata.trim());

              return (
                <article
                  key={item.id}
                  data-v3-item-id={item.id}
                  data-v3-stagger-item={section.motion === "stagger" && idx < 4 ? "" : undefined} data-v3-stagger-observe={section.motion === "stagger" && idx === 0 ? "" : undefined}
                  data-v3-journal-flip={composition.active && flipRow ? "" : undefined}
                  className={"grid grid-cols-1 items-center gap-8 py-10 sm:py-14 lg:grid-cols-12 lg:gap-12" + (composition.active ? " v3-comp-journal-row" : "")}
                >
                  <div className={`lg:col-span-7 ${flipRow ? "lg:order-2" : "lg:order-1"}${composition.active ? " v3-comp-journal-photo" : ""}`}>
                    <V3Media
                      media={item.image}
                      scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
                      photoHover={hoverPreset} alternateMedia={item.alternateImage} revealCaption={caption || title} interactivePhoto={interactive} decorativePhotoMotion={context.decorativeMotion}
                      onActivate={open(item.id)} activateLabel={`Open photograph: ${title || idx + 1}`}
                      compositionMask={composition.mask}
                      fieldKey={`items[${idx}].image`}
                      loading="lazy"
                      sizes={V3_MEDIA_SIZES.sevenTwelfths}
                      className="aspect-[16/10] w-full border border-[var(--v3-border)]"
                    />
                  </div>

                  <div className={`flex flex-col lg:col-span-5 ${flipRow ? "lg:order-1 lg:pr-4" : "lg:order-2 lg:pl-4"}${composition.active ? " v3-comp-journal-copy" : ""}`}>
                    {hasIndex || hasMeta ? (
                      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        {hasIndex ? (
                          <span
                            data-v3-field={`items[${idx}].indexLabel`}
                            className="text-xs font-medium tabular-nums tracking-[0.16em] text-[var(--v3-text-muted)]"
                          >
                            {indexText}
                          </span>
                        ) : null}
                        {hasMeta ? (
                          <p
                            data-v3-field={`items[${idx}].metadata`}
                            className="text-xs uppercase tracking-[0.14em] text-[var(--v3-accent)]"
                          >
                            {metadata}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    <h3
                      data-v3-field={`items[${idx}].title`}
                      style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                      className="whitespace-pre-line text-[clamp(1.6rem,2.5vw,2.2rem)] font-normal leading-[1.15] tracking-[-0.018em]"
                    >
                      {title}
                    </h3>

                    {caption.trim() ? (
                      <p
                        data-v3-field={`items[${idx}].caption`}
                        className="mt-4 max-w-[44ch] text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
                      >
                        {caption}
                      </p>
                    ) : null}

                    {link && linkLabel.trim() ? (
                      <div className="mt-6">
                        <V3Link
                          target={link}
                          doc={doc}
                          currentPageId={page.id}
                          interactive={interactive}
                          onNavigate={onNavigate}
                          dataField={`items[${idx}].link`}
                          className="inline-flex min-h-[44px] items-center gap-2 border-b border-[var(--v3-border-strong)] pb-1 text-xs font-medium uppercase tracking-[0.15em] text-[var(--v3-text)] transition-colors hover:border-[var(--v3-accent)] hover:text-[var(--v3-accent)]"
                        >
                          <span data-v3-field={`items[${idx}].linkLabel`}>{linkLabel}</span>
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            aria-hidden="true"
                          >
                            <path d="M7 17 17 7M9 7h8v8" />
                          </svg>
                        </V3Link>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        {dialog}
      </section>
    );
  }

  // core.gallery/curated-mosaic
  const showCaptions = section.options?.showCaptions !== false;

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      {...composition.attrs}
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-6 pb-10 sm:pb-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            {showEyebrow ? (
              <div className="mb-4 flex items-center gap-3">
                {showEyebrowRule ? (
                  <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
                ) : null}
                <p
                  data-v3-field="eyebrow"
                  className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                >
                  {eyebrow}
                </p>
              </div>
            ) : null}
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="max-w-[18ch] whitespace-pre-line text-[clamp(2rem,3.8vw,3.35rem)] font-normal leading-[1.08] tracking-[-0.022em]"
            >
              {heading}
            </h2>
          </div>

          {showIntro ? (
            <div className="lg:col-span-5">
              <p
                data-v3-field="intro"
                className="max-w-[44ch] text-sm leading-[1.68] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
              >
                {intro}
              </p>
            </div>
          ) : null}
        </div>

        <div className={"grid grid-cols-1 gap-x-6 gap-y-12 sm:gap-x-8 md:grid-cols-12 lg:gap-x-10 lg:gap-y-16" + (composition.active ? " v3-comp-mosaic" : "")}>
          {items.map((item, idx) => {
            const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
            const caption =
              typeof item.caption === "string" ? interpolateBrandTokens(item.caption, doc.brand) : "";
            const link = asLinkTarget(item.link);
            const { colClass, aspectClass, span } = getMosaicFrameLayout(idx, items.length);
            const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
            const linkLabel = interpolateBrandTokens(
              optionalDisplayText(item.linkLabel, "View"),
              doc.brand,
            );

            return (
              <figure key={item.id} data-v3-item-id={item.id} data-v3-stagger-item={section.motion === "stagger" && idx < 4 ? "" : undefined} data-v3-stagger-observe={section.motion === "stagger" && idx === 0 ? "" : undefined} className={`${colClass}${composition.active ? " v3-comp-mosaic-card" : ""}`}>
                <V3Media
                  media={item.image}
                      scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
                      photoHover={hoverPreset} alternateMedia={item.alternateImage} revealCaption={caption || title} interactivePhoto={interactive} decorativePhotoMotion={context.decorativeMotion}
                  onActivate={open(item.id)} activateLabel={`Open photograph: ${title || idx + 1}`}
                  compositionMask={composition.mask}
                  fieldKey={`items[${idx}].image`}
                  loading="lazy"
                  sizes={editorialMosaicMediaSizes(composition.layout, span, idx, items.length)}
                  className={`${aspectClass} w-full border border-[var(--v3-border)]`}
                />

                <figcaption className="mt-4 flex items-start justify-between gap-4 border-t border-[var(--v3-border)] pt-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      {showItemNumbers && indexText.trim() ? (
                        <span
                          data-v3-field={`items[${idx}].indexLabel`}
                          className="text-[11px] font-medium tabular-nums tracking-[0.14em] text-[var(--v3-text-muted)]"
                        >
                          {indexText}
                        </span>
                      ) : null}
                      <h3
                        data-v3-field={`items[${idx}].title`}
                        style={{ fontFamily: "var(--v3-font-display)" }}
                        className="whitespace-pre-line text-lg font-normal leading-[1.3] tracking-[-0.01em] sm:text-xl"
                      >
                        {title}
                      </h3>
                    </div>

                    {showCaptions && caption.trim() ? (
                      <p
                        data-v3-field={`items[${idx}].caption`}
                        className="mt-1.5 max-w-[46ch] whitespace-pre-line text-xs leading-[1.6] text-[var(--v3-text-muted)] sm:text-sm"
                      >
                        {caption}
                      </p>
                    ) : null}
                  </div>

                  {link && linkLabel.trim() ? (
                    <V3Link
                      target={link}
                      doc={doc}
                      currentPageId={page.id}
                      interactive={interactive}
                      onNavigate={onNavigate}
                      dataField={`items[${idx}].link`}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[var(--v3-text-muted)] transition-colors hover:text-[var(--v3-accent)]"
                    >
                      <span data-v3-field={`items[${idx}].linkLabel`}>{linkLabel}</span>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        aria-hidden="true"
                      >
                        <path d="M7 17 17 7M9 7h8v8" />
                      </svg>
                    </V3Link>
                  ) : null}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
      {dialog}
    </section>
  );
}
