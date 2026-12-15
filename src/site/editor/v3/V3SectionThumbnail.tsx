import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { V3WebsiteRenderer } from "../../v3/V3WebsiteRenderer";
import type { WebsiteDocumentV3 } from "../../v3";
import { createSectionPreviewDocument } from "./sectionPreviewDocument";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

class ThumbnailErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(): void {
    // Isolate per-card preview render errors without disrupting the chooser modal.
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full w-full items-center justify-center p-4 text-xs text-text-muted">
          Preview unavailable
        </div>
      );
    }
    return this.props.children;
  }
}

export function V3SectionThumbnail({
  doc,
  type,
  variant,
}: {
  doc: WebsiteDocumentV3;
  type: string;
  variant: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === "undefined",
  );
  const [hostWidth, setHostWidth] = useState(320);
  const [contentHeight, setContentHeight] = useState(540);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setVisible(entry.isIntersecting);
      },
      { rootMargin: "160px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;
    const updateWidth = () => {
      if (host.clientWidth > 0) setHostWidth(host.clientWidth);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const preview = useMemo(
    () => (visible ? createSectionPreviewDocument(doc, type, variant) : null),
    [doc, type, variant, visible],
  );

  useEffect(() => {
    const content = contentRef.current;
    if (!visible || !preview || !content || typeof ResizeObserver === "undefined") return;
    const updateHeight = () => {
      if (content.offsetHeight > 0) setContentHeight(content.offsetHeight);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(content);
    return () => observer.disconnect();
  }, [visible, preview]);

  const scale = hostWidth / 1200;
  const frameHeight =
    visible && preview
      ? Math.min(220, Math.max(132, Math.round(contentHeight * scale)))
      : 176;

  return (
    <div
      ref={hostRef}
      className="relative w-full overflow-hidden border-b border-border-subtle bg-surface-subtle"
      style={{ height: frameHeight }}
    >
      {!visible ? (
        <div className="h-full w-full bg-surface-muted/80" aria-hidden="true" />
      ) : !preview ? (
        <div className="flex h-full w-full items-center justify-center p-4 text-xs text-text-muted">
          Preview unavailable
        </div>
      ) : (
        <ThumbnailErrorBoundary key={`${type}:${variant}`}>
          <div inert={true} className="pointer-events-none h-full w-full select-none overflow-hidden">
            <div
              ref={contentRef}
              style={{
                width: 1200,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              <V3WebsiteRenderer
                doc={preview}
                pageId={preview.homePageId}
                interactive={false}
                autoHeight
              />
            </div>
          </div>
        </ThumbnailErrorBoundary>
      )}
    </div>
  );
}
