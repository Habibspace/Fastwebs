// Creative v3 Hero compositions (Milestone 3A):
// - core.hero/typographic-monument: Oversized Swiss typography paired with panoramic photography below
// - core.hero/editorial-mosaic: Asymmetric two-photo editorial magazine composition with optional captions
// - core.hero/human-portrait: Warm portrait-first composition with optional practice trust note
// - core.hero/framed-cinematic: Framed wide hospitality photograph with typography placed outside the frame
// - core.hero/asymmetric-statement: Crisp offset graphic grid pairing bold display type with sculpted framing

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function readListItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

export function renderCreativeHeroVariant(
  props: V3SectionRenderProps,
  buttonEnv: V3ButtonEnv,
): React.JSX.Element | null {
  const { section, variant, context } = props;
  const { doc } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;

  switch (variant.id) {
    case "typographic-monument": {
      const isStacked = section.options?.headerLayout === "stacked";
      return (
        <section
          id={section.id}
          data-v3-section-id={section.id}
          data-v3-section-type={section.type}
          data-v3-section-variant={section.variant}
          data-v3-role="body"
          style={{ paddingBlock: "clamp(2.75rem, 5vw, 4.75rem)" }}
          className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
        >
          <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
            {showEyebrow ? (
              <div className="mb-5 flex items-center gap-2.5">
                <span className="h-2 w-2 bg-[var(--v3-accent)]" aria-hidden="true" />
                <p
                  data-v3-field="eyebrow"
                  className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--v3-text-muted)]"
                >
                  {eyebrow}
                </p>
              </div>
            ) : null}

            <h1
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="max-w-[15ch] whitespace-pre-line text-[clamp(2.8rem,6.9vw,5.85rem)] font-semibold leading-[0.97] tracking-[-0.032em] text-[var(--v3-text)]"
            >
              {heading}
            </h1>

            {isStacked ? (
              <div className="mt-7 max-w-[54ch]">
                {body ? (
                  <p
                    data-v3-field="body"
                    className="whitespace-pre-line text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.65] text-[var(--v3-text-muted)]"
                  >
                    {body}
                  </p>
                ) : null}
                <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-7" />
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[var(--v3-border)] pt-6 sm:mt-10 lg:grid-cols-12 lg:items-end lg:gap-10">
                <div className="lg:col-span-6">
                  {body ? (
                    <p
                      data-v3-field="body"
                      className="max-w-[46ch] whitespace-pre-line text-[clamp(0.95rem,1.15vw,1.08rem)] leading-[1.65] text-[var(--v3-text-muted)]"
                    >
                      {body}
                    </p>
                  ) : null}
                </div>
                <div className="lg:col-span-6 lg:flex lg:justify-end">
                  <V3ButtonGroup groupId="actions" env={buttonEnv} />
                </div>
              </div>
            )}

            <div className="mt-10 sm:mt-14">
              <V3Media
                media={section.data.media}
                fieldKey="media"
                loading="eager"
                sizes="(min-width: 1280px) 1184px, (min-width: 1024px) calc(100vw - 96px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
                fetchPriority="high"
                className="aspect-[16/9] w-full border border-[var(--v3-border)] sm:aspect-[21/10]"
              />
            </div>
          </div>
        </section>
      );
    }

    case "editorial-mosaic": {
      const showCaptions = section.options?.showCaptions !== false;
      const caption = interpolateBrandTokens(readText(section.data, "caption"), doc.brand);
      const secondaryCaption = interpolateBrandTokens(
        readText(section.data, "secondaryCaption"),
        doc.brand,
      );

      return (
        <section
          id={section.id}
          data-v3-section-id={section.id}
          data-v3-section-type={section.type}
          data-v3-section-variant={section.variant}
          data-v3-role="body"
          style={{ paddingBlock: "clamp(2.75rem, 5.5vw, 5.25rem)" }}
          className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
        >
          <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
            <div className="flex flex-col justify-center lg:col-span-5 lg:pr-2">
              {showEyebrow ? (
                <div className="mb-5 flex items-center gap-3">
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

              <h1
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line text-[clamp(2.45rem,4.5vw,4.25rem)] font-normal leading-[1.03] tracking-[-0.022em] text-[var(--v3-text)]"
              >
                {heading}
              </h1>

              {body ? (
                <p
                  data-v3-field="body"
                  className="mt-6 max-w-[42ch] whitespace-pre-line text-[clamp(1rem,1.18vw,1.1rem)] leading-[1.68] text-[var(--v3-text-muted)]"
                >
                  {body}
                </p>
              ) : null}

              <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-8 sm:mt-10" />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-start sm:gap-5 lg:col-span-7 lg:gap-6">
              <figure className="sm:col-span-7">
                <V3Media
                  media={section.data.media}
                  fieldKey="media"
                  loading="eager"
                  sizes="(min-width: 1280px) 390px, (min-width: 1024px) 32vw, (min-width: 640px) 54vw, calc(100vw - 40px)"
                  fetchPriority="high"
                  className="aspect-[3/4] w-full border border-[var(--v3-border)]"
                />
                {showCaptions && caption.trim() ? (
                  <figcaption
                    data-v3-field="caption"
                    className="mt-2.5 whitespace-pre-line text-[11px] tracking-[0.04em] text-[var(--v3-text-muted)]"
                  >
                    {caption}
                  </figcaption>
                ) : null}
              </figure>

              <figure className="sm:col-span-5 sm:mt-14 lg:mt-20">
                <V3Media
                  media={section.data.secondaryMedia}
                  fieldKey="secondaryMedia"
                  loading="eager"
                  sizes="(min-width: 1280px) 275px, (min-width: 1024px) 23vw, (min-width: 640px) 38vw, calc(100vw - 40px)"
                  fetchPriority="auto"
                  className="aspect-[4/3] w-full border border-[var(--v3-border)] sm:aspect-[4/5] lg:aspect-[4/3]"
                />
                {showCaptions && secondaryCaption.trim() ? (
                  <figcaption
                    data-v3-field="secondaryCaption"
                    className="mt-2.5 whitespace-pre-line text-[11px] tracking-[0.04em] text-[var(--v3-text-muted)]"
                  >
                    {secondaryCaption}
                  </figcaption>
                ) : null}
              </figure>
            </div>
          </div>
        </section>
      );
    }

    case "human-portrait": {
      const mediaOnLeft = section.options?.mediaPosition === "left";
      const isTailored = section.options?.portraitFrame === "tailored";
      const trustNote = interpolateBrandTokens(readText(section.data, "trustNote"), doc.brand);

      return (
        <section
          id={section.id}
          data-v3-section-id={section.id}
          data-v3-section-type={section.type}
          data-v3-section-variant={section.variant}
          data-v3-role="body"
          style={{ paddingBlock: "clamp(2.75rem, 5.5vw, 5rem)" }}
          className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
        >
          <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
            <div
              className={`flex flex-col justify-center lg:col-span-6 ${
                mediaOnLeft ? "lg:order-2 lg:pl-4" : "lg:order-1 lg:pr-4"
              }`}
            >
              {showEyebrow ? (
                <p
                  data-v3-field="eyebrow"
                  className="mb-4 text-xs font-medium uppercase tracking-[0.15em] text-[var(--v3-accent)]"
                >
                  {eyebrow}
                </p>
              ) : null}

              <h1
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line text-[clamp(2.2rem,4vw,3.65rem)] font-medium leading-[1.09] tracking-[-0.02em] text-[var(--v3-text)]"
              >
                {heading}
              </h1>

              {body ? (
                <p
                  data-v3-field="body"
                  className="mt-5 max-w-[46ch] whitespace-pre-line text-[clamp(1rem,1.2vw,1.12rem)] leading-[1.68] text-[var(--v3-text-muted)]"
                >
                  {body}
                </p>
              ) : null}

              <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-8" />

              {trustNote.trim() ? (
                <div className="mt-8 flex items-start gap-2.5 border-t border-[var(--v3-border)] pt-4">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-[var(--v3-accent)]"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  <p
                    data-v3-field="trustNote"
                    className="whitespace-pre-line text-xs leading-relaxed tracking-[0.015em] text-[var(--v3-text-muted)]"
                  >
                    {trustNote}
                  </p>
                </div>
              ) : null}
            </div>

            <div
              className={`lg:col-span-6 ${
                mediaOnLeft ? "lg:order-1" : "lg:order-2"
              }`}
            >
              <div className="mx-auto w-full max-w-[480px] lg:max-w-[540px]">
                {isTailored ? (
                  <div className="border border-[var(--v3-border)] bg-[var(--v3-surface)] p-2.5 sm:p-3.5">
                    <V3Media
                      media={section.data.media}
                      fieldKey="media"
                      loading="eager"
                      sizes="(min-width: 1024px) 540px, (min-width: 640px) 480px, calc(100vw - 40px)"
                      fetchPriority="high"
                      className="aspect-[3/4] w-full"
                    />
                  </div>
                ) : (
                  <V3Media
                    media={section.data.media}
                    fieldKey="media"
                    loading="eager"
                    sizes="(min-width: 1024px) 540px, (min-width: 640px) 480px, calc(100vw - 40px)"
                    fetchPriority="high"
                    className="aspect-[3/4] w-full rounded-t-[10rem] border border-[var(--v3-border)] sm:rounded-t-[13rem]"
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "framed-cinematic": {
      const isHairline = section.options?.frameSurface === "hairline";
      const caption = interpolateBrandTokens(readText(section.data, "caption"), doc.brand);

      return (
        <section
          id={section.id}
          data-v3-section-id={section.id}
          data-v3-section-type={section.type}
          data-v3-section-variant={section.variant}
          data-v3-role="body"
          style={{ paddingBlock: "clamp(2.75rem, 5.5vw, 5rem)" }}
          className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
        >
          <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
            <div className="mb-8 grid grid-cols-1 gap-6 sm:mb-10 lg:grid-cols-12 lg:items-end lg:gap-12">
              <div className="lg:col-span-7">
                {showEyebrow ? (
                  <p
                    data-v3-field="eyebrow"
                    className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-[var(--v3-accent)]"
                  >
                    {eyebrow}
                  </p>
                ) : null}

                <h1
                  data-v3-field="heading"
                  style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                  className="whitespace-pre-line text-[clamp(2.45rem,4.5vw,4.15rem)] font-normal leading-[1.05] tracking-[-0.02em] text-[var(--v3-text)]"
                >
                  {heading}
                </h1>
              </div>

              <div className="lg:col-span-5">
                {body ? (
                  <p
                    data-v3-field="body"
                    className="max-w-[44ch] whitespace-pre-line text-[clamp(0.95rem,1.15vw,1.08rem)] leading-[1.65] text-[var(--v3-text-muted)]"
                  >
                    {body}
                  </p>
                ) : null}
                <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-6" />
              </div>
            </div>

            <figure
              className={
                isHairline
                  ? "border border-[var(--v3-border-strong)] bg-[var(--v3-bg)] p-1.5 sm:p-2"
                  : "border border-[var(--v3-border)] bg-[var(--v3-surface)] p-3 sm:p-5 lg:p-7"
              }
            >
              <V3Media
                media={section.data.media}
                fieldKey="media"
                loading="eager"
                sizes="(min-width: 1280px) 1140px, (min-width: 1024px) calc(100vw - 128px), (min-width: 640px) calc(100vw - 96px), calc(100vw - 64px)"
                fetchPriority="high"
                className="aspect-[16/10] w-full sm:aspect-[16/9]"
              />
              {caption.trim() ? (
                <figcaption
                  data-v3-field="caption"
                  className="mt-3 flex items-center justify-between gap-4 border-t border-[var(--v3-border)] pt-2.5 whitespace-pre-line text-[11px] tracking-[0.06em] text-[var(--v3-text-muted)]"
                >
                  {caption}
                </figcaption>
              ) : null}
            </figure>
          </div>
        </section>
      );
    }

    case "asymmetric-statement": {
      const mediaOnLeft = section.options?.mediaSide === "left";

      return (
        <section
          id={section.id}
          data-v3-section-id={section.id}
          data-v3-section-type={section.type}
          data-v3-section-variant={section.variant}
          data-v3-role="body"
          style={{ paddingBlock: "clamp(3rem, 5.75vw, 5.25rem)" }}
          className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
        >
          <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-start lg:gap-10 lg:px-12">
            <div
              className={`lg:col-span-7 ${
                mediaOnLeft ? "lg:order-2 lg:pl-4" : "lg:order-1 lg:pr-4"
              }`}
            >
              {showEyebrow ? (
                <p
                  data-v3-field="eyebrow"
                  className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--v3-accent)]"
                >
                  {eyebrow}
                </p>
              ) : null}

              <h1
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line text-[clamp(2.75rem,6vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.03em] text-[var(--v3-text)]"
              >
                {heading}
              </h1>

              <div className="mt-8 border-l-2 border-[var(--v3-accent)] pl-5 sm:mt-10 sm:pl-6 lg:ml-14 xl:ml-20">
                {body ? (
                  <p
                    data-v3-field="body"
                    className="max-w-[40ch] whitespace-pre-line text-[clamp(1rem,1.18vw,1.1rem)] leading-[1.65] text-[var(--v3-text-muted)]"
                  >
                    {body}
                  </p>
                ) : null}
                <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-7" />
              </div>
            </div>

            <div
              className={`lg:col-span-5 lg:mt-12 ${
                mediaOnLeft ? "lg:order-1" : "lg:order-2"
              }`}
            >
              <div className="mx-auto max-w-[460px] border border-[var(--v3-border-strong)] bg-[var(--v3-surface)] p-2 lg:max-w-none">
                <V3Media
                  media={section.data.media}
                  fieldKey="media"
                  loading="eager"
                  sizes="(min-width: 1280px) 476px, (min-width: 1024px) 38vw, (min-width: 640px) 460px, calc(100vw - 40px)"
                  fetchPriority="high"
                  className="aspect-[3/4] w-full"
                />
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "editorial-directory": {
      const { page, interactive, onNavigate } = context;
      const mediaOnRight = section.options?.mediaPosition === "right";
      const showDirEyebrow = section.options?.showEyebrow === true && Boolean(eyebrow.trim());
      const showPrimaryAction = section.options?.showPrimaryAction !== false;
      const items = readListItems(section.data.items);

      return (
        <section
          id={section.id}
          data-v3-section-id={section.id}
          data-v3-section-type={section.type}
          data-v3-section-variant={section.variant}
          data-v3-role="body"
          style={{
            paddingTop: "clamp(1.25rem, 2.5vw, 2.25rem)",
            paddingBottom: "clamp(3rem, 5.5vw, 5rem)",
          }}
          className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
        >
          <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-8 px-5 sm:gap-10 sm:px-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-stretch lg:gap-12 lg:px-12 xl:gap-16">
            {/* Editorial Edge-to-Edge Portrait Column */}
            <div className={mediaOnRight ? "lg:order-2" : "lg:order-1"}>
              <V3Media
                media={section.data.media}
                fieldKey="media"
                loading="eager"
                sizes="(min-width: 1280px) 520px, (min-width: 1024px) 41vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
                fetchPriority="high"
                className="aspect-[3/4] w-full md:max-lg:aspect-[16/9] md:max-lg:max-h-[46svh] lg:h-full lg:min-h-[560px]"
              />
            </div>

            {/* Lower-Anchored Typography & 2x2 Directory Column */}
            <div
              className={`flex flex-col justify-end lg:pt-20 xl:pt-24 ${
                mediaOnRight ? "lg:order-1" : "lg:order-2"
              }`}
            >
              {showDirEyebrow ? (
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

              <h1
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line text-[clamp(2.85rem,6vw,5.85rem)] font-normal leading-[0.95] tracking-[-0.025em] text-[var(--v3-text)]"
              >
                {heading}
              </h1>

              {body ? (
                <p
                  data-v3-field="body"
                  className="mt-4 max-w-[44ch] whitespace-pre-line text-[clamp(0.95rem,1.08vw,1.06rem)] leading-[1.6] text-[var(--v3-text-muted)]"
                >
                  {body}
                </p>
              ) : null}

              {showPrimaryAction ? (
                <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-6 sm:mt-7" />
              ) : null}

              {items.length > 0 ? (
                <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-4 sm:mt-10 sm:grid-cols-2">
                  {items.map((item, idx) => {
                    const title =
                      typeof item.title === "string"
                        ? interpolateBrandTokens(item.title, doc.brand)
                        : "";
                    const linkTarget = item.link as LinkTargetV3 | undefined;
                    const isFeatured = item.emphasis === "featured";

                    return (
                      <li key={item.id} data-v3-item-id={item.id}>
                        <V3Link
                          target={linkTarget}
                          doc={doc}
                          currentPageId={page.id}
                          interactive={interactive}
                          onNavigate={onNavigate}
                          dataField={`items[${idx}].link`}
                          className={`group flex min-h-[56px] w-full items-center justify-between gap-4 py-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)] sm:text-[15px] ${
                            isFeatured
                              ? "bg-[var(--v3-primary)] px-4 text-[var(--v3-on-primary)] hover:opacity-92"
                              : "border-b border-[var(--v3-border)] px-1 text-[var(--v3-text)] hover:border-[var(--v3-primary)] hover:text-[var(--v3-primary)]"
                          }`}
                        >
                          <span data-v3-field={`items[${idx}].title`} className="italic leading-[1.38]">
                            {title}
                          </span>
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            aria-hidden="true"
                            className={doc.motion === "off"
                              ? "shrink-0"
                              : "shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"}
                          >
                            <path d="M7 17 17 7M9 7h8v8" />
                          </svg>
                        </V3Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          </div>
        </section>
      );
    }

    default:
      return null;
  }
}
