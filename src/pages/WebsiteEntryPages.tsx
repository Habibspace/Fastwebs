// Entry routes that resolve to a canonical /editor/:websiteId.
//   /editor?template=…      compatibility: migrate the legacy draft, or reuse/create the compat website
//   /websites/new?template=…  always creates a new, independent website from the template

import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { getCatalogTemplate } from "@/templates/registry";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, type BrandDetails } from "@/site/personalize";
import {
  browserStore,
  createWebsite,
  resolveAccountCompatEntry,
  type LegacyEntry,
} from "@/site/editor/websiteStorage";
import { claimLocalWebsiteOwner } from "@/site/editor/localAccountScope";
import { useAuth } from "@/auth/useAuth";
import { WebsiteRecoveryScreen } from "./WebsiteRecoveryScreen";

function Pending() {
  return <div className="flex min-h-screen w-full items-center justify-center bg-surface-page text-web-small text-text-muted">Opening…</div>;
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6">
      <Link
        to="/"
        aria-label="Fastwebs"
        className="inline-flex items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <BrandLogo variant="full" tone="auto" size="md" alt="" />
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
  const { user } = useAuth();
  const requested = (params.get("template") || "smithdental").trim();
  const resolved = getCatalogTemplate(requested);
  if (!resolved) return <Navigate to="/templates" replace />;
  if (!user?.id) return <Pending />;
  return <LegacyEntry key={`${user.id}:${resolved.id}`} templateId={resolved.id} userId={user.id} />;
}

function LegacyEntry({ templateId, userId }: { templateId: string; userId: string }) {
  const [outcome, setOutcome] = useState<LegacyEntry | null>(null);
  // Resolution writes to storage, so it runs once, even under StrictMode's double effects.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setOutcome(resolveAccountCompatEntry(browserStore(), templateId, userId));
  }, [templateId, userId]);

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
  const { user } = useAuth();
  const requested = (params.get("template") || "").trim();
  const resolved = getCatalogTemplate(requested);
  if (!resolved) return <Navigate to="/templates" replace />;
  if (!user?.id) return <Pending />;
  // An optional business name (from the template viewer's Customize) becomes the website's initial name.
  return (
    <CreateWebsite
      key={`${user.id}:${resolved.id}`}
      userId={user.id}
      templateId={resolved.id}
      brandName={normalizeBrandName(params.get(BRAND_NAME_PARAM))}
      details={brandDetailsFromParams(params)}
    />
  );
}

function CreateWebsite({
  userId,
  templateId,
  brandName,
  details,
}: {
  userId: string;
  templateId: string;
  brandName: string;
  details: BrandDetails;
}) {
  const [result, setResult] = useState<{ ok: true; websiteId: string } | { ok: false; message: string } | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const store = browserStore();
    const created = createWebsite(store, templateId, new Date(), { brandName, ...details });
    if (created.ok) {
      claimLocalWebsiteOwner(store, created.websiteId, userId);
    }
    setResult(created.ok ? { ok: true, websiteId: created.websiteId } : { ok: false, message: created.message });
  }, [userId, templateId, brandName, details]);

  if (!result) return <Pending />;
  if (result.ok) return <Navigate to={`/editor/${result.websiteId}`} replace />;
  return <ErrorScreen message={`${result.message} No website was created.`} />;
}
