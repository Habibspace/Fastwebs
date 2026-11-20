// Entry routes that resolve to a canonical /editor/:websiteId.
//   /editor?template=…      compatibility: migrate the legacy draft, or reuse/create the compat website
//   /websites/new?template=…  always creates a new, independent website from the template

import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { isTemplateId } from "@/site/defaults";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, type BrandDetails } from "@/site/personalize";
import type { TemplateId } from "@/site/types";
import { browserStore, createWebsite, resolveLegacyEntry, type LegacyEntry } from "@/site/editor/websiteStorage";
import { WebsiteRecoveryScreen } from "./WebsiteRecoveryScreen";

function Pending() {
  return <div className="flex min-h-screen w-full items-center justify-center bg-surface-page text-web-small text-text-muted">Opening…</div>;
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6">
      <Link to="/" className="text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80">
        Fastwebs
      </Link>
      <p role="alert" className="max-w-[560px] text-center text-web-body font-web-body text-text-secondary">
        Fastwebs couldn't open this link. {message}
      </p>
    </div>
  );
}

/** /editor?template=… */
export function EditorEntryPage() {
  const [params] = useSearchParams();
  const requested = (params.get("template") || "smithdental").toLowerCase();
  if (!isTemplateId(requested)) return <Navigate to="/templates" replace />;
  return <LegacyEntry templateId={requested} />;
}

function LegacyEntry({ templateId }: { templateId: TemplateId }) {
  const [outcome, setOutcome] = useState<LegacyEntry | null>(null);
  // Resolution writes to storage, so it runs once, even under StrictMode's double effects.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setOutcome(resolveLegacyEntry(browserStore(), templateId));
  }, [templateId]);

  if (!outcome) return <Pending />;
  switch (outcome.kind) {
    case "website":
    case "created":
      return <Navigate to={`/editor/${outcome.websiteId}`} replace />;
    case "unreadable":
      return (
        <WebsiteRecoveryScreen
          variant={outcome.unsupported ? "unsupported" : "legacy-unreadable"}
          legacy={{ templateId: outcome.templateId, legacyRaw: outcome.legacyRaw, recoveryKey: outcome.recoveryKey }}
        />
      );
    case "error":
      return <ErrorScreen message={`${outcome.message} Nothing was changed.`} />;
  }
}

/** /websites/new?template=… */
export function NewWebsitePage() {
  const [params] = useSearchParams();
  const requested = (params.get("template") || "").toLowerCase();
  if (!isTemplateId(requested)) return <Navigate to="/templates" replace />;
  // An optional business name (from the template viewer's Customize) becomes the website's initial name.
  return (
    <CreateWebsite
      templateId={requested}
      brandName={normalizeBrandName(params.get(BRAND_NAME_PARAM))}
      details={brandDetailsFromParams(params)}
    />
  );
}

function CreateWebsite({ templateId, brandName, details }: { templateId: TemplateId; brandName: string; details: BrandDetails }) {
  const [result, setResult] = useState<{ ok: true; websiteId: string } | { ok: false; message: string } | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const created = createWebsite(browserStore(), templateId, new Date(), { brandName, ...details });
    setResult(created.ok ? { ok: true, websiteId: created.websiteId } : { ok: false, message: created.message });
  }, [templateId, brandName, details]);

  if (!result) return <Pending />;
  if (result.ok) return <Navigate to={`/editor/${result.websiteId}`} replace />;
  return <ErrorScreen message={`${result.message} No website was created.`} />;
}
