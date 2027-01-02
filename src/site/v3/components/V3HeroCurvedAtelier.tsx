// Reusable luxury atmospheric hero variant (`core.hero/curved-atelier`).
// Pairs an obsidian editorial stage with warm lower-left amber illumination, a dramatic
// sweeping curved-arch mask framing the interior photograph, and an optional thin
// champagne-gold circular ornament dipping from the upper edge.

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { V3Media } from "./V3Media";

function readText(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

export function V3HeroCurvedAtelier(
  props: V3SectionRenderProps & { buttonEnv: V3ButtonEnv },
) {
  const { section, context, buttonEnv } = props;
  const { doc, headerMode } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showOrnament = section.options?.showOrnament !== false;
  const showGlow = section.options?.atmosphereGlow !== false;

  // Keep generous top clearance when the header overlays the dark upper atmosphere so
  // the masthead never collides with the framed composition or top circular ornament.
  const stagePaddingTop =
    headerMode === "overlay"
      ? "pt-24 sm:pt-28 lg:pt-36"
      : "pt-8 sm:pt-10 lg:pt-14";

  const ornamentStroke = "#DFBA7B";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className={`relative w-full overflow-x-clip bg-[#090807] pb-10 text-[#F3EDE2] sm:pb-14 lg:pb-20 ${stagePaddingTop}`}
    >
      {/* Subtle outer atmospheric depth behind the framed showcase stage */}
      {showGlow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 52% 46% at 14% 78%, rgba(154, 102, 34, 0.22), transparent 72%), radial-gradient(ellipse 58% 36% at 48% 0%, rgba(128, 108, 82, 0.14), transparent 70%)",
          }}
        />
      ) : null}

      {/* Framed architectural showcase */}
      <div className="relative z-10 mx-auto w-full max-w-[1380px] px-0 sm:px-6 lg:px-10">
        <div className="relative flex flex-col overflow-hidden bg-[#0E0C0A] shadow-[0_32px_90px_rgba(0,0,0,0.68)] md:grid md:min-h-[520px] md:grid-cols-12 md:items-stretch lg:min-h-[600px] xl:min-h-[640px]">
          {/* Right / full-bleed photographic canvas kept directly interactive for Build Mode selection */}
          <div className="relative order-2 min-h-[290px] w-full bg-[#15120E] sm:min-h-[380px] md:absolute md:inset-y-0 md:right-0 md:order-none md:min-h-0 md:w-[68%] lg:w-[67%]">
            <V3Media
              media={section.data.media}
              fieldKey="media"
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1440px) 920px, (min-width: 768px) 67vw, 100vw"
              className="h-full w-full"
              imgClassName="object-cover"
            />
            {/* Gentle mobile curved arch crest rising smoothly out of the dark copy block */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -top-px z-10 h-14 md:hidden"
            >
              <svg
                viewBox="0 0 600 80"
                preserveAspectRatio="none"
                className="block h-full w-full"
              >
                <path d="M0,0 L600,0 L600,26 C460,4 160,6 0,74 Z" fill="#0E0C0A" />
              </svg>
            </div>
            {/* Delicate dark vignette anchoring the bottom-right corner */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(9,8,7,0.34) 0%, rgba(9,8,7,0) 24%, rgba(9,8,7,0) 76%, rgba(9,8,7,0.34) 100%)",
              }}
            />
          </div>

          {/* Sweeping concave curved-arch mask carving the photograph into the obsidian editorial canvas (md+) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 hidden md:block"
          >
            <svg
              viewBox="0 0 1200 640"
              preserveAspectRatio="none"
              className="block h-full w-full"
            >
              <defs>
                <linearGradient id={`ca-base-${section.id}`} x1="0%" y1="0%" x2="72%" y2="85%">
                  <stop offset="0%" stopColor="#14110D" />
                  <stop offset="48%" stopColor="#0D0B09" />
                  <stop offset="100%" stopColor="#0A0908" />
                </linearGradient>
                <radialGradient id={`ca-amber-${section.id}`} cx="6%" cy="84%" r="48%">
                  <stop offset="0%" stopColor="#C48634" stopOpacity="0.46" />
                  <stop offset="44%" stopColor="#7A4C18" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#0D0B09" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`ca-sheen-${section.id}`} cx="44%" cy="0%" r="44%">
                  <stop offset="0%" stopColor="#CFC3B0" stopOpacity="0.28" />
                  <stop offset="48%" stopColor="#6D6356" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#0D0B09" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Grand sweeping arch path: frames the left 34% bottom and sweeps across the top edge */}
              <path
                d="M0,0 L1200,0 L1200,118 C1130,38 996,12 850,36 C600,80 434,306 404,640 L0,640 Z"
                fill={`url(#ca-base-${section.id})`}
              />
              {showGlow ? (
                <>
                  <path
                    d="M0,0 L1200,0 L1200,118 C1130,38 996,12 850,36 C600,80 434,306 404,640 L0,640 Z"
                    fill={`url(#ca-amber-${section.id})`}
                  />
                  <path
                    d="M0,0 L1200,0 L1200,118 C1130,38 996,12 850,36 C600,80 434,306 404,640 L0,640 Z"
                    fill={`url(#ca-sheen-${section.id})`}
                  />
                </>
              ) : null}
            </svg>
          </div>

          {/* Mobile lower-left amber atmosphere wash behind editorial copy */}
          {showGlow ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[62%] md:hidden"
              style={{
                background:
                  "radial-gradient(circle 68% at 10% 82%, rgba(196, 134, 52, 0.28), rgba(122, 76, 24, 0.1) 48%, transparent 74%), radial-gradient(ellipse 68% 40% at 72% 0%, rgba(207, 195, 176, 0.18), transparent 72%)",
              }}
            />
          ) : null}

          {/* Thin champagne-gold circular outline ornament dipping over the upper boundary */}
          {showOrnament ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 -right-14 z-20 h-36 w-36 rounded-full border sm:-top-24 sm:right-4 sm:h-44 sm:w-44 md:-top-[116px] md:left-[34%] md:right-auto md:h-[228px] md:w-[228px] lg:-top-[136px] lg:left-[31%] lg:h-[272px] lg:w-[272px]"
              style={{
                borderColor: "rgba(223, 186, 123, 0.72)",
                boxShadow: `inset 0 0 0 0.5px ${ornamentStroke}18`,
              }}
            />
          ) : null}

          {/* Left editorial typography column */}
          <div className="relative z-20 order-1 flex flex-col justify-center px-6 pb-10 pt-10 sm:px-10 sm:pb-12 sm:pt-12 md:col-span-6 md:order-none md:px-8 md:py-16 lg:col-span-5 lg:px-16 lg:py-20">
            <div className="max-w-[24rem]">
              {showEyebrow ? (
                <p
                  data-v3-field="eyebrow"
                  className="mb-5 pr-12 text-[10px] font-medium uppercase tracking-[0.24em] text-[#CDB48A] sm:mb-6 sm:pr-0 sm:text-[11px]"
                >
                  {eyebrow}
                </p>
              ) : null}

              <h1
                data-v3-field="heading"
                style={{
                  fontFamily: "var(--v3-font-display)",
                  color: "#F0DEC0",
                  backgroundImage:
                    "linear-gradient(155deg, #F8F2E7 10%, #EBD4AD 58%, #CFA463 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
                className="whitespace-pre-line pb-[0.08em] text-[clamp(2.85rem,11vw,4.2rem)] font-normal leading-[0.94] tracking-[-0.025em] md:text-[clamp(2.6rem,4.4vw,5.1rem)]"
              >
                {heading}
              </h1>

              {body ? (
                <p
                  data-v3-field="body"
                  className="mt-6 max-w-[33ch] whitespace-pre-line text-[13.5px] leading-[1.7] text-[#C8BEAE] sm:text-[14.5px] md:mt-7"
                >
                  {body}
                </p>
              ) : null}

              <div className="mt-8 sm:mt-9 [&_[data-button-slot=primary]]:font-semibold [&_[data-button-slot=primary]]:uppercase [&_[data-button-slot=primary]]:tracking-[0.12em] [&_[data-button-slot=primary]]:text-[11px] [&_[data-button-slot=primary]]:shadow-[0_12px_28px_rgba(223,186,123,0.16)]">
                <V3ButtonGroup groupId="actions" env={buttonEnv} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
