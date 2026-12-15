// Client-facing v3 Team & Practitioners component:
// - core.team/cards: Multi-column portrait cards for doctors, partners, or studio leads
// - core.team/editorial-portraits: Asymmetric fashion-editorial portrait directory

import { hasV3MediaSource, resolveV3LinkTarget } from "../blueprint";
import { optionalDisplayText, serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3, MediaAssetV3 } from "../types";
import { gridMediaSizes, V3_MEDIA_SIZES } from "../mediaSizes";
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

const EDITORIAL_PORTRAIT_GRIDS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

function editorialPortraitAspectClass(ratio: unknown): string {
  if (ratio === "portrait") return "aspect-[4/5]";
  if (ratio === "square") return "aspect-square";
  if (ratio === "landscape") return "aspect-[4/3]";
  return "aspect-[3/4]";
}

function editorialPortraitSizes(cols: number): string {
  if (cols <= 1) return V3_MEDIA_SIZES.content;
  if (cols === 2) return gridMediaSizes(2, 2);
  if (cols === 4) return gridMediaSizes(4, 2, 640);
  return gridMediaSizes(3, 2);
}

export function V3Team({ section, variant, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const items = readItems(section.data.items);

  if (variant.id === "editorial-portraits") {
    const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
    const showIntro = section.options?.showIntro !== false && Boolean(intro.trim());
    const showPhotos = section.options?.showPhotos !== false;
    const showBio = section.options?.showBio === true;
    const showItemNumbers = section.options?.showItemNumbers === true;
    const showLinks = section.options?.showLinks !== false;

    const requestedCols = Math.min(4, Math.max(2, Number(section.options?.columns ?? 3)));
    const cols = Math.max(1, Math.min(items.length || 1, requestedCols));
    const gridClass = EDITORIAL_PORTRAIT_GRIDS[cols] ?? EDITORIAL_PORTRAIT_GRIDS[3];
    const aspectClass = editorialPortraitAspectClass(section.options?.aspectRatio);
    const imageSizes = editorialPortraitSizes(cols);

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        style={{ paddingBlock: "var(--v3-section-py)" }}
        className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          <div>
            {showEyebrow ? (
              <p
                data-v3-field="eyebrow"
                className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            ) : null}

            <div
              className={
                showIntro
                  ? "grid gap-6 lg:grid-cols-[minmax(0,60fr)_minmax(0,40fr)] lg:items-end lg:gap-12"
                  : "max-w-3xl"
              }
            >
              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line break-words text-[clamp(2.1rem,4.1vw,3.35rem)] font-normal leading-[1.06] tracking-[-0.025em]"
              >
                {heading}
              </h2>

              {showIntro ? (
                <p
                  data-v3-field="intro"
                  className="max-w-[46ch] whitespace-pre-line break-words text-base leading-[1.7] text-[var(--v3-text-muted)]"
                >
                  {intro}
                </p>
              ) : null}
            </div>
          </div>

          <ul
            role="list"
            className={`mt-12 grid gap-x-8 gap-y-12 sm:mt-16 lg:gap-x-10 lg:gap-y-14 ${gridClass}`}
          >
            {items.map((item, idx) => {
              const name = typeof item.name === "string" ? interpolateBrandTokens(item.name, doc.brand) : "";
              const role = typeof item.role === "string" ? interpolateBrandTokens(item.role, doc.brand) : "";
              const bio = typeof item.bio === "string" ? interpolateBrandTokens(item.bio, doc.brand) : "";
              const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
              const linkLabel = interpolateBrandTokens(
                optionalDisplayText(item.linkLabel, "View profile"),
                doc.brand,
              );
              const linkTarget = item.link as LinkTargetV3 | undefined;
              const resolvedLink =
                showLinks && linkLabel.trim() ? resolveV3LinkTarget(linkTarget, doc, page.id) : null;
              const hasPhoto =
                showPhotos &&
                Boolean(item.image && typeof item.image === "object" && hasV3MediaSource(item.image as MediaAssetV3));

              return (
                <li
                  key={item.id}
                  data-v3-item-id={item.id}
                  className="group flex min-w-0 flex-col"
                >
                  {hasPhoto ? (
                    <V3Media
                      media={item.image}
                      fieldKey={`items[${idx}].image`}
                      loading="lazy"
                      sizes={imageSizes}
                      imgClassName="object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      className={`${aspectClass} w-full bg-[var(--v3-surface-muted)]`}
                    />
                  ) : null}

                  <div className={hasPhoto ? "mt-5" : "border-t border-[var(--v3-border)] pt-5"}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3
                        data-v3-field={`items[${idx}].name`}
                        style={{ fontFamily: "var(--v3-font-display)" }}
                        className="min-w-0 break-words text-xl font-normal leading-snug tracking-[-0.012em] text-[var(--v3-text)]"
                      >
                        {name}
                      </h3>
                      {showItemNumbers && indexText.trim() ? (
                        <span
                          data-v3-field={`items[${idx}].indexLabel`}
                          className="shrink-0 text-[11px] tabular-nums tracking-[0.14em] text-[var(--v3-text-muted)]"
                        >
                          {indexText}
                        </span>
                      ) : null}
                    </div>

                    {role.trim() ? (
                      <p
                        data-v3-field={`items[${idx}].role`}
                        className="mt-1 whitespace-pre-line break-words text-xs uppercase tracking-[0.13em] text-[var(--v3-text-muted)]"
                      >
                        {role}
                      </p>
                    ) : null}

                    {showBio && bio.trim() ? (
                      <p
                        data-v3-field={`items[${idx}].bio`}
                        className="mt-3 whitespace-pre-line break-words text-sm leading-[1.68] text-[var(--v3-text-muted)]"
                      >
                        {bio}
                      </p>
                    ) : null}

                    {resolvedLink && linkTarget ? (
                      <div className="mt-3.5">
                        <V3Link
                          target={linkTarget}
                          doc={doc}
                          currentPageId={page.id}
                          interactive={interactive}
                          onNavigate={onNavigate}
                          dataField={`items[${idx}].link`}
                          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-4 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v3-accent)]"
                        >
                          <span data-v3-field={`items[${idx}].linkLabel`}>{linkLabel}</span>
                          <span aria-hidden="true">-&gt;</span>
                        </V3Link>
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    );
  }

  // core.team/cards
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showItemNumbers = section.options?.showItemNumbers !== false;
  const showPhotos = section.options?.showPhotos !== false;
  const showBio = section.options?.showBio !== false;

  const cols = Math.min(4, Math.max(2, Number(section.options?.columns ?? 3)));
  const columnsClass =
    cols === 4
      ? "sm:grid-cols-2 lg:grid-cols-4"
      : cols === 2
        ? "md:grid-cols-2"
        : "md:grid-cols-2 lg:grid-cols-3";
  const imageSizes =
    cols === 4
      ? gridMediaSizes(4, 2, 640)
      : cols === 2
        ? gridMediaSizes(2, 2)
        : gridMediaSizes(3, 2);

  const ratio = section.options?.aspectRatio;
  const aspectClass =
    ratio === "portrait"
      ? "aspect-[4/5]"
      : ratio === "square"
        ? "aspect-square"
        : "aspect-[4/3]";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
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
            className="whitespace-pre-line text-[clamp(1.9rem,3.4vw,2.95rem)] font-medium leading-[1.1] tracking-[-0.02em]"
          >
            {heading}
          </h2>

          {intro.trim() ? (
            <p
              data-v3-field="intro"
              className="mt-4 max-w-[54ch] text-base leading-[1.68] text-[var(--v3-text-muted)] whitespace-pre-line"
            >
              {intro}
            </p>
          ) : null}
        </div>

        <div className={`mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:mt-14 lg:gap-x-10 ${columnsClass}`}>
          {items.map((item, idx) => {
            const name = typeof item.name === "string" ? interpolateBrandTokens(item.name, doc.brand) : "";
            const role = typeof item.role === "string" ? interpolateBrandTokens(item.role, doc.brand) : "";
            const bio = typeof item.bio === "string" ? interpolateBrandTokens(item.bio, doc.brand) : "";
            const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
            const linkLabel = interpolateBrandTokens(
              optionalDisplayText(item.linkLabel, "Learn more"),
              doc.brand,
            );
            const linkTarget = item.link as LinkTargetV3 | undefined;
            const hasPhoto =
              showPhotos &&
              Boolean(item.image && typeof item.image === "object" && hasV3MediaSource(item.image as MediaAssetV3));

            return (
              <article
                key={item.id}
                data-v3-item-id={item.id}
                className="group flex flex-col"
              >
                {hasPhoto ? (
                  <V3Media
                    media={item.image}
                    fieldKey={`items[${idx}].image`}
                    loading="lazy"
                    sizes={imageSizes}
                    imgClassName="object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    className={`${aspectClass} w-full border border-[var(--v3-border)]`}
                  />
                ) : null}

                <div className={`${hasPhoto ? "mt-5 " : ""}border-t border-[var(--v3-border-strong)] pt-4`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3
                      data-v3-field={`items[${idx}].name`}
                      style={{ fontFamily: "var(--v3-font-display)" }}
                      className="text-xl font-medium leading-snug tracking-[-0.01em] text-[var(--v3-text)]"
                    >
                      {name}
                    </h3>
                    {showItemNumbers && indexText.trim() ? (
                      <span
                        data-v3-field={`items[${idx}].indexLabel`}
                        className="shrink-0 text-[11px] tabular-nums tracking-[0.14em] text-[var(--v3-text-muted)]"
                      >
                        {indexText}
                      </span>
                    ) : null}
                  </div>

                  {role.trim() ? (
                    <p
                      data-v3-field={`items[${idx}].role`}
                      className="mt-1 whitespace-pre-line text-xs font-medium uppercase tracking-[0.13em] text-[var(--v3-accent)]"
                    >
                      {role}
                    </p>
                  ) : null}

                  {showBio && bio.trim() ? (
                    <p
                      data-v3-field={`items[${idx}].bio`}
                      className="mt-3 text-sm leading-[1.68] text-[var(--v3-text-muted)] whitespace-pre-line"
                    >
                      {bio}
                    </p>
                  ) : null}

                  {linkTarget && linkTarget.value.trim() && linkLabel.trim() ? (
                    <div className="mt-4">
                      <V3Link
                        target={linkTarget}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        dataField={`items[${idx}].link`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-4 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)]"
                      >
                        <span data-v3-field={`items[${idx}].linkLabel`}>{linkLabel}</span>
                        <span aria-hidden="true">-&gt;</span>
                      </V3Link>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
