// Client-facing reusable v3 Partner Logos section:
// - core.logos/monochrome-row: Balanced single-row partner/client marks with responsive mobile horizontal scrolling.

import { useState } from "react";
import { resolveV3MediaUrl } from "../blueprint";
import { isCloudMediaUrl } from "../mediaRef";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3, MediaAssetV3 } from "../types";
import { V3Link } from "./V3Link";
import { useResolvedCloudMediaUrl } from "./useV3Media";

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
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) return undefined;
  return obj as unknown as LinkTargetV3;
}

function LogoImage({
  media,
  fieldKey,
  altFallback,
  className,
}: {
  media: MediaAssetV3;
  fieldKey: string;
  altFallback: string;
  className: string;
}) {
  const directSrc = resolveV3MediaUrl(media);
  const isCloud = !directSrc && isCloudMediaUrl(media.url);
  const cloud = useResolvedCloudMediaUrl(isCloud ? media.url : undefined);
  const src = directSrc || cloud.resolvedUrl;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [retriedSrc, setRetriedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <span
        data-v3-field={fieldKey}
        style={{ fontFamily: "var(--v3-font-display)" }}
        className="max-w-[min(100%,15rem)] break-words [overflow-wrap:anywhere] text-center text-[17px] font-semibold tracking-[-0.025em] text-[var(--v3-primary)] opacity-85"
      >
        {altFallback || media.alt}
      </span>
    );
  }

  return (
    <img
      data-v3-field={fieldKey}
      src={src}
      alt={media.alt?.trim() || altFallback}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (isCloud && retriedSrc !== src) {
          setRetriedSrc(src);
          cloud.refresh();
          return;
        }
        setFailedSrc(src);
      }}
      className={className}
    />
  );
}

export function V3Logos({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const description = interpolateBrandTokens(readText(section.data, "description"), doc.brand);
  const items = readItems(section.data.items);
  const showHeading = section.options?.showHeading === true && Boolean(heading.trim());
  const monochrome = section.options?.monochrome !== false;
  const mobileScroll = section.options?.mobileLayout !== "wrap";
  const isDarkSurface = (doc.design.theme === "dark") !== (section.style?.tone === "contrast");

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "clamp(2rem, 4vw, 3.25rem)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        {showHeading ? (
          <div className="mb-8 max-w-2xl">
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)" }}
              className="text-balance text-[clamp(1.5rem,2.5vw,2rem)] font-medium leading-[1.15] tracking-[-0.02em]"
            >
              {heading}
            </h2>
            {description.trim() ? (
              <p
                data-v3-field="description"
                className="mt-2.5 text-sm leading-[1.6] text-[var(--v3-text-muted)]"
              >
                {description}
              </p>
            ) : null}
          </div>
        ) : null}

        <ul
          role="list"
          className={
            mobileScroll
              ? "-my-2 flex items-center gap-8 overflow-x-auto py-2 pb-3 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:my-0 md:grid md:grid-cols-6 md:gap-x-6 md:gap-y-5 md:py-0 md:pb-0 lg:flex lg:flex-wrap lg:justify-between lg:gap-10"
              : "flex flex-wrap items-center justify-center gap-x-10 gap-y-6 md:justify-between md:gap-10"
          }
        >
          {items.map((item, idx) => {
            const name = interpolateBrandTokens(typeof item.name === "string" ? item.name : "", doc.brand);
            const hasImage = Boolean(
              item.image &&
                typeof item.image === "object" &&
                typeof (item.image as { url?: unknown }).url === "string" &&
                (item.image as { url: string }).url.trim(),
            );
            const link = asLinkTarget(item.link);
            // Tablet gets its own balanced 3-column composition, rather than a
            // desktop row that overflows or a clipped horizontal strip.
            const remainder = items.length % 3;
            const tabletPosition = !mobileScroll ? "" :
              remainder === 1 && idx === items.length - 1 ? "md:col-span-2 md:col-start-3" :
              remainder === 2 && idx === items.length - 2 ? "md:col-span-2 md:col-start-2" :
              remainder === 2 && idx === items.length - 1 ? "md:col-span-2 md:col-start-4" : "md:col-span-2";
            const filterClass = monochrome
              ? isDarkSurface
                ? "brightness-0 invert opacity-80 hover:opacity-100"
                : "grayscale opacity-85 hover:opacity-100"
              : "opacity-95 hover:opacity-100";

            const inner = hasImage ? (
              <LogoImage
                media={item.image as MediaAssetV3}
                fieldKey={`items[${idx}].image`}
                altFallback={name}
                className={`h-7 sm:h-8 w-auto max-w-[164px] object-contain transition-opacity duration-150 ${filterClass}`}
              />
            ) : (
              <span
                data-v3-field={`items[${idx}].name`}
                style={{ fontFamily: "var(--v3-font-display)" }}
                className="max-w-[min(100%,15rem)] break-words [overflow-wrap:anywhere] text-center text-[17px] font-semibold tracking-[-0.025em] text-[var(--v3-primary)] opacity-85 transition-opacity duration-150 hover:opacity-100"
              >
                {name}
              </span>
            );

            return (
              <li
                key={item.id}
                data-v3-item-id={item.id}
                className={`flex min-w-0 max-w-full shrink-0 snap-start items-center justify-center ${tabletPosition}`}
              >
                {link ? (
                  <V3Link
                    target={link}
                    doc={doc}
                    currentPageId={page.id}
                    interactive={interactive}
                    onNavigate={onNavigate}
                    className="inline-flex min-h-[40px] min-w-0 max-w-full items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--v3-accent)]"
                  >
                    {inner}
                  </V3Link>
                ) : (
                  <div className="inline-flex min-h-[40px] min-w-0 max-w-full items-center">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
