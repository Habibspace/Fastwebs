import { useRef, useState, type PointerEvent } from "react";
import type { GalleryTransitionV3 } from "../interactionPresets";
import { V3Dialog } from "./V3Dialog";
import { V3Media } from "./V3Media";

export type V3LightboxImage = { id: string; media: unknown; title: string; caption: string };

export function V3ImageLightbox({ images, initialId, opener, onClose, transition, motion }: {
  images: readonly V3LightboxImage[];
  initialId: string;
  opener: HTMLElement | null;
  onClose: () => void;
  transition: GalleryTransitionV3;
  motion: boolean;
}) {
  const [activeId, setActiveId] = useState(initialId);
  const [direction, setDirection] = useState<"next" | "previous">("next");
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const index = Math.max(0, images.findIndex(image => image.id === activeId));
  const image = images[index];
  if (!image) return null;
  const more = images.length > 1;
  const move = (delta: number) => {
    if (!more) return;
    setDirection(delta > 0 ? "next" : "previous");
    setActiveId(images[(index + delta + images.length) % images.length].id);
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!more || event.pointerType !== "touch" || !event.isPrimary) return;
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = gesture.current;
    gesture.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  };
  return (
    <V3Dialog label="Image gallery" opener={opener} onClose={onClose} className="v3-lightbox"
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (more && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className="v3-lightbox-inner">
        <header className="v3-lightbox-toolbar">
          <div className="v3-lightbox-title" role="status" aria-live="polite" aria-atomic="true">
            <strong>{image.title || "Photograph"}</strong>
            <span>{index + 1} / {images.length}</span>
          </div>
          <button type="button" data-v3-dialog-close className="v3-dialog-control" onClick={onClose} aria-label="Close image gallery">×</button>
        </header>
        <figure className="v3-lightbox-figure" onPointerDown={onPointerDown} onPointerUp={onPointerUp}
          onPointerCancel={() => { gesture.current = null; }} data-v3-lightbox-slide={motion ? transition : "instant"}
          data-v3-lightbox-direction={direction}>
          <V3Media key={image.id} media={image.media} fitMode="contain" loading="eager"
            sizes="(min-width: 1024px) 900px, 95vw" className="v3-lightbox-media" />
        </figure>
        <div className="v3-lightbox-footer">
          {more && <button type="button" className="v3-dialog-control" aria-label="Previous image" onClick={() => move(-1)}>←</button>}
          <p className="v3-lightbox-caption">{image.caption}</p>
          {more && <button type="button" className="v3-dialog-control" aria-label="Next image" onClick={() => move(1)}>→</button>}
        </div>
      </div>
    </V3Dialog>
  );
}
