import { useState, type CSSProperties } from "react";
import { depthPairStatus, sameDepthCanvasRatio } from "../depthLayer";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3, MediaAssetV3 } from "../types";
import { V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { V3Media } from "./V3Media";
import { V3DepthShowcase } from "./V3DepthShowcase";

const MEDIA_SIZES = "(max-width: 639px) 850px, (max-width: 1023px) 960px, 100vw";
const WORD_TOP = {
  high: "top-[32%] sm:top-[27%] lg:top-[19%]",
  balanced: "top-[37%] sm:top-[32%] lg:top-[24%]",
  low: "top-[42%] sm:top-[37%] lg:top-[29%]",
} as const;
const OVERLAY = {
  light: "bg-[linear-gradient(180deg,#101614b3,transparent_25%,transparent_49%,#100e0bc9)]",
  balanced: "bg-[linear-gradient(180deg,#101614ba,transparent_29%,transparent_41%,#110e0bf0)]",
  strong: "bg-[linear-gradient(180deg,#0c1010df,transparent_30%,#0d0c0a35_53%,#090806)]",
} as const;

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
type Size = { width: number; height: number } | null;

export function V3HeroDepthLayer(props: V3SectionRenderProps & { buttonEnv: V3ButtonEnv }) {
  const { section, context, buttonEnv } = props;
  const { doc, headerMode, interactive } = context;
  const background = section.data.media as MediaAssetV3 | undefined;
  const foreground = section.data.foreground as MediaAssetV3 | undefined;
  const pair = depthPairStatus(section);
  const measureKey = JSON.stringify([background?.url, foreground?.url]);
  const [sizes, setSizes] = useState<{ pair: string; background?: Size; foreground?: Size }>();
  const measured = sizes?.pair === measureKey ? sizes : undefined;
  const setSize = (layer: "background" | "foreground", value: Size) =>
    setSizes((previous) => {
      const current = previous?.pair === measureKey ? previous : { pair: measureKey };
      const old = current[layer];
      if (old?.width === value?.width && old?.height === value?.height) return previous;
      return { ...current, [layer]: value };
    });
  const ratio = (value: Size | undefined) => value?.height ? value.width / value.height : undefined;
  const aligned = pair === "approved" && sameDepthCanvasRatio(ratio(measured?.background), ratio(measured?.foreground));
  const checkedImages = !!measured?.background && !!measured.foreground;
  const wordmark = text(section.data.wordmark);
  const showcase = section.options?.showcaseComposition === true;
  const wordText = interpolateBrandTokens(wordmark || doc.brand.name, doc.brand);
  const word = wordText.toLocaleUpperCase();
  const wordPosition = section.options?.depthPosition === "high" || section.options?.depthPosition === "low"
    ? section.options.depthPosition : "balanced";
  const overlay = section.options?.heroOverlay === "light" || section.options?.heroOverlay === "strong"
    ? section.options.heroOverlay : "balanced";
  const requestedScale = section.options?.wordScale === "compact" ? 13.5 : section.options?.wordScale === "monumental" ? 19 : 17;
  const wordUnits = Array.from(word).reduce((sum, char) => sum +
    (/\s/u.test(char) ? 0.35 : /[MW@]/u.test(char) ? 0.95 : /[A-Z0-9]/u.test(char) ? 0.72 : 1.05), 0);
  const widthBudget = 89 / Math.max(4, wordUnits);
  const framed = !showcase && section.options?.framedComposition === true;
  const metrics = framed && Array.isArray(section.data.metrics) ? section.data.metrics as ListItemV3[] : [];
  const title = interpolateBrandTokens(text(section.data.heading), doc.brand);
  const body = interpolateBrandTokens(text(section.data.body), doc.brand);
  const eyebrow = interpolateBrandTokens(text(section.data.eyebrow), doc.brand);

  return (
    <section id={section.id}
      data-v3-section-id={section.id} data-v3-section-type={section.type} data-v3-section-variant={section.variant}
      data-v3-role="body" data-v3-depth={aligned ? "layered" : "flat"}
      className={`relative isolate flex min-h-[max(31rem,var(--v3-hero-immersive-min,82svh))] w-full flex-col overflow-hidden bg-[#171918] text-white sm:min-h-[max(35rem,var(--v3-hero-immersive-min-sm,87svh))] [container-type:inline-size] ${showcase ? "v3-depth-showcase" : framed ? "v3-ed-frame v3-depth-framed" : ""}`}
    >
      <div className="absolute inset-0 z-0" data-depth-bg>
        <V3Media disableArtDirection key={background?.url} media={background} fieldKey="media" sizes={MEDIA_SIZES}
          loading="eager" fetchPriority="high" className="h-full w-full"
          onImageSize={pair === "approved" ? (size) => setSize("background", size) : undefined} />
      </div>
      {showcase ? (
        <h1 className="v3-depth-showcase-word" data-v3-field={wordmark ? "wordmark" : "brand.name"}
          style={{ fontFamily: "var(--v3-font-display)" }}>
          <span data-v3-showcase-size={section.options?.wordScale} data-v3-showcase-position={wordPosition}>{wordText || title}</span>
        </h1>
      ) : word ? (
        <div className={`pointer-events-none absolute inset-x-3 z-10 flex justify-center sm:inset-x-7 ${framed ? "v3-depth-word" : ""} ${WORD_TOP[wordPosition]}`} aria-hidden="true">
          <span data-v3-field={wordmark ? "wordmark" : "brand.name"}
            data-v3-hero-arrival={section.options?.showArrival === true && !section.motion ? "" : undefined}
            className="block max-w-full whitespace-nowrap font-semibold leading-[.78] tracking-[-.055em] text-[#fff7eb]"
            style={{ fontFamily: "var(--v3-font-display)", fontSize: `min(${Math.min(requestedScale, widthBudget)}cqw, 18rem)`, "--v3-depth-word-fit": `min(${Math.min(requestedScale, widthBudget)}cqw, 18rem)` } as CSSProperties}
          >{word}</span>
        </div>
      ) : null}
      {pair === "approved" && foreground ? (
        <div className={`pointer-events-none absolute inset-0 z-20 ${aligned ? "" : "opacity-0"}`} data-depth-cutout>
          <V3Media disableArtDirection key={foreground.url} media={{ ...foreground, focalPoint: background?.focalPoint }}
            fieldKey="foreground" sizes={MEDIA_SIZES} loading="eager" className="h-full w-full" decorativeLayer
            onImageSize={(size) => setSize("foreground", size)} />
        </div>
      ) : null}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-30 ${OVERLAY[overlay]} ${showcase ? "v3-depth-showcase-shade" : framed ? "v3-depth-shade" : ""}`} />
      {showcase ? <V3DepthShowcase section={section} context={context} buttonEnv={buttonEnv} badPair={checkedImages && !aligned} /> : (
      <div className={`pointer-events-none relative z-40 mx-auto flex w-full max-w-[var(--v3-content-max)] flex-1 items-end px-5 pb-8 sm:px-8 sm:pb-12 lg:px-12 lg:pb-14 ${framed ? "!px-0 !pb-0 pt-20" : headerMode === "overlay" ? "pt-32" : "pt-20"}`}>
        <div className={`pointer-events-auto min-w-0 w-full ${framed ? "v3-depth-content" : "lg:flex lg:items-end lg:justify-between lg:gap-12"}`}>
          <div className={framed ? "v3-depth-copy" : "min-w-0 max-w-2xl"}>
            {eyebrow && section.options?.showEyebrow !== false ? (
              <p data-v3-field="eyebrow" className="mb-3 text-[.69rem] font-semibold uppercase tracking-[.22em] text-[#f5e4ce]">{eyebrow}</p>
            ) : null}
            <h1 data-v3-field="heading" className="max-w-[18ch] break-words text-[clamp(1.85rem,4.5vw,3.45rem)] font-medium leading-[.98] tracking-[-.04em]"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}>{title}</h1>
            {body ? <p data-v3-field="body" className="mt-3 max-w-[40ch] whitespace-pre-line text-[clamp(.9rem,1.35vw,1.05rem)] leading-[1.6] text-white/90">{body}</p> : null}
            {!interactive && checkedImages && !aligned ? (
              <p role="status" className="mt-3 text-xs text-[#ffe3b9]">Depth is off: export both images from the same uncropped canvas.</p>
            ) : null}
          </div>
          <V3ButtonGroup groupId="actions" env={buttonEnv} className={framed ? "v3-depth-actions" : "mt-5 lg:mt-0"} />
          {framed && <div className="v3-depth-metrics">{metrics.map((metric,index)=><div key={metric.id}><strong data-v3-field={`metrics[${index}].value`}>{text(metric.value)}</strong><p data-v3-field={`metrics[${index}].label`}>{text(metric.label)}</p></div>)}</div>}
        </div>
      </div>
      )}
    </section>
  );
}
