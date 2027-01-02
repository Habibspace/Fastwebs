import { Link } from "react-router-dom";
import { getTemplateNicheLabel } from "@/site/catalogue";
import { viewerPath } from "@/site/share";
import { CARD_THUMB_HEIGHT, TemplateThumbnail } from "@/site/TemplatePreview";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import type { PublicCatalogTemplateMeta } from "./catalogMeta";
import { normalizeBrandName, type BrandValues } from "@/site/personalize";

function TemplateCardPlaceholder({
  brandName,
  niche,
  bleed = false,
}: {
  brandName: string;
  niche: string;
  bleed?: boolean;
}) {
  return (
    <div
      style={bleed ? undefined : { height: CARD_THUMB_HEIGHT }}
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#120F0C] px-6 text-center text-[#F3EDE2] ${
        bleed
          ? "h-full w-full"
          : "-ml-4 -mt-4 w-[calc(100%+2rem)] rounded-t-[7px] border-b border-solid border-border-subtle"
      }`}
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 60% at 18% 88%, rgba(196, 134, 52, 0.24), transparent 72%), radial-gradient(ellipse 62% 48% at 82% 10%, rgba(223, 186, 123, 0.1), transparent 70%)",
        }}
      />
      <div className="pointer-events-none absolute inset-3 border border-solid border-[#DFBA7B]/20" />
      <div className="relative z-10 flex flex-col items-center gap-3">
        <span className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#DFBA7B]/85">
          {niche}
        </span>
        <span className="font-serif text-[2rem] font-normal leading-none tracking-[0.06em] text-[#F5EFE3]">
          {brandName.toUpperCase()}
        </span>
        <span className="mt-1 h-px w-10 bg-[#DFBA7B]/45" />
      </div>
    </div>
  );
}

export function CatalogTemplateCard({
  template,
  brand,
  priority,
  className = "block",
}: {
  template: PublicCatalogTemplateMeta;
  brand?: BrandValues;
  priority: boolean;
  className?: string;
}) {
  const { id, previewExperience } = template;
  // Display template names in title case without changing site branding or personalized names.
  const name = normalizeBrandName(brand?.name) || template.name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (letter) => letter.toUpperCase());
  const niche = getTemplateNicheLabel(template);
  const href = viewerPath(id, brand);

  return (
    <Link
      to={href}
      aria-label={
        previewExperience
          ? `Preview ${name}, ${previewExperience} ${niche} template`
          : brand ? `${name} ${niche} template` : undefined
      }
      className={`group/catalog-card rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${className}`}
    >
      <Platform_TemplateCard
        className="cursor-pointer transition-transform hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        category={niche}
        name={
          previewExperience ? (
            <span className="inline-flex items-center gap-2">
              {name}
              <span aria-hidden="true" className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-solid border-border-subtle text-text-primary">
                <svg width="9" height="10" viewBox="0 0 9 10" fill="currentColor" focusable="false">
                  <path d="M2 1.2 8 5 2 8.8Z" />
                </svg>
              </span>
            </span>
          ) : name
        }
        media={
          template.placeholderCard ? (
            <TemplateCardPlaceholder brandName={template.defaultBrandName} niche={niche} />
          ) : (
            <TemplateThumbnail
              id={id}
              bleed
              height={CARD_THUMB_HEIGHT}
              thumbnailUrl={template.thumbnailUrl}
              thumbnailWidth={template.thumbnailWidth}
              thumbnailHeight={template.thumbnailHeight}
              priority={priority}
              panOnHover={!previewExperience}
              fallback={
                <TemplateCardPlaceholder
                  brandName={template.defaultBrandName}
                  niche={niche}
                  bleed
                />
              }
              overlay={previewExperience ? (
                <span className="pointer-events-none absolute bottom-2.5 right-2.5 whitespace-nowrap rounded-full bg-black/80 px-3 py-1.5 text-xs font-medium text-white transition-opacity motion-reduce:transition-none [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/catalog-card:opacity-100 [@media(hover:hover)]:group-focus-visible/catalog-card:opacity-100">
                  <span className="hidden [@media(hover:hover)]:inline">Click to preview</span>
                  <span className="[@media(hover:hover)]:hidden">Tap to preview</span>
                </span>
              ) : undefined}
            />
          )
        }
      />
    </Link>
  );
}
