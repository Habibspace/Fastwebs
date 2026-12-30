import { elementEntranceAttrs } from "../entranceMotion";
import { scrollPhotoPreset } from "../interactionPresets";
// Reusable v3 Process variant: core.process/media-steps
// Editorial heading paired with rounded vertical architectural photograph, optional overlapping
// circular accent badge, and icon-led process rows separated by functional hairline dividers.

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3 } from "../types";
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

function StepIcon({ name }: { name: string }) {
  const common = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "message":
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 9h8M8 13h5" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "sliders":
      return (
        <svg {...common}>
          <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4" />
        </svg>
      );
    case "file-check":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M9 15l2 2 4-4" />
        </svg>
      );
    case "handshake":
      return (
        <svg {...common}>
          <path d="m11 17 2 2a1 1 0 1 0 3-3" />
          <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
          <path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
        </svg>
      );
    case "compass":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      );
    case "building":
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="1" />
          <path d="M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-4h4v4" />
        </svg>
      );
    case "check":
    default:
      return (
        <svg {...common}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
  }
}

export function V3ProcessMediaSteps({ section, context, elementMotion, elementChoreography }: V3SectionRenderProps) {
  const { doc } = context;
  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const description = interpolateBrandTokens(readText(section.data, "description"), doc.brand);
  const badgeText = interpolateBrandTokens(readText(section.data, "badgeText"), doc.brand);
  const items = readItems(section.data.items);
  const showEyebrow = section.options?.showEyebrow === true && Boolean(eyebrow.trim());
  const showIntro = section.options?.showIntro !== false && Boolean(description.trim());
  const showBadge = section.options?.showBadge !== false && Boolean(badgeText.trim());
  const showDividers = section.options?.showDividers !== false;
  const mediaRight = section.options?.mediaPosition === "right";
  const story = section.options?.storyLayout === "sticky-steps" && items.length >= 3;

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      data-v3-story-layout={story ? "" : undefined}
      data-v3-scroll-story={story && context.decorativeMotion ? "" : undefined}
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div
          className={`grid grid-cols-1 gap-10 lg:items-start lg:gap-14 xl:gap-20 ${
            mediaRight
              ? "lg:grid-cols-[minmax(0,0.56fr)_minmax(0,0.44fr)]"
              : "lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]"
          }`}
        >
          {/* Heading + Intro + Photo Column */}
          <div data-v3-story-panel={story ? "" : undefined} className={mediaRight ? "lg:order-2" : "lg:order-1"}>
            <div className="max-w-[380px]">
              {showEyebrow ? (
                <p
                  data-v3-field="eyebrow"
                  className="mb-3 text-xs font-medium tracking-[0.06em] text-[var(--v3-accent)]"
                >
                  {eyebrow}
                </p>
              ) : null}
              <h2
                data-v3-field="heading"
            {...elementEntranceAttrs(section.id, "heading", elementMotion, elementChoreography)}
                style={{ fontFamily: "var(--v3-font-display)" }}
                className="text-balance whitespace-pre-line break-words text-[clamp(2.125rem,3.6vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.028em] text-[var(--v3-text)]"
              >
                {heading}
              </h2>
              {showIntro ? (
                <p
                  data-v3-field="description"
              {...elementEntranceAttrs(section.id, "body", elementMotion, elementChoreography)}
                  className="mt-3.5 whitespace-pre-line break-words text-[14px] leading-[1.6] text-[var(--v3-text-muted)] sm:mt-4 sm:text-[15px]"
                >
                  {description}
                </p>
              ) : null}
            </div>

            <div className="relative mt-7 sm:mt-9 lg:mt-10 lg:pr-6">
              <V3Media
                media={section.data.media}
            entranceAttrs={elementEntranceAttrs(section.id, "media", elementMotion, elementChoreography)}
              scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
                fieldKey="media"
                sizes="(max-width: 1024px) 100vw, 38vw"
                loading="lazy"
                className="aspect-[16/10] w-full rounded-[20px] bg-[var(--v3-surface)] sm:aspect-[4/3] lg:aspect-[9/10]"
                imgClassName="object-cover"
              />

              {showBadge ? (
                <div
                  data-v3-field="badgeText"
                  className="absolute -top-4 right-3 z-10 flex h-[92px] w-[92px] items-center justify-center rounded-full bg-[#7CA7C3] px-3 text-center text-[11px] font-medium leading-[1.2] text-[#14191F] sm:h-[108px] sm:w-[108px] sm:text-[12px] lg:-top-6 lg:-right-2 lg:h-[124px] lg:w-[124px] lg:text-[13px]"
                >
                  <span className="break-words">{badgeText}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* 5 Icon-Led Process Rows */}
          <div className={`min-w-0 lg:pt-4 ${mediaRight ? "lg:order-1" : "lg:order-2"}`}>
            <ol
              role="list"
              className={showDividers ? "divide-y divide-[var(--v3-border)]" : "space-y-6"}
            >
              {items.map((item, idx) => {
                const title = interpolateBrandTokens(typeof item.title === "string" ? item.title : "", doc.brand);
                const itemDesc = interpolateBrandTokens(typeof item.description === "string" ? item.description : "", doc.brand);
                const iconName = typeof item.icon === "string" && item.icon.trim() ? item.icon.trim() : "check";

                return (
                  <li
                    key={item.id}
                    data-v3-item-id={item.id}
                    data-v3-stagger-item={section.motion === "stagger" && idx < 4 ? "" : undefined} data-v3-stagger-observe={section.motion === "stagger" && idx === 0 ? "" : undefined}
                    data-v3-story-step={story ? "" : undefined}
                    className={`flex items-start gap-4 sm:gap-5 ${
                      showDividers ? "py-5 first:pt-0 last:pb-0 sm:py-6" : ""
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--v3-primary)] text-[var(--v3-on-primary)] sm:h-11 sm:w-11">
                      <StepIcon name={iconName} />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3
                        data-v3-field={`items[${idx}].title`}
                        style={{ fontFamily: "var(--v3-font-display)" }}
                        className="break-words text-[15px] font-medium leading-[1.35] text-[var(--v3-text)] sm:text-[16px]"
                      >
                        {title}
                      </h3>
                      {itemDesc.trim() ? (
                        <p
                          data-v3-field={`items[${idx}].description`}
                          className="mt-1.5 whitespace-pre-line break-words text-[13px] leading-[1.6] text-[var(--v3-text-muted)] sm:text-[14px]"
                        >
                          {itemDesc}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
