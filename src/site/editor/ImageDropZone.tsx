// Reusable drag-and-drop and click-to-browse image picker shared across V2 and V3 editors.
// Pure React + Tailwind CSS (supports both light Customer Editor and dark Section Studio).

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { safeImageUrl } from "../urls";
import {
  ACCEPTED_IMAGE_MIME_TYPES,
  isDataImageUrl,
  readImageFileAsDataUrl,
} from "./imageUpload";

export type ImageDropAppearance = "editor" | "studio";

interface ImageDropZoneProps {
  currentUrl: string;
  fieldLabel: string;
  appearance?: ImageDropAppearance;
  allowClear?: boolean;
  onSelectImage: (dataUrl: string, suggestedAlt: string) => void;
  onClear?: () => void;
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
    errorText: "mt-1.5 text-[10px] leading-4 text-red-300",
  },
};

export function ImageDropZone({
  currentUrl,
  fieldLabel,
  appearance = "editor",
  allowClear = false,
  onSelectImage,
  onClear,
}: ImageDropZoneProps) {
  const styles = APPEARANCE_STYLES[appearance];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [seenUrl, setSeenUrl] = useState(currentUrl);
  const [lastUpload, setLastUpload] = useState<{ dataUrl: string; fileName: string } | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thumbFailedUrl, setThumbFailedUrl] = useState<string | null>(null);

  if (currentUrl !== seenUrl) {
    setSeenUrl(currentUrl);
    setError(null);
    setThumbFailedUrl(null);
    setUploadedName(lastUpload && lastUpload.dataUrl === currentUrl ? lastUpload.fileName : null);
  }

  const safePreview = safeImageUrl(currentUrl);
  const isUploadedData = isDataImageUrl(currentUrl);
  const showThumbnail = Boolean(safePreview) && thumbFailedUrl !== safePreview;

  const processFile = async (file: File | undefined) => {
    if (!file || busy) return;
    setError(null);
    setBusy(true);
    const result = await readImageFileAsDataUrl(file);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setLastUpload({ dataUrl: result.dataUrl, fileName: result.fileName });
    setSeenUrl(result.dataUrl);
    setThumbFailedUrl(null);
    setUploadedName(result.fileName);
    onSelectImage(result.dataUrl, result.suggestedAlt);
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
    ? "Preparing image…"
    : dragging
      ? "Drop image to apply"
      : isUploadedData
        ? uploadedName || "Uploaded image"
        : "Drop image here, or browse";

  const secondaryLabel = busy
    ? "Optimizing size for fast preview"
    : isUploadedData
      ? "Drop a new file or click to replace"
      : "PNG, JPG, WebP, or GIF";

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
        aria-label={`Drop or browse image for ${fieldLabel}`}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed px-2.5 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
          dragging ? styles.dragging : styles.idle
        }`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md ${styles.thumbBox}`}
        >
          {showThumbnail ? (
            <img
              src={safePreview}
              alt=""
              onError={() => setThumbFailedUrl(safePreview)}
              className="h-full w-full object-cover"
            />
          ) : (
            <svg
              className={`h-4 w-4 ${styles.iconColor}`}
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

        {isUploadedData && allowClear && onClear ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setUploadedName(null);
              setError(null);
              onClear();
            }}
            className={`shrink-0 ${styles.clearBtn}`}
          >
            Clear
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className={styles.errorText}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
