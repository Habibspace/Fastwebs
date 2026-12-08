// "Share preview" dialog in the editor, dashboard, and website preview page.
// Creates immutable, token-gated hosted snapshots in `public.website_previews`,
// allows slug customization with validation, lists previous previews with copy/open/revoke
// actions, and preserves stable `storage://website-media/...` references without Base64 bloat.

import { useEffect, useRef, useState } from "react";
import { FeatherCheck, FeatherCopy, FeatherExternalLink, FeatherRefreshCw, FeatherSlash } from "@subframe/core";
import { Alert, Dialog, Loader, Primitives_Button } from "@/ui";
import { isPrivateOrigin } from "@/site/share";
import { normalizeBrandName } from "@/site/personalize";
import { getTemplateDefaultBrandName } from "@/templates/registry";
import { browserStore } from "@/site/editor/websiteStorage";
import { markConceptSent } from "@/site/editor/siteStatus";
import {
  createHostedPreview,
  derivePreviewSlug,
  formatHostedPreviewUrl,
  getHostedPreviewUrlConfig,
  revokeHostedPreview,
  validatePreviewSlug,
  type WebsitePreviewSummary,
} from "@/site/hostedPreview";
import { runInitialHostedShareFlow } from "@/site/hostedShareFlow";
import { useAuth } from "@/auth/useAuth";
import { supabasePreviewAdapter } from "@/auth/supabasePreviews";
import type { WebsiteDocumentV3 } from "@/site/v3";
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

  const defaultSlug = derivePreviewSlug(doc.brand.name);
  const [slugInput, setSlugInput] = useState(() => defaultSlug);
  const [previews, setPreviews] = useState<WebsitePreviewSummary[]>([]);
  const [loadingList, setLoadingList] = useState(Boolean(userId));
  const [autoCreating, setAutoCreating] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { copied: copiedPreviewId, copy: copyPreviewRow } = useCopyToClipboard<string>();

  const mountedRef = useRef(true);
  const autoCreateAttemptedRef = useRef(false);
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
      claimAutoCreate: () => {
        if (reloadNonce !== 0 || autoCreateAttemptedRef.current) return false;
        autoCreateAttemptedRef.current = true;
        return true;
      },
      onAutoCreateStart: () => {
        if (!mountedRef.current) return;
        setLoadingList(false);
        setListError(null);
        setAutoCreating(true);
        setCreating(true);
        setCreateError(null);
        setCreateSuccess(null);
      },
    }).then((outcome) => {
      if (!mountedRef.current || outcome.kind === "aborted") return;
      setLoadingList(false);
      setAutoCreating(false);
      setCreating(false);

      if (outcome.kind === "list-error") {
        setListError(outcome.message);
        setPreviews([]);
        return;
      }

      setListError(null);
      setPreviews(outcome.previews);
      setSelectedId((prev) => {
        if (prev && outcome.previews.some((p) => p.id === prev && p.active)) return prev;
        return outcome.selectedId;
      });
      if (outcome.createError) {
        setCreateError(outcome.createError);
      }
    });

    return () => {
      active = false;
    };
  }, [userId, doc.websiteId, reloadNonce]);

  const slugCheck = validatePreviewSlug(slugInput);
  const urlConfig = getHostedPreviewUrlConfig(origin);

  const activePreview =
    previews.find((p) => p.id === selectedId && p.active) ??
    previews.find((p) => p.active) ??
    null;

  const activeLink = activePreview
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

  const handleCreatePreview = async () => {
    if (!slugCheck.ok) {
      setCreateError(slugCheck.reason);
      return;
    }
    if (!userId) {
      setCreateError("Sign in to create a hosted preview link.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    setCreateSuccess(null);
    setActionError(null);

    if (ensureSaved) {
      const saved = await ensureSaved();
      if (!mountedRef.current) return;
      if (!saved.ok) {
        setCreating(false);
        setCreateError(saved.message);
        return;
      }
    }

    const created = await createHostedPreview(supabasePreviewAdapter, userId, {
      websiteId: doc.websiteId,
      slug: slugCheck.slug,
      doc,
    });

    if (!mountedRef.current) return;
    setCreating(false);
    if (!created.ok) {
      setCreateError(created.message);
      return;
    }

    setPreviews((prev) => [created.preview, ...prev]);
    setSelectedId(created.preview.id);
    setCreateSuccess("New frozen preview link created.");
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
    if (selectedId === previewId) {
      setSelectedId(null);
    }
  };

  const slugDiffersFromSelected = Boolean(activePreview && activePreview.slug !== defaultSlug);

  const creatorControls = (
    <div className="flex flex-col gap-2.5 rounded-xl border border-solid border-border-subtle bg-surface-subtle p-3.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="hosted-preview-slug"
          className="text-web-small font-web-small font-medium text-text-primary"
        >
          {previews.length > 0 ? "New version address slug" : "Preview address slug"}
        </label>
        <span className="truncate text-web-small font-web-small text-text-muted">
          /{slugCheck.ok ? slugCheck.slug : "your-slug"}/preview?k=…
        </span>
      </div>

      <div className="flex items-center gap-2 mobile:flex-col mobile:items-stretch">
        <input
          id="hosted-preview-slug"
          type="text"
          value={slugInput}
          maxLength={63}
          disabled={loadingList || creating}
          placeholder="e.g. smith-dental"
          onChange={(e) => {
            setSlugInput(e.target.value.toLowerCase().replace(/\s+/g, "-"));
            setCreateError(null);
            setCreateSuccess(null);
          }}
          className="h-10 min-w-0 flex-1 rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-web-body font-web-body text-text-primary outline-none transition-colors placeholder:text-text-muted hover:border-border-strong focus:border-border-brand focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        <Primitives_Button
          variant="primary"
          size="medium"
          loading={creating}
          disabled={loadingList || creating || !slugCheck.ok}
          className="flex-none whitespace-nowrap"
          onClick={() => {
            void handleCreatePreview();
          }}
        >
          {creating
            ? ensureSaved
              ? "Saving & creating…"
              : "Creating preview…"
            : previews.length > 0
              ? "Create new version"
              : "Create preview link"}
        </Primitives_Button>
      </div>

      {!slugCheck.ok ? (
        <span role="alert" className="text-web-small font-web-small text-error-700">
          {slugCheck.reason}
        </span>
      ) : null}

      {createError ? <Alert variant="error" title={createError} /> : null}
      {createSuccess ? <Alert variant="success" title={createSuccess} /> : null}
    </div>
  );

  const historySection = (
    <div className="flex flex-col gap-2.5 border-t border-solid border-border-subtle pt-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-web-small font-web-small font-medium text-text-secondary">
          Previously created previews
        </span>
        {listError ? (
          <button
            type="button"
            onClick={() => {
              setLoadingList(true);
              setListError(null);
              setReloadNonce((n) => n + 1);
            }}
            className="inline-flex items-center gap-1 text-web-small font-web-small text-text-link hover:underline"
          >
            <FeatherRefreshCw className="h-3.5 w-3.5" aria-hidden />
            Retry
          </button>
        ) : null}
      </div>

      {actionError ? <Alert variant="error" title={actionError} /> : null}

      {loadingList || autoCreating ? (
        <div className="flex items-center gap-2 py-2 text-web-small text-text-muted" aria-busy="true">
          <Loader size="small" />
          <span>{autoCreating ? "Creating your first hosted preview…" : "Loading previews…"}</span>
        </div>
      ) : listError ? (
        <span className="text-web-small font-web-small text-text-secondary">{listError}</span>
      ) : previews.length === 0 ? (
        <span className="text-web-small font-web-small text-text-muted">
          No hosted previews created yet for this website.
        </span>
      ) : (
        <div className="scroll-slim flex max-h-48 flex-col gap-2 overflow-y-auto pr-0.5">
          {previews.map((item) => {
            const itemUrl = formatHostedPreviewUrl(
              { slug: item.slug, token: item.token },
              urlConfig,
            );
            const isSelected = activePreview?.id === item.id;
            const isRevoking = revokingId === item.id;
            const justCopied = copiedPreviewId === item.id;
            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-solid px-3 py-2 text-web-small ${
                  isSelected
                    ? "border-border-brand bg-surface-subtle"
                    : "border-border-subtle bg-surface-page"
                }`}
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
                    {isSelected ? (
                      <span className="inline-flex flex-none items-center rounded bg-surface-page px-1.5 py-0.5 text-[11px] font-medium text-text-primary ring-1 ring-inset ring-border-brand">
                        Selected
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[12px] text-text-muted">
                    Created {formatPreviewTimestamp(item.createdAt)}
                  </span>
                </div>

                {item.active ? (
                  <div className="flex flex-none items-center gap-1.5">
                    {!isSelected ? (
                      <Primitives_Button
                        variant="ghost"
                        size="small"
                        onClick={() => setSelectedId(item.id)}
                      >
                        Select
                      </Primitives_Button>
                    ) : null}
                    <Primitives_Button
                      variant="outline"
                      size="small"
                      icon={justCopied ? <FeatherCheck /> : <FeatherCopy />}
                      onClick={() => {
                        setSelectedId(item.id);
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
    </div>
  );

  const note = (
    <>
      {slugDiffersFromSelected && activePreview ? (
        <span className="text-text-secondary">
          Showing existing version /{activePreview.slug}/preview. Current website brand defaults to /{defaultSlug}/preview — create a new version above to share an updated link.
        </span>
      ) : null}
      <span>
        Each hosted link points to a frozen snapshot of your saved website. Future edits won&rsquo;t alter previously shared links, and you can revoke access below at any time.
      </span>
      {local ? (
        <span>
          This address points to your local server. Create or open links from your deployed domain before sending to clients.
        </span>
      ) : null}
    </>
  );

  return (
    <SharePreviewBody
      heading={
        activeLink
          ? "Your preview is ready"
          : loadingList || autoCreating
            ? "Preparing preview link"
            : "Share client preview"
      }
      link={activeLink}
      linkLabel={activePreview ? "Selected existing hosted link" : "Preview link"}
      linkMeta={
        activePreview ? (
          <span className="text-[12px] text-text-muted">
            /{activePreview.slug}/preview · Created {formatPreviewTimestamp(activePreview.createdAt)}
          </span>
        ) : undefined
      }
      emptyLinkText={
        autoCreating
          ? "Creating your first hosted preview…"
          : loadingList
            ? "Loading previews…"
            : previews.length > 0
              ? "No active link selected — create a new version above"
              : "Create a preview link above to share"
      }
      topSlot={creatorControls}
      bottomSlot={historySection}
      note={note}
      onCopied={recordSent}
      onClose={onClose}
    />
  );
}
