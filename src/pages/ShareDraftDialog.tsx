// "Share preview" dialog in the editor, dashboard, and website preview page.
// Flushes pending edits and refreshes the latest active hosted preview in place, preserving
// its URL. Creates a link only when none is active; historical links + revocation remain
// in a discreet secondary "Manage links" view.

import { useEffect, useRef, useState } from "react";
import { FeatherArrowLeft, FeatherCheck, FeatherCopy, FeatherExternalLink, FeatherSlash } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Alert, Dialog, Primitives_Button } from "@/ui";
import { isPrivateOrigin } from "@/site/share";
import { normalizeBrandName } from "@/site/personalize";
import { getTemplateDefaultBrandName } from "@/templates/registry";
import { browserStore } from "@/site/editor/websiteStorage";
import { markConceptSent } from "@/site/editor/siteStatus";
import {
  formatHostedPreviewUrl,
  getHostedPreviewUrlConfig,
  revokeHostedPreview,
  type WebsitePreviewSummary,
} from "@/site/hostedPreview";
import { runInitialHostedShareFlow } from "@/site/hostedShareFlow";
import { useAuth } from "@/auth/useAuth";
import { supabasePreviewAdapter } from "@/auth/supabasePreviews";
import type { WebsiteDocumentV3 } from "@/site/v3";
import { V3ReadinessReview } from "@/site/editor/v3/V3ReadinessReview";
import { SharePreviewBody } from "./SharePreviewBody";
import { useCopyToClipboard } from "./useCopyToClipboard";

function formatPreviewTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ShareDraftDialog({
  open,
  onOpenChange,
  doc,
  ensureSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The website document as it stands now. Saved before creating a frozen hosted snapshot. */
  doc: WebsiteDocumentV3;
  /** Optional flush callback (used by editor) to ensure pending edits are saved before snapshotting. */
  ensureSaved?: () => Promise<{ ok: true } | { ok: false; message: string }>;
}) {
  const content = useRef<HTMLDivElement | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Share preview" className="z-[100]">
      <Dialog.Content
        ref={content}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          content.current?.focus({ preventScroll: true });
        }}
        className="max-h-[88vh] w-[720px] max-w-[calc(100vw-2rem)] gap-0 overflow-y-auto rounded-2xl border-border-subtle bg-surface-page p-0 shadow-overlay"
      >
        {open ? (
          <HostedShareBody
            key={doc.websiteId}
            doc={doc}
            ensureSaved={ensureSaved}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </Dialog.Content>
    </Dialog>
  );
}

