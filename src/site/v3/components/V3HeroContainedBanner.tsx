// Reusable v3 Hero variant: core.hero/contained-banner
// Rounded architectural photograph banner inside container margins with overlaid inverse headline,
// concise subtitle, measured contrast scrim, and clean pill CTA.

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3Button, V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { V3Media } from "./V3Media";

function readTextField(sectionData: Record<string, unknown>, key: string): string {
  const val = sectionData[key];
  return typeof val === "string" ? val : "";
}

const RADIUS_MAP = {
  rounded: "rounded-[20px] sm:rounded-[24px]",
  soft: "rounded-[10px] sm:rounded-[12px]",
  square: "rounded-none",
} as const;

const SCRIM_MAP = {
  none: "",
  subtle: "bg-gradient-to-r from-[#2D4F6C]/48 via-[#3B6485]/22 to-transparent max-sm:bg-gradient-to-b max-sm:from-[#1E3A54]/78 max-sm:via-[#2C506E]/52 max-sm:to-[#2C506E]/10",
  medium: "bg-gradient-to-r from-[#192F44]/68 via-[#26445E]/38 to-transparent max-sm:bg-gradient-to-b max-sm:from-[#15283A]/82 max-sm:via-[#223E56]/55 max-sm:to-transparent",
} as const;

export function renderContainedBannerHero(
  { section, variant, context }: V3SectionRenderProps,
  buttonEnv: V3ButtonEnv,
) {
  if (variant.id !== "contained-banner") return null;

  const { doc } = context;
  const eyebrow = interpolateBrandTokens(readTextField(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readTextField(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readTextField(section.data, "body"), doc.brand);
  const showEyebrow = section.options?.showEyebrow === true && Boolean(eyebrow.trim());
  const centered = section.options?.contentAlign === "center";
  const scrimKey = section.options?.scrimStrength === "none" || section.options?.scrimStrength === "medium"
    ? section.options.scrimStrength
    : "subtle";
  const radiusKey = section.options?.cornerRadius === "soft" || section.options?.cornerRadius === "square"
    ? section.options.cornerRadius
    : "rounded";
  const hasActions = Boolean(variant.buttonGroups?.some((g) => g.id === "actions"));
  const primarySlot = variant.buttons?.find((b) => b.id === "primary");

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full bg-[var(--v3-bg)] pt-2 pb-6 sm:pt-3 sm:pb-8 lg:pb-10"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div
          className={`relative flex min-h-[450px] w-full flex-col justify-start bg-[#557FA2] text-white sm:min-h-[470px] sm:justify-center lg:min-h-[540px] ${RADIUS_MAP[radiusKey]}`}
        >
          <div className="absolute inset-0">
            <V3Media
              media={section.data.media}
              fieldKey="media"
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 1400px) 100vw, 1344px"
              className={`h-full w-full ${RADIUS_MAP[radiusKey]}`}
              imgClassName="object-[76%_bottom] sm:object-[68%_center]"
            />
            {SCRIM_MAP[scrimKey] ? (
              <div
                className={`pointer-events-none absolute inset-0 ${RADIUS_MAP[radiusKey]} ${SCRIM_MAP[scrimKey]}`}
                aria-hidden="true"
              />
            ) : null}
          </div>

          <div
            className={`relative z-10 flex w-full flex-col px-6 py-9 sm:px-10 sm:py-14 lg:px-14 lg:py-16 ${
              centered ? "mx-auto max-w-3xl items-center text-center" : "max-w-[600px] items-start text-left"
            }`}
          >
            {showEyebrow ? (
              <p
                data-v3-field="eyebrow"
                className="mb-3 text-xs font-medium tracking-[0.08em] text-white/90"
              >
                {eyebrow}
              </p>
            ) : null}

            <h1
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)" }}
              className="text-balance whitespace-pre-line break-words text-[clamp(2.625rem,5.6vw,4.75rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-white"
            >
              {heading}
            </h1>

            {body.trim() ? (
              <p
                data-v3-field="body"
                className={`mt-4 max-w-[27ch] whitespace-pre-line break-words text-[15px] leading-[1.55] text-white/95 sm:mt-5 sm:max-w-[38ch] sm:text-[17px] ${
                  centered ? "mx-auto" : ""
                }`}
              >
                {body}
              </p>
            ) : null}

            <div className="mt-6 sm:mt-8">
              {hasActions ? (
                <V3ButtonGroup groupId="actions" env={buttonEnv} />
              ) : primarySlot ? (
                <V3Button slot={primarySlot} env={buttonEnv} motion="subtle-press" />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
