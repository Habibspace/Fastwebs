import { useEffect, useRef, useState } from "react";
import { safeImageUrl } from "../../urls";
import {
  MAX_TEXT_LENGTH_V3,
  type FocalPointV3,
  type MediaAssetV3,
  type WebsiteDocumentV3,
} from "../../v3";
import { useResolvedCloudMediaUrl } from "../../v3/components/useV3Media";
import { isCloudMediaUrl } from "../../v3/mediaRef";
import {
  focalFromPoint,
  normalizeMediaAsset,
  resolveMediaSlotPreviewAspect,
  type InlineMediaTarget,
} from "../../v3/preview/inlineMedia";
import { parseMediaAssetV3 } from "../../v3/validate";
import { isDataImageUrl } from "../imageUpload";
import { ImageDropZone } from "../ImageDropZone";

export type ContextualMediaDialogMode = "replace" | "adjust" | "alt";

export interface V3ContextualMediaDialogProps {
  mode: ContextualMediaDialogMode;
  doc: WebsiteDocumentV3;
  target: InlineMediaTarget;
  onClose: () => void;
  onApply: (next: MediaAssetV3) => void;
}

const DIALOG_TITLES: Record<ContextualMediaDialogMode, string> = {
  replace: "Replace image",
  adjust: "Adjust framing",
  alt: "Edit alt text",
};

