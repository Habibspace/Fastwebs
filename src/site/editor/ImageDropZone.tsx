// Reusable drag-and-drop and click-to-browse image picker shared across V3 editors.
// Uploads to private Supabase Storage (`website-media`) when websiteId is supplied,
// preserves prior media on failure with one-click retry, and isolates stale uploads across sites/fields/accounts.

import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { safeImageUrl } from "../urls";
import { useResolvedCloudMediaUrl, useV3CloudMediaResolver } from "../v3/components/useV3Media";
import { isCloudMediaUrl } from "../v3/mediaRef";
import {
  ACCEPTED_IMAGE_MIME_TYPES,
  isDataImageUrl,
  readImageFileAsDataUrl,
} from "./imageUpload";

export type ImageDropAppearance = "editor" | "studio";

export type CloudUploadHandler = (params: {
  websiteId: string;
  file: File;
}) => Promise<
  | { ok: true; mediaUrl: string; signedUrl: string | null; suggestedAlt: string; fileName: string }
  | { ok: false; error: string }
>;

interface ImageDropZoneProps {
  currentUrl: string;
  fieldLabel: string;
  websiteId?: string;
  appearance?: ImageDropAppearance;
  allowClear?: boolean;
  onUploadFile?: CloudUploadHandler;
  onSelectImage: (mediaUrl: string, suggestedAlt: string) => void;
  onClear?: () => void;
  onBusyChange?: (busy: boolean) => void;
}

const APPEARANCE_STYLES: Record<
  ImageDropAppearance,
  {
    idle: string;
    dragging: string;
    thumbBox: string;
    iconColor: string;
    primaryText: string;
    secondaryText: string;
    clearBtn: string;
    retryBtn: string;
    errorText: string;
  }
> = {
  editor: {
    idle: "border-neutral-300 bg-surface-page/80 hover:border-neutral-400 hover:bg-surface-page",
    dragging: "border-neutral-900 bg-surface-subtle ring-2 ring-focus-ring/25",
    thumbBox: "border border-solid border-border-subtle bg-surface-subtle",
    iconColor: "text-text-muted",
    primaryText: "text-text-primary",
    secondaryText: "text-text-muted",
    clearBtn:
      "rounded px-1.5 py-0.5 text-[11px] font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary",
    retryBtn:
      "shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-error-700 underline underline-offset-2 hover:bg-error-50",
    errorText: "mt-1.5 text-[11px] leading-4 text-error-700",
  },
  studio: {
    idle: "border-white/20 bg-[#111110] hover:border-white/35 hover:bg-[#161614]",
    dragging: "border-[#d9865b] bg-[#d9865b]/12",
    thumbBox: "border border-white/15 bg-[#1a1a18]",
    iconColor: "text-white/55",
    primaryText: "text-[#eceae4]",
    secondaryText: "text-white/50",
    clearBtn:
      "rounded px-1.5 py-0.5 text-[11px] text-white/60 transition-colors hover:bg-white/10 hover:text-white",
    retryBtn:
      "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium text-red-200 underline underline-offset-2 hover:bg-white/10",
    errorText: "mt-1.5 text-[10px] leading-4 text-red-300",
  },
};

