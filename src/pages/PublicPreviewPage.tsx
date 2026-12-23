// /preview/:templateId[/:page]?name=…  The page a client opens from a shared concept link.
//
// Builds the template in memory from the on-demand V3 blueprint and applies the brand details
// carried in the URL query string. Renders a subtle disclaimer below the website footer.

import { preferredScrollBehavior } from "../site/scrollBehavior";
import { lazy, Suspense, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { HostedPreviewSkeleton } from "@/components/LoadingSkeletons";
import { Primitives_Button } from "@/ui";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, type BrandValues } from "@/site/personalize";
import { previewPath } from "@/site/share";
import { useVisitorTheme } from "@/site/useVisitorTheme";
import { visitorScope } from "@/site/visitorTheme";
import {
  applyBrandValuesToV3Document,
  createV3TemplateCopyDocument,
  resolveV3DesignVars,
  type ResolvedV3Destination,
  type WebsiteDocumentV3,
} from "@/site/v3";
import { useTemplateBlueprint } from "@/templates/useTemplateBlueprint";
import { PreviewFooterNotice } from "./PreviewFooterNotice";

const LazyV3WebsiteRenderer = lazy(() =>
  import("@/site/v3/V3WebsiteRenderer").then((m) => ({ default: m.V3WebsiteRenderer })),
);

function resolveV3PageId(doc: WebsiteDocumentV3, pageParam: string | undefined): string {
  if (!pageParam) return doc.homePageId;
  const lower = pageParam.toLowerCase();
  const normalized = lower.replace(/^\/+/, "");
  const match = doc.pages.find(
    (p) => p.id.toLowerCase() === lower || p.slug.replace(/^\/+/, "").toLowerCase() === normalized,
  );
  return match?.id ?? doc.homePageId;
}

function Unavailable() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">This preview isn&#39;t available</span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">
        The link may be incomplete or out of date. Ask the person who sent it for a new one.
      </span>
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

function PreviewLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center"
    >
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">
        Could not load this preview
      </span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">
        {message}
      </span>
      <div className="flex items-center gap-3">
        <Primitives_Button variant="primary" size="small" onClick={onRetry}>
          Try again
        </Primitives_Button>
        <Link to="/" className="text-web-small font-web-small text-text-link hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}

export default function PublicPreviewPage() {
  const { templateId = "", page } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const blueprintState = useTemplateBlueprint(templateId);
  const v3Entry = blueprintState.status === "ready" ? blueprintState.entry : undefined;

  const brandName = normalizeBrandName(params.get(BRAND_NAME_PARAM));
  const brand: BrandValues = { name: brandName, ...brandDetailsFromParams(params) };
  const brandKey = JSON.stringify(brand);

  const docV3 = useMemo(
    () =>
      v3Entry
        ? applyBrandValuesToV3Document(
            createV3TemplateCopyDocument(v3Entry.blueprint),
            JSON.parse(brandKey) as BrandValues,
          )
        : null,
    [v3Entry, brandKey],
  );

  const visitor = useVisitorTheme(docV3 ? visitorScope(templateId, brandName) : null);

  useEffect(() => {
    const previous = document.title;
    document.title = brandName ? `${brandName} · Website concept` : "Website concept";
    return () => {
      document.title = previous;
    };
  }, [brandName]);

  useEffect(() => {
    const section = location.hash.replace("#", "");
    if (!section) return;
    const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(section) : section;
    document
      .querySelector<HTMLElement>(`[data-v3-section-id="${escaped}"]`)
      ?.scrollIntoView({ behavior: "auto" });
  }, [location.hash, page, docV3]);

  if (blueprintState.status === "loading") {
    return <HostedPreviewSkeleton />;
  }

  if (blueprintState.status === "error") {
    return <PreviewLoadError message={blueprintState.message} onRetry={() => window.location.reload()} />;
  }

  if (!docV3) return <Unavailable />;

  const activePageId = resolveV3PageId(docV3, page);
  const currentTheme = visitor.theme ?? docV3.design.theme;
  const renderedV3 =
    currentTheme !== docV3.design.theme
      ? { ...docV3, design: { ...docV3.design, theme: currentTheme } }
      : docV3;

  const handleV3Navigate = (dest: ResolvedV3Destination) => {
    if (dest.kind === "page") {
      const targetPage = dest.pageId === docV3.homePageId ? undefined : dest.pageId;
      navigate(previewPath(docV3.provenance.blueprintId, brand, targetPage));
    } else if (dest.kind === "section") {
      if (dest.pageId === activePageId) {
        const escaped =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(dest.sectionId)
            : dest.sectionId;
        document
          .querySelector<HTMLElement>(`[data-v3-section-id="${escaped}"]`)
          ?.scrollIntoView({ behavior: preferredScrollBehavior(docV3.motion === "off") });
      } else {
        const targetPage = dest.pageId === docV3.homePageId ? undefined : dest.pageId;
        navigate(`${previewPath(docV3.provenance.blueprintId, brand, targetPage)}#${dest.sectionId}`);
      }
    }
  };

  const v3Design = resolveV3DesignVars(renderedV3.design);

  return (
    <div
      className="flex min-h-screen w-full flex-col"
      style={{ backgroundColor: v3Design.vars["--v3-bg"] }}
    >
      <Suspense fallback={<HostedPreviewSkeleton />}>
        <LazyV3WebsiteRenderer
          doc={renderedV3}
          pageId={activePageId}
          interactive
          visitorEntrances
          onNavigate={handleV3Navigate}
        />
      </Suspense>
      <PreviewFooterNotice doc={renderedV3} />
    </div>
  );
}