function HostedShareBody({
  doc,
  ensureSaved,
  onClose,
}: {
  doc: WebsiteDocumentV3;
  ensureSaved?: () => Promise<{ ok: true } | { ok: false; message: string }>;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const origin = window.location.origin;
  const local = isPrivateOrigin(origin);

  const [view, setView] = useState<"share" | "manage">("share");
  const [preparing, setPreparing] = useState(() => Boolean(userId));
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [activePreview, setActivePreview] = useState<WebsitePreviewSummary | null>(null);
  const [previews, setPreviews] = useState<WebsitePreviewSummary[]>([]);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { copied: copiedPreviewId, copy: copyPreviewRow } = useCopyToClipboard<string>();

  const mountedRef = useRef(true);
  const prepareClaimedRef = useRef(false);
  const docRef = useRef(doc);
  const ensureSavedRef = useRef(ensureSaved);

  useEffect(() => {
    docRef.current = doc;
    ensureSavedRef.current = ensureSaved;
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    void runInitialHostedShareFlow({
      adapter: supabasePreviewAdapter,
      userId,
      doc: docRef.current,
      ensureSaved: ensureSavedRef.current,
      canContinue: () => active,
      claimPrepare: () => {
        if (prepareClaimedRef.current) return false;
        prepareClaimedRef.current = true;
        return true;
      },
    }).then((outcome) => {
      if (!mountedRef.current || outcome.kind === "aborted") return;
      setPreparing(false);

      if (outcome.kind === "error") {
        setActivePreview(null);
        setPreviews(outcome.previews);
        setPrepareError(outcome.message);
        return;
      }

      setPrepareError(null);
      setActivePreview(outcome.preview);
      setPreviews(outcome.previews);
    });

    return () => {
      active = false;
    };
  }, [userId, doc.websiteId, reloadNonce]);

  const urlConfig = getHostedPreviewUrlConfig(origin);
  const effectiveError = !userId
    ? "Sign in to create a hosted preview link."
    : prepareError;
  const activeLink =
    !preparing && !effectiveError && activePreview
      ? formatHostedPreviewUrl(
          { slug: activePreview.slug, token: activePreview.token },
          urlConfig,
        )
      : null;

  const recordSent = () => {
    const templateKey = doc.provenance.blueprintId;
    const shownName =
      normalizeBrandName(doc.brand.name) ||
      getTemplateDefaultBrandName(templateKey) ||
      templateKey;
    markConceptSent(browserStore(), templateKey, shownName, new Date(), userId || undefined);
  };

  const handleRetry = () => {
    if (!userId) return;
    prepareClaimedRef.current = false;
    setPreparing(true);
    setPrepareError(null);
    setActivePreview(null);
    setReloadNonce((n) => n + 1);
  };

  const handleRevoke = async (previewId: string) => {
    if (!userId) return;
    setRevokingId(previewId);
    setActionError(null);
    const res = await revokeHostedPreview(supabasePreviewAdapter, userId, previewId);
    if (!mountedRef.current) return;
    setRevokingId(null);
    if (!res.ok) {
      setActionError(res.message);
      return;
    }
    setPreviews((prev) => prev.map((p) => (p.id === previewId ? res.preview : p)));
    if (activePreview?.id === previewId) {
      setActivePreview(null);
      setPrepareError("This preview link was revoked. Retry to create a new preview link.");
    }
  };

  if (view === "manage") {
    return (
      <div className="flex w-full flex-col gap-5 p-6 mobile:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setView("share");
              }}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-web-small font-web-small text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <FeatherArrowLeft className="h-4 w-4" aria-hidden />
              Back
            </button>
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Hosted links</span>
          </div>
          <BrandLogo variant="icon" tone="auto" size="xs" alt="Fastwebs" />
        </div>

        {actionError ? <Alert variant="error" title={actionError} /> : null}

        {previews.length === 0 ? (
          <span className="text-web-small font-web-small text-text-muted">
            No hosted previews created yet for this website.
          </span>
        ) : (
          <div className="scroll-slim flex max-h-80 flex-col gap-2 overflow-y-auto pr-0.5">
            {previews.map((item) => {
              const itemUrl = formatHostedPreviewUrl(
                { slug: item.slug, token: item.token },
                urlConfig,
              );
              const isCurrent = activePreview?.id === item.id;
              const isRevoking = revokingId === item.id;
              const justCopied = copiedPreviewId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-solid border-border-subtle bg-surface-page px-3 py-2.5 text-web-small"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-text-primary">
                        /{item.slug}/preview
                      </span>
                      <span className="inline-flex flex-none items-center gap-1 rounded bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                        <span
                          aria-hidden
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.active ? "bg-success-700" : "bg-text-muted"
                          }`}
                        />
                        {item.active ? "Active" : "Revoked"}
                      </span>
                      {isCurrent ? (
                        <span className="inline-flex flex-none items-center rounded bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                          Current
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[12px] text-text-muted">
                      Created {formatPreviewTimestamp(item.createdAt)}
                    </span>
                  </div>

                  {item.active ? (
                    <div className="flex flex-none items-center gap-1.5">
                      <Primitives_Button
                        variant="outline"
                        size="small"
                        icon={justCopied ? <FeatherCheck /> : <FeatherCopy />}
                        onClick={() => {
                          recordSent();
                          void copyPreviewRow(item.id, itemUrl);
                        }}
                      >
                        {justCopied ? "Copied" : "Copy"}
                      </Primitives_Button>
                      <a
                        href={itemUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-solid border-border-subtle px-2.5 text-web-small font-web-small text-text-primary transition-colors hover:bg-surface-subtle"
                        aria-label={`Open preview ${item.slug}`}
                      >
                        Open
                        <FeatherExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                      <Primitives_Button
                        variant="ghost"
                        size="small"
                        icon={<FeatherSlash />}
                        loading={isRevoking}
                        disabled={isRevoking}
                        onClick={() => {
                          void handleRevoke(item.id);
                        }}
                      >
                        Revoke
                      </Primitives_Button>
                    </div>
                  ) : (
                    <span className="text-[12px] text-text-muted">Access disabled</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end">
          <Primitives_Button variant="ghost" size="medium" onClick={onClose}>
            Done
          </Primitives_Button>
        </div>
      </div>
    );
  }

  const note = <>
    <span>
      Opening Share preview refreshes this same link with your latest saved edits. The link stays unchanged for your client.
    </span>
    {local ? <span>
      This address points to your local server. Create or open links from your deployed domain before sending to clients.
    </span> : null}
    <V3ReadinessReview doc={doc} />
  </>;

  return (
    <SharePreviewBody
      heading={
        preparing
          ? "Preparing your preview"
          : activeLink
            ? "Your preview is ready"
            : "Share client preview"
      }
      link={activeLink}
      linkLoading={preparing}
      linkError={effectiveError ?? undefined}
      onRetryLink={userId ? handleRetry : undefined}
      note={note}
      secondaryAction={
        !preparing && previews.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setView("manage");
            }}
            className="text-web-small font-web-small text-text-muted underline-offset-2 transition-colors hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Manage links
          </button>
        ) : undefined
      }
      onCopied={recordSent}
      onClose={onClose}
    />
  );
}
