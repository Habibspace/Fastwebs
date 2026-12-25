import { useLayoutEffect, useRef } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { MediaAssetV3 } from "../types";
import { V3Button, type V3ButtonEnv } from "./V3Button";
import { V3Media } from "./V3Media";
import { cinematicVideoSource, scrollFilmProgress } from "../cinematicVideo";

type Props = V3SectionRenderProps & { buttonEnv: V3ButtonEnv };

export function V3HeroCinematic({ section, context, buttonEnv }: Props) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const source = cinematicVideoSource(section.data.videoUrl);
  const enabled = Boolean(context.visitorMotion && context.doc.motion !== "off" && section.options?.scrubVideo !== false && source);
  const text = (key: string) => typeof section.data[key] === "string"
    ? interpolateBrandTokens(section.data[key], context.doc.brand) : "";
  const primary = buttonEnv.variant.buttons?.find((slot) => slot.id === "primary");
  const poster = section.data.media as MediaAssetV3 | undefined;
  const centered = section.options?.contentAlign === "center";
  const alignment = centered ? "text-center items-center" : "text-left items-start";
  const videoPosition = poster?.focalPoint
    ? `${Math.round(poster.focalPoint.x * 100)}% ${Math.round(poster.focalPoint.y * 100)}%` : "50% 50%";

  useLayoutEffect(() => {
    const sectionNode = root.current, visual = stage.current, video = film.current;
    if (!enabled || !source || !sectionNode || !visual || !video || typeof IntersectionObserver !== "function") return;
    const media = window.matchMedia("(min-width: 768px) and (pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)");
    const lowData = window.matchMedia("(prefers-reduced-data: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; addEventListener?: (name:string, fn:()=>void)=>void; removeEventListener?: (name:string, fn:()=>void)=>void } }).connection;
    let near = false, listening = false, frame = 0, desired = 0, failed = false;
    const render = () => {
      frame = 0;
      if (!listening || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const bounds = sectionNode.getBoundingClientRect();
      const progress = scrollFilmProgress(bounds.top, bounds.height, visual.offsetHeight);
      sectionNode.style.setProperty("--v3-film-progress", String(progress));
      sectionNode.style.setProperty("--v3-film-opening", String(1 - Math.min(1, progress / .43)));
      sectionNode.style.setProperty("--v3-film-closing", String(Math.max(0, (progress - .55) / .45)));
      desired = Math.max(0, progress * Math.max(0, video.duration - .06));
      if (video.readyState >= 1 && !video.seeking && Math.abs(video.currentTime - desired) > .045) {
        try { video.currentTime = desired; } catch { /* Browsers that cannot seek keep their last available frame. */ }
      }
    };
    const queue = () => { if (listening && !frame) frame = window.requestAnimationFrame(render); };
    const staticMode = () => {
      if (listening) {
        window.removeEventListener("scroll", queue);
        window.removeEventListener("resize", queue);
      }
      listening = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const clear = () => {
      staticMode();
      delete sectionNode.dataset.v3FilmActive;
      delete sectionNode.dataset.v3FilmReady;
      for (const key of ["progress", "opening", "closing"]) sectionNode.style.removeProperty(`--v3-film-${key}`);
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
      }
    };
    const refresh = () => {
      if (!media.matches || lowData.matches || connection?.saveData || failed) { clear(); return; }
      sectionNode.dataset.v3FilmActive = "true";
      if (!near) { staticMode(); return; }
      if (!listening) {
        listening = true;
        window.addEventListener("scroll", queue, { passive: true });
        window.addEventListener("resize", queue, { passive: true });
      }
      if (!video.hasAttribute("src")) video.src = source;
      queue();
    };
    const metadata = () => {
      if (!near || failed || !Number.isFinite(video.duration) || video.duration <= 0) return;
      sectionNode.dataset.v3FilmActive = "true";
      queue();
    };
    const ready = () => {
      if (video.hasAttribute("src") && !failed && media.matches && !lowData.matches && !connection?.saveData) {
        if (!sectionNode.dataset.v3FilmActive) metadata();
        sectionNode.dataset.v3FilmReady = "true";
      }
      queue();
    };
    const failure = () => { if (video.hasAttribute("src")) { failed = true; clear(); } };
    const observer = new IntersectionObserver(([entry]) => {
      near = Boolean(entry?.isIntersecting);
      refresh();
      if (near && video.readyState >= 1) metadata();
    }, { rootMargin: "180px 0px" });
    observer.observe(sectionNode);
    video.addEventListener("loadedmetadata", metadata);
    video.addEventListener("loadeddata", ready);
    video.addEventListener("seeked", ready);
    video.addEventListener("error", failure);
    media.addEventListener("change", refresh);
    lowData.addEventListener("change", refresh);
    connection?.addEventListener?.("change", refresh);
    refresh();
    return () => {
      observer.disconnect();
      video.removeEventListener("loadedmetadata", metadata);
      video.removeEventListener("loadeddata", ready);
      video.removeEventListener("seeked", ready);
      video.removeEventListener("error", failure);
      media.removeEventListener("change", refresh);
      lowData.removeEventListener("change", refresh);
      connection?.removeEventListener?.("change", refresh);
      clear();
    };
  }, [enabled, source]);

  return <section ref={root} id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
    data-v3-section-variant={section.variant} data-v3-role="body" className="v3-film relative isolate bg-[#0c1014] text-[#f2f0eb]" data-v3-film-composition={centered ? "centered" : undefined}>
    <div ref={stage} className="v3-film-stage relative isolate flex overflow-hidden">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <V3Media media={poster} fieldKey="media" className="h-full w-full" sizes="100vw" loading="eager" fetchPriority="high" decorativeLayer />
        {enabled && <video ref={film} className="v3-film-video absolute inset-0 h-full w-full object-cover" preload="metadata"
          muted playsInline tabIndex={-1} aria-hidden="true" style={{ objectPosition: videoPosition }} />}
      </div>
      <div className="v3-film-shade pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className={`v3-film-content relative z-10 mx-auto flex w-full max-w-[var(--v3-content-max)] flex-col justify-end px-6 pb-8 pt-28 sm:px-10 lg:px-16 lg:pb-10 ${alignment}`}>
        <div className="v3-film-opening">
          {!centered && text("eyebrow") && <p data-v3-field="eyebrow" className="mb-5 text-[.67rem] font-semibold uppercase tracking-[.23em] text-white/85">{text("eyebrow")}</p>}
          <h1 data-v3-field="heading" className="v3-film-heading max-w-[13ch] whitespace-pre-line font-medium leading-[.93] tracking-[-.055em] [overflow-wrap:anywhere] [text-wrap:balance]">{text("heading")}</h1>
          {!centered && text("body") && <p data-v3-field="body" className="mt-5 max-w-[42ch] text-[clamp(.94rem,1.35vw,1.15rem)] leading-relaxed text-white/90">{text("body")}</p>}
        </div>
        {text("closingTagline") && <p data-v3-field="closingTagline" className="v3-film-closing mt-5 max-w-[24ch] text-lg leading-tight [text-wrap:balance]">{text("closingTagline")}</p>}
        <div className="v3-film-actions relative mt-7 flex w-full flex-wrap items-end justify-between gap-4">
          {!centered && primary && <V3Button slot={primary} env={buttonEnv} className="!whitespace-normal" />}
          {section.options?.showProgress !== false && <span aria-hidden="true" className="v3-film-indicator shrink-0 text-[.66rem] font-semibold uppercase tracking-[.19em] text-white/85">{centered ? "Scroll" : "Scroll to explore"} <span className="ml-2">↓</span></span>}
        </div>
      </div>
      {section.options?.showProgress !== false && <div aria-hidden="true" className="v3-film-track pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2px] bg-white/85" />}
    </div>
  </section>;
}
