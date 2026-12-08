// Entry routes that resolve to a canonical /editor/:websiteId in Supabase cloud storage:
//   /editor?template=…        reuse an existing cloud website for this template or create one
//   /websites/new?template=…  always creates a new, independent cloud website from the template
// Preserves existing localStorage records untouched without automatically importing them.

import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { Primitives_Button } from "@/ui";
import { getCatalogTemplate } from "@/templates/registry";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, type BrandDetails } from "@/site/personalize";
import {
  createCloudWebsite,
  resolveCloudCompatEntry,
  type CloudCreateOutcome,
} from "@/site/editor/cloudWebsites";
import { useAuth } from "@/auth/useAuth";
import { supabaseWebsiteAdapter } from "@/auth/supabaseWebsites";

function Pending({ label = "Opening…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-surface-page text-web-small text-text-muted">
      {label}
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry?: () => void }) {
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
        Fastwebs couldn&#39;t open this link. {message}
      </p>
      <div className="flex items-center gap-3">
        {onRetry ? (
          <Primitives_Button variant="primary" size="small" onClick={onRetry}>
            Retry
          </Primitives_Button>
        ) : null}
        <Link to="/templates" className="text-web-small font-web-small text-text-link hover:underline">
          Browse templates
        </Link>
      </div>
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
  return <CloudCompatEntry key={`${user.id}:${resolved.id}`} templateId={resolved.id} userId={user.id} />;
}

function CloudCompatEntry({ templateId, userId }: { templateId: string; userId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<CloudCreateOutcome | null>(null);
  const pendingRef = useRef<{ key: string; promise: Promise<CloudCreateOutcome> } | null>(null);

  useEffect(() => {
    let live = true;
    const key = `${userId}:${templateId}:${attempt}`;
    if (!pendingRef.current || pendingRef.current.key !== key) {
      pendingRef.current = {
        key,
        promise: resolveCloudCompatEntry(supabaseWebsiteAdapter, userId, templateId),
      };
    }
    pendingRef.current.promise.then((res) => {
      if (!live) return;
      setOutcome(res);
    });
    return () => {
      live = false;
    };
  }, [templateId, userId, attempt]);

  if (!outcome) return <Pending />;
  if (outcome.ok) {
    return <Navigate to={`/editor/${outcome.websiteId}`} replace />;
  }
  return (
    <ErrorScreen
      message={`${outcome.message} Nothing was created.`}
      onRetry={() => {
        setOutcome(null);
        setAttempt((a) => a + 1);
      }}
    />
  );
}

/** /websites/new?template=… */
export function NewWebsitePage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const requested = (params.get("template") || "").trim();
  const resolved = getCatalogTemplate(requested);
  if (!resolved) return <Navigate to="/templates" replace />;
  if (!user?.id) return <Pending label="Creating website…" />;
  return (
    <CreateCloudWebsite
      key={`${user.id}:${resolved.id}`}
      userId={user.id}
      templateId={resolved.id}
      brandName={normalizeBrandName(params.get(BRAND_NAME_PARAM))}
      details={brandDetailsFromParams(params)}
    />
  );
}

function CreateCloudWebsite({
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
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<CloudCreateOutcome | null>(null);
  const pendingRef = useRef<{ key: string; promise: Promise<CloudCreateOutcome> } | null>(null);

  useEffect(() => {
    let live = true;
    const key = `${userId}:${templateId}:${attempt}`;
    if (!pendingRef.current || pendingRef.current.key !== key) {
      pendingRef.current = {
        key,
        promise: createCloudWebsite(supabaseWebsiteAdapter, userId, templateId, new Date(), {
          brandName,
          ...details,
        }),
      };
    }
    pendingRef.current.promise.then((created) => {
      if (!live) return;
      setResult(created);
    });
    return () => {
      live = false;
    };
  }, [userId, templateId, brandName, details, attempt]);

  if (!result) return <Pending label="Creating website…" />;
  if (result.ok) return <Navigate to={`/editor/${result.websiteId}`} replace />;
  return (
    <ErrorScreen
      message={`${result.message} No website was created.`}
      onRetry={() => {
        setResult(null);
        setAttempt((a) => a + 1);
      }}
    />
  );
}