export function V3ContextualMediaDialog({
  mode,
  doc,
  target,
  onClose,
  onApply,
}: V3ContextualMediaDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingPointerRef = useRef<number | null>(null);

  const [draft, setDraft] = useState<MediaAssetV3>(() => ({
    url: target.value.url,
    alt: target.value.alt,
    focalPoint: target.value.focalPoint ?? { x: 0.5, y: 0.5 },
  }));
  const [urlInput, setUrlInput] = useState<string>(() =>
    isDataImageUrl(target.value.url) || isCloudMediaUrl(target.value.url)
      ? ""
      : target.value.url,
  );
  const [urlError, setUrlError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const isCloud = isCloudMediaUrl(draft.url);
  const cloudPreview = useResolvedCloudMediaUrl(isCloud ? draft.url : undefined);
  const previewSrc = isCloud ? cloudPreview.resolvedUrl : safeImageUrl(draft.url);
  const fp: FocalPointV3 = draft.focalPoint ?? { x: 0.5, y: 0.5 };
  const slotAspect = resolveMediaSlotPreviewAspect(doc, target);

  const handleUrlInputChange = (raw: string) => {
    setUrlInput(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      setUrlError("Enter an image URL or upload an image file.");
      return;
    }
    const check = parseMediaAssetV3(
      { url: trimmed, alt: draft.alt, focalPoint: fp },
      true,
      target.label,
    );
    if (!check.ok) {
      setUrlError("Enter a valid image URL (https://, /path, or image file).");
      return;
    }
    setUrlError(null);
    setDraft((prev) => ({ ...prev, url: check.value.url }));
  };

  const updateFocalFromPointer = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const nextFp = focalFromPoint(clientX, clientY, stage.getBoundingClientRect());
    setDraft((prev) => ({ ...prev, focalPoint: nextFp }));
  };

  const endPointerDrag = (targetEl: HTMLDivElement, pointerId: number) => {
    if (draggingPointerRef.current !== pointerId) return;
    draggingPointerRef.current = null;
    if (targetEl.hasPointerCapture(pointerId)) {
      targetEl.releasePointerCapture(pointerId);
    }
  };

  const canApply =
    !uploading &&
    !urlError &&
    parseMediaAssetV3(draft, true, target.label).ok;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="v3-media-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-auto w-[min(560px,94vw)] max-h-[90dvh] overflow-hidden rounded-2xl border border-solid border-border-subtle bg-surface-page p-0 text-text-primary shadow-2xl backdrop:bg-black/50"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!canApply) return;
          onApply(normalizeMediaAsset(draft));
        }}
        className="flex max-h-[90dvh] flex-col"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-5 py-3.5">
          <div className="min-w-0">
            <h2 id="v3-media-dialog-title" className="text-base font-semibold text-text-primary">
              {DIALOG_TITLES[mode]}
            </h2>
            <p className="truncate text-xs text-text-muted">{target.label}</p>
          </div>
          <button
            type="button"
            aria-label="Close image dialog"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {mode === "replace" ? (
            <>
              <ImageDropZone
                currentUrl={draft.url}
                websiteId={doc.websiteId}
                fieldLabel={target.label}
                appearance="editor"
                allowClear={false}
                onBusyChange={setUploading}
                onSelectImage={(mediaUrl, suggestedAlt) => {
                  setUrlError(null);
                  setUrlInput(
                    isDataImageUrl(mediaUrl) || isCloudMediaUrl(mediaUrl)
                      ? ""
                      : mediaUrl,
                  );
                  setDraft((prev) => ({
                    ...prev,
                    url: mediaUrl,
                    alt: prev.alt.trim() ? prev.alt : suggestedAlt,
                  }));
                }}
              />

              <div>
                <label
                  htmlFor="v3-media-url-input"
                  className="mb-1 block text-xs font-medium text-text-secondary"
                >
                  Or paste image URL
                </label>
                <input
                  id="v3-media-url-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => handleUrlInputChange(e.target.value)}
                  placeholder="https://… or /images/photo.jpg"
                  className="h-9 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-focus-ring focus:outline-none"
                />
                {urlError ? (
                  <p role="alert" className="mt-1 text-xs text-error-600 dark:text-error-400">
                    {urlError}
                  </p>
                ) : null}
              </div>

              {previewSrc ? (
                <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle p-2">
                  <img
                    src={previewSrc}
                    alt={draft.alt || target.label}
                    className="mx-auto max-h-48 rounded-lg object-contain"
                  />
                </div>
              ) : null}
            </>
          ) : null}

          {mode === "adjust" ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span>Click or drag on the full image to set the focal point.</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        focalPoint: { x: 0.5, y: 0.5 },
                      }))
                    }
                    className="font-medium text-text-link hover:underline"
                  >
                    Reset center
                  </button>
                </div>

                <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-border-subtle bg-surface-muted p-3">
                  {previewSrc ? (
                    <div
                      ref={stageRef}
                      role="slider"
                      tabIndex={0}
                      aria-label="Image focal point picker"
                      aria-valuetext={`${Math.round(fp.x * 100)}% horizontal, ${Math.round(fp.y * 100)}% vertical`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        draggingPointerRef.current = e.pointerId;
                        updateFocalFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerMove={(e) => {
                        if (draggingPointerRef.current !== e.pointerId) return;
                        updateFocalFromPointer(e.clientX, e.clientY);
                      }}
                      onPointerUp={(e) => endPointerDrag(e.currentTarget, e.pointerId)}
                      onPointerCancel={(e) => endPointerDrag(e.currentTarget, e.pointerId)}
                      onLostPointerCapture={(e) => endPointerDrag(e.currentTarget, e.pointerId)}
                      onKeyDown={(e) => {
                        const step = e.shiftKey ? 0.1 : 0.02;
                        if (e.key === "ArrowLeft") {
                          e.preventDefault();
                          setDraft((p) => ({
                            ...p,
                            focalPoint: { x: Math.max(0, fp.x - step), y: fp.y },
                          }));
                        } else if (e.key === "ArrowRight") {
                          e.preventDefault();
                          setDraft((p) => ({
                            ...p,
                            focalPoint: { x: Math.min(1, fp.x + step), y: fp.y },
                          }));
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setDraft((p) => ({
                            ...p,
                            focalPoint: { x: fp.x, y: Math.max(0, fp.y - step) },
                          }));
                        } else if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setDraft((p) => ({
                            ...p,
                            focalPoint: { x: fp.x, y: Math.min(1, fp.y + step) },
                          }));
                        }
                      }}
                      className="relative inline-block cursor-crosshair touch-none select-none overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                      <img
                        src={previewSrc}
                        alt={draft.alt || target.label}
                        draggable={false}
                        className="block max-h-[260px] max-w-full select-none object-contain"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600/85 shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
                        style={{
                          left: `${fp.x * 100}%`,
                          top: `${fp.y * 100}%`,
                        }}
                      />
                    </div>
                  ) : (
                    <span className="text-xs text-text-muted">
                      {cloudPreview.loading ? "Loading image…" : "No image available to adjust."}
                    </span>
                  )}
                </div>
              </div>

              {previewSrc ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <span className="font-medium">Slot frame preview ({slotAspect.label})</span>
                    {slotAspect.adaptive ? (
                      <span className="text-[11px] text-text-muted">
                        Section framing adapts across screen sizes
                      </span>
                    ) : null}
                  </div>
                  <div className="flex justify-center rounded-xl border border-border-subtle bg-surface-subtle p-3">
                    <div
                      className="w-44 overflow-hidden rounded-md border border-border-subtle bg-surface-muted"
                      style={{ aspectRatio: String(slotAspect.ratio) }}
                    >
                      <img
                        src={previewSrc}
                        alt=""
                        draggable={false}
                        style={{
                          objectPosition: `${fp.x * 100}% ${fp.y * 100}%`,
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 flex items-center justify-between text-xs text-text-secondary">
                    <span>Horizontal</span>
                    <span className="tabular-nums">{Math.round(fp.x * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    aria-label="Horizontal focal position"
                    min={0}
                    max={1}
                    step={0.01}
                    value={fp.x}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        focalPoint: { x: Number(e.target.value), y: fp.y },
                      }))
                    }
                    className="w-full accent-blue-600"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 flex items-center justify-between text-xs text-text-secondary">
                    <span>Vertical</span>
                    <span className="tabular-nums">{Math.round(fp.y * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    aria-label="Vertical focal position"
                    min={0}
                    max={1}
                    step={0.01}
                    value={fp.y}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        focalPoint: { x: fp.x, y: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-brand-600"
                  />
                </label>
              </div>
            </>
          ) : null}

          {mode === "alt" ? (
            <div>
              <label
                htmlFor="v3-media-alt-input"
                className="mb-1.5 block text-xs font-medium text-text-secondary"
              >
                Alt text description
              </label>
              <input
                id="v3-media-alt-input"
                type="text"
                autoFocus
                maxLength={MAX_TEXT_LENGTH_V3}
                value={draft.alt}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, alt: e.target.value }))
                }
                placeholder="Describe what appears in this image for screen readers"
                className="h-9 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-focus-ring focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-text-muted">
                Helpful alt text improves accessibility and search visibility. Leave empty if decorative.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border-subtle px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-solid border-border-strong bg-surface-page px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canApply}
            className="h-9 rounded-lg bg-action-primary px-4 text-sm font-medium text-text-on-brand transition-colors hover:bg-action-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {uploading ? "Uploading…" : "Apply"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
