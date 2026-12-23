// /draft#fw1.…  A draft snapshot a freelancer shared: the website as it was saved when the link was made.
//
// The whole website is in the address (after "#", which browsers never send to a server). Nothing is read from this
// browser's storage, so the page shows the same thing on any computer. The snapshot is checked strictly before rendering;
// a damaged, tampered, newer, or unsupported historical link shows a clear notice instead.

import { preferredScrollBehavior } from "../site/scrollBehavior";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { HostedPreviewSkeleton } from "@/components/LoadingSkeletons";
import { openSnapshot } from "@/site/snapshot";
import { useVisitorTheme } from "@/site/useVisitorTheme";
import { websiteScope } from "@/site/visitorTheme";
import { resolveV3DesignVars, type WebsiteDocumentV3 } from "@/site/v3";
import { PreviewFooterNotice } from "./PreviewFooterNotice";

const LazyV3WebsiteRenderer = lazy(() =>
  import("@/site/v3/V3WebsiteRenderer").then((m) => ({ default: m.V3WebsiteRenderer })),
);

type View =
  | { kind: "loading" }
  | { kind: "ready"; doc: WebsiteDocumentV3 }
  | { kind: "error"; reason: string; compatibility?: boolean; details?: string[] };

function readHash(): string {
  return window.location.hash;
}

export default function DraftPreviewPage() {
  const [hash, setHash] = useState(readHash);
  const [view, setView] = useState<View>({ kind: "loading" });
  const [v3Nav, setV3Nav] = useState<{ forDoc: WebsiteDocumentV3; pageId: string } | null>(null);
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setHash(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    let live = true;
    openSnapshot(hash).then((result) => {
      if (!live) return;
      setView(
        result.ok
          ? { kind: "ready", doc: result.doc }
          : {
              kind: "error",
              reason: result.reason,
              compatibility: result.unsupportedLegacy,
              details: result.limitations,
            },
      );
    });
    return () => {
      live = false;
    };
  }, [hash]);

  const doc = view.kind === "ready" ? view.doc : null;
  const visitor = useVisitorTheme(doc ? websiteScope(doc.websiteId) : null);

  const activeV3PageId = doc
    ? v3Nav && v3Nav.forDoc === doc && doc.pages.some((p) => p.id === v3Nav.pageId)
      ? v3Nav.pageId
      : doc.homePageId
    : "";

  useEffect(() => {
    if (!doc) return;
    const previous = document.title;
    const name = doc.brand.name.trim();
    document.title = name ? `${name} · Draft preview` : "Draft preview";
    return () => {
      document.title = previous;
    };
  }, [doc]);

  useEffect(() => {
    if (!pendingSectionId) return;
    const raf = requestAnimationFrame(() => {
      const escaped =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(pendingSectionId)
          : pendingSectionId;
      document
        .querySelector<HTMLElement>(`[data-v3-section-id="${escaped}"]`)
        ?.scrollIntoView({ behavior: preferredScrollBehavior(doc?.motion === "off") });
      setPendingSectionId(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [activeV3PageId, pendingSectionId, doc?.motion]);

  if (view.kind === "error") {
    return (
      <Unavailable
        reason={view.reason}
        compatibility={view.compatibility}
        details={view.details}
      />
    );
  }
  if (view.kind === "loading" || !doc) {
    return <HostedPreviewSkeleton />;
  }

  const currentTheme = visitor.theme ?? doc.design.theme;
  const renderedV3 =
    currentTheme !== doc.design.theme
      ? { ...doc, design: { ...doc.design, theme: currentTheme } }
      : doc;
  const v3Design = resolveV3DesignVars(renderedV3.design);

  return (
    <div
      className="flex min-h-screen w-full flex-col"
      style={{ backgroundColor: v3Design.vars["--v3-bg"] }}
    >
      <Suspense fallback={<HostedPreviewSkeleton />}>
        <LazyV3WebsiteRenderer
          doc={renderedV3}
          pageId={activeV3PageId}
          interactive
          visitorEntrances
          onNavigatePage={(nextPageId, sectionId) => {
            setV3Nav({ forDoc: doc, pageId: nextPageId });
            if (sectionId) setPendingSectionId(sectionId);
          }}
        />
      </Suspense>
      <PreviewFooterNotice doc={renderedV3} />
    </div>
  );
}

function Unavailable({
  reason,
  compatibility,
  details,
}: {
  reason: string;
  compatibility?: boolean;
  details?: string[];
}) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">
        {compatibility ? "Earlier draft preview not supported" : "This draft can't be opened"}
      </span>
      <span className="max-w-[480px] text-web-body font-web-body text-text-secondary">{reason}</span>
      {compatibility && details && details.length > 0 ? (
        <ul className="max-w-[480px] list-disc pl-5 text-left text-web-small font-web-small text-text-muted">
          {details.slice(0, 4).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      <Link
        to="/"
        aria-label="Fastwebs"
        className="mt-2 inline-flex items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <BrandLogo variant="full" tone="auto" size="sm" alt="" />
      </Link>
    </div>
  );
}