export function ImageDropZone({
  currentUrl,
  fieldLabel,
  websiteId,
  appearance = "editor",
  allowClear = false,
  onUploadFile,
  onSelectImage,
  onClear,
  onBusyChange,
}: ImageDropZoneProps) {
  const styles = APPEARANCE_STYLES[appearance];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const mountedRef = useRef(true);
  const uploadSeqRef = useRef(0);
  const latestContextRef = useRef({ websiteId, fieldLabel, currentUrl });

  useEffect(() => {
    latestContextRef.current = { websiteId, fieldLabel, currentUrl };
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const cloudResolver = useV3CloudMediaResolver();
  const isCloud = isCloudMediaUrl(currentUrl);
  const cloudPreview = useResolvedCloudMediaUrl(isCloud ? currentUrl : undefined);

  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  const [seenKey, setSeenKey] = useState(`${websiteId ?? ""}:${currentUrl}`);
  const [lastUpload, setLastUpload] = useState<{ mediaUrl: string; fileName: string } | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [thumbFailedUrl, setThumbFailedUrl] = useState<string | null>(null);
  const [retriedThumbUrl, setRetriedThumbUrl] = useState<string | null>(null);

  const currentSeenKey = `${websiteId ?? ""}:${currentUrl}`;
  if (currentSeenKey !== seenKey) {
    setSeenKey(currentSeenKey);
    setError(null);
    setFailedFile(null);
    setThumbFailedUrl(null);
    setRetriedThumbUrl(null);
    setUploadedName(lastUpload && lastUpload.mediaUrl === currentUrl ? lastUpload.fileName : null);
  }

  const safePreview = isCloud ? cloudPreview.resolvedUrl : safeImageUrl(currentUrl);
  const isUploadedAsset = isDataImageUrl(currentUrl) || isCloud;
  const showThumbnail = Boolean(safePreview) && thumbFailedUrl !== safePreview;
  const cloudUploadHandler = onUploadFile ?? cloudResolver?.uploadWebsiteImage;
  const usesCloudStorage = Boolean(websiteId || onUploadFile);

  const processFile = async (file: File | undefined) => {
    if (!file || busy) return;

    const mySeq = ++uploadSeqRef.current;
    const startWebsiteId = websiteId;
    const startFieldLabel = fieldLabel;

    setError(null);
    setFailedFile(null);
    setBusy(true);

    try {
      if (usesCloudStorage) {
        if (!startWebsiteId || !cloudUploadHandler) {
          if (!mountedRef.current || uploadSeqRef.current !== mySeq) return;
          setFailedFile(file);
          setError("Cloud media storage requires an active signed-in session.");
          return;
        }
        const result = await cloudUploadHandler({ websiteId: startWebsiteId, file });
        if (
          !mountedRef.current ||
          uploadSeqRef.current !== mySeq ||
          latestContextRef.current.websiteId !== startWebsiteId ||
          latestContextRef.current.fieldLabel !== startFieldLabel
        ) {
          return;
        }
        if (!result.ok) {
          setFailedFile(file);
          setError(result.error);
          return;
        }
        setLastUpload({ mediaUrl: result.mediaUrl, fileName: result.fileName });
        setSeenKey(`${startWebsiteId}:${result.mediaUrl}`);
        setThumbFailedUrl(null);
        setRetriedThumbUrl(null);
        setUploadedName(result.fileName);
        onSelectImage(result.mediaUrl, result.suggestedAlt);
        return;
      }

      const result = await readImageFileAsDataUrl(file);
      if (
        !mountedRef.current ||
        uploadSeqRef.current !== mySeq ||
        latestContextRef.current.websiteId !== startWebsiteId ||
        latestContextRef.current.fieldLabel !== startFieldLabel
      ) {
        return;
      }
      if (!result.ok) {
        setFailedFile(file);
        setError(result.error);
        return;
      }
      setLastUpload({ mediaUrl: result.dataUrl, fileName: result.fileName });
      setSeenKey(`${startWebsiteId ?? ""}:${result.dataUrl}`);
      setThumbFailedUrl(null);
      setRetriedThumbUrl(null);
      setUploadedName(result.fileName);
      onSelectImage(result.dataUrl, result.suggestedAlt);
    } finally {
      if (mountedRef.current && uploadSeqRef.current === mySeq) {
        setBusy(false);
      }
    }
  };

  const openPicker = () => {
    if (busy) return;
    inputRef.current?.click();
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "copy";
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    void processFile(file);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  };

  const primaryLabel = busy
    ? usesCloudStorage
      ? "Uploading image…"
      : "Preparing image…"
    : dragging
      ? "Drop image to apply"
      : isUploadedAsset
        ? uploadedName || "Uploaded image"
        : "Drop image here, or browse";

  const secondaryLabel = busy
    ? usesCloudStorage
      ? "Optimizing & saving securely"
      : "Optimizing size for fast preview"
    : isUploadedAsset
      ? "Drop a new file or click to replace"
      : "PNG, JPG, WebP, or GIF (max 5 MB)";

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_MIME_TYPES.join(",")}
        aria-label={`Upload ${fieldLabel}`}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void processFile(file);
        }}
      />
      <div
        role="button"
        tabIndex={0}
        aria-busy={busy}
        aria-label={`Drop or browse image for ${fieldLabel}`}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed px-2.5 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
          busy ? "opacity-75" : ""
        } ${dragging ? styles.dragging : styles.idle}`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md ${styles.thumbBox}`}
        >
          {showThumbnail ? (
            <img
              src={safePreview}
              alt=""
              onError={() => {
                if (isCloud && retriedThumbUrl !== safePreview) {
                  setRetriedThumbUrl(safePreview);
                  cloudPreview.refresh();
                  return;
                }
                setThumbFailedUrl(safePreview);
              }}
              className="h-full w-full object-cover"
            />
          ) : (
            <svg
              className={`h-4 w-4 ${cloudPreview.loading ? "animate-pulse" : ""} ${styles.iconColor}`}
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M10 13V4.5" />
              <path d="M6.5 8 10 4.5 13.5 8" />
              <path d="M4 13.5v1.25A1.75 1.75 0 0 0 5.75 16.5h8.5A1.75 1.75 0 0 0 16 14.75V13.5" />
            </svg>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className={`truncate text-[12px] leading-4 font-medium ${styles.primaryText}`}>
            {primaryLabel}
          </p>
          <p className={`mt-0.5 truncate text-[11px] leading-3.5 ${styles.secondaryText}`}>
            {secondaryLabel}
          </p>
        </div>

        {isUploadedAsset && allowClear && onClear && !busy ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              uploadSeqRef.current += 1;
              setUploadedName(null);
              setError(null);
              setFailedFile(null);
              onClear();
            }}
            className={`shrink-0 ${styles.clearBtn}`}
          >
            Clear
          </button>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className={`flex items-start justify-between gap-2 ${styles.errorText}`}>
          <p className="min-w-0 flex-1">{error}</p>
          {failedFile && !busy ? (
            <button
              type="button"
              onClick={() => void processFile(failedFile)}
              className={styles.retryBtn}
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
