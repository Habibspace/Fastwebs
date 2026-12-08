import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as SubframeCore from "@subframe/core";
import {
  FeatherCheck,
  FeatherCopy,
  FeatherEdit2,
  FeatherEyeOff,
  FeatherGlobe,
  FeatherMoreHorizontal,
  FeatherSend,
  FeatherTrash,
  FeatherX,
} from "@subframe/core";
import { ShareDraftDialog } from "./ShareDraftDialog";
import { BrandLogo } from "@/components/BrandLogo";
import { DropdownMenu, IconButton, Primitives_Button, Primitives_Card } from "@/ui";
import { getCatalogTemplate } from "@/templates/registry";
import { browserStore } from "@/site/editor/websiteStorage";
import {
  deleteCloudWebsite,
  duplicateCloudWebsite,
  hasBeenWorkedOnCloud,
  listCloudWebsites,
  renameCloudWebsite,
  type HydratedCloudWebsite,
} from "@/site/editor/cloudWebsites";
import { markPublished, markUnpublished, siteStatus, type SiteStatus } from "@/site/editor/siteStatus";
import type { WebsiteDocumentV3 } from "@/site/v3";
import { useAuth } from "@/auth/useAuth";
import { supabaseWebsiteAdapter } from "@/auth/supabaseWebsites";
import { Alert, Loader } from "@/ui";

// The dashboard lists the authenticated user's worked-on cloud websites in Supabase:
// a site created from a template and never edited stays out of the list until its content changes.

interface SavedSite {
  id: string;
  doc: WebsiteDocumentV3;
  revision: number;
  name: string;
  updatedAt: string;
  category: string;
  status: SiteStatus;
}

const STATUS_LABEL: Record<SiteStatus, string> = { draft: "Draft", sent: "Concept sent", published: "Published" };
const STATUS_DOT: Record<SiteStatus, string> = { draft: "bg-text-muted", sent: "bg-text-primary", published: "bg-success-700" };

function toSavedSite(site: HydratedCloudWebsite, ownerUserId: string): SavedSite {
  const templateKey = site.doc.provenance.blueprintId;
  const category =
    site.doc.provenance.industryCategory ||
    getCatalogTemplate(templateKey)?.category ||
    "Website";
  const name = site.doc.brand.name.trim() || "Untitled site";
  const status = siteStatus(
    browserStore(),
    { id: site.id, templateId: templateKey, brandName: site.doc.brand.name },
    ownerUserId,
  );
  return {
    id: site.id,
    doc: site.doc,
    revision: site.revision,
    name,
    updatedAt: site.updatedAt,
    category,
    status,
  };
}

/** "Edited today", "Edited yesterday", "Edited 4 days ago", then a date. */
function editedLabel(updatedAt: string, now: Date = new Date()): string {
  const then = new Date(updatedAt);
  if (Number.isNaN(then.getTime())) return "Edited recently";
  const days = Math.floor((now.getTime() - then.getTime()) / 86_400_000);
  if (days <= 0) return "Edited today";
  if (days === 1) return "Edited yesterday";
  if (days < 30) return `Edited ${days} days ago`;
  return `Edited ${then.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

function InlineRenameForm({
  name,
  onSaveRename,
  onCancelRename,
}: {
  name: string;
  onSaveRename: (nextName: string) => void;
  onCancelRename: () => void;
}) {
  const [draftName, setDraftName] = useState(name);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const skipBlurRef = React.useRef(false);

  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const submitRename = () => {
    const trimmed = draftName.replace(/\s+/g, " ").trim();
    if (!trimmed || trimmed === name) {
      onCancelRename();
      return;
    }
    onSaveRename(trimmed);
  };

  return (
    <form
      className="flex min-w-0 flex-1 items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        skipBlurRef.current = true;
        submitRename();
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={draftName}
        aria-label="Website and brand name"
        placeholder="Enter website name"
        maxLength={2000}
        onChange={(e) => setDraftName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            skipBlurRef.current = true;
            onCancelRename();
          }
        }}
        onBlur={() => {
          if (skipBlurRef.current) {
            skipBlurRef.current = false;
            return;
          }
          submitRename();
        }}
        className="h-8 min-w-[140px] max-w-[300px] flex-1 rounded-md border border-solid border-border-strong bg-surface-page px-2.5 text-web-heading-4 font-web-heading-4 text-text-primary outline-none focus:border-focus-ring mobile:max-w-none mobile:text-web-body-large mobile:font-medium"
      />
      <button
        type="submit"
        aria-label="Save website name"
        onMouseDown={(e) => e.preventDefault()}
        className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-md border border-solid border-border-subtle bg-surface-page text-text-primary transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <FeatherCheck className="h-3.5 w-3.5" aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Cancel renaming"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          skipBlurRef.current = true;
          onCancelRename();
        }}
        className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-md border border-solid border-border-subtle bg-surface-page text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <FeatherX className="h-3.5 w-3.5" aria-hidden />
      </button>
    </form>
  );
}

function SiteRow({
  name,
  category,
  updatedAt,
  status,
  canShareAndDuplicate,
  confirming,
  renaming,
  onStartRename,
  onSaveRename,
  onCancelRename,
  onPreview,
  onShareDraft,
  onDuplicate,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
  onEdit,
  onTogglePublished,
}: {
  name: string;
  category: string;
  updatedAt: string;
  status: SiteStatus;
  canShareAndDuplicate: boolean;
  confirming: boolean;
  renaming: boolean;
  onStartRename: () => void;
  onSaveRename: (nextName: string) => void;
  onCancelRename: () => void;
  onPreview: () => void;
  onShareDraft: () => void;
  onDuplicate: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onEdit: () => void;
  onTogglePublished: () => void;
}) {
  return (
    <Primitives_Card variant="surface-page" density="default" bordered={true}>
      <div className="flex w-full items-center gap-4 mobile:flex-col mobile:items-stretch mobile:gap-3">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <div className="flex w-full min-w-0 items-center gap-2.5">
            {renaming ? (
              <InlineRenameForm
                key={name}
                name={name}
                onSaveRename={onSaveRename}
                onCancelRename={onCancelRename}
              />
            ) : canShareAndDuplicate ? (
              <button
                type="button"
                onClick={onStartRename}
                title="Rename website and brand"
                aria-label={`Rename ${name}`}
                className="group/name relative inline-flex min-w-0 max-w-full cursor-pointer items-center rounded-sm pr-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span className="min-w-0 truncate text-web-heading-4 font-web-heading-4 text-text-primary transition-colors group-hover/name:text-brand-700 mobile:text-web-body-large mobile:font-web-body-large mobile:font-medium">
                  {name}
                </span>
                <FeatherEdit2
                  aria-hidden
                  className="pointer-events-none absolute right-0 top-0.5 h-3 w-3 text-text-muted opacity-0 transition-opacity duration-150 group-hover/name:text-brand-700 group-hover/name:opacity-100 group-focus-visible/name:opacity-100"
                />
              </button>
            ) : (
              <span className="min-w-0 truncate text-web-heading-4 font-web-heading-4 text-text-primary mobile:text-web-body-large mobile:font-web-body-large mobile:font-medium">
                {name}
              </span>
            )}
            <span className="flex flex-none items-center gap-1.5 whitespace-nowrap rounded-md bg-surface-muted px-2 py-0.5 text-web-small font-web-small text-text-secondary">
              <span aria-hidden className={`h-2 w-2 flex-none rounded-full ${STATUS_DOT[status]}`} />
              {STATUS_LABEL[status]}
            </span>
          </div>
          <div className="flex w-full min-w-0 items-center gap-3">
            <span className="whitespace-nowrap text-web-small font-web-small text-text-secondary">{category}</span>
            <span className="h-4 w-px flex-none bg-border-subtle" aria-hidden />
            <span className="min-w-0 truncate text-web-small font-web-small text-text-muted">
              {editedLabel(updatedAt)}
            </span>
          </div>
        </div>
        {confirming ? (
          <div className="flex flex-none flex-wrap items-center gap-2 mobile:w-full" role="group" aria-label={`Delete ${name}?`}>
            <span className="mr-1 whitespace-nowrap text-web-small font-web-small text-text-secondary">Delete this site?</span>
            <Primitives_Button variant="outline" size="small" className="flex-none whitespace-nowrap" onClick={onCancelDelete}>
              Cancel
            </Primitives_Button>
            <Primitives_Button variant="destructive" size="small" className="flex-none whitespace-nowrap" onClick={onConfirmDelete}>
              Delete
            </Primitives_Button>
          </div>
        ) : (
          <div className="flex flex-none items-center gap-2 mobile:w-full mobile:justify-end">
            <Primitives_Button variant="outline" size="small" className="flex-none whitespace-nowrap" onClick={onPreview}>
              Preview
            </Primitives_Button>
            {canShareAndDuplicate ? (
              <Primitives_Button
                variant="outline"
                size="small"
                icon={<FeatherSend />}
                className="flex-none whitespace-nowrap"
                onClick={onShareDraft}
              >
                Share preview
              </Primitives_Button>
            ) : null}
            <Primitives_Button variant="primary" size="small" className="flex-none whitespace-nowrap" onClick={onEdit}>
              Edit
            </Primitives_Button>
            <SiteRowMenu
              name={name}
              status={status}
              canDuplicate={canShareAndDuplicate}
              onDuplicate={onDuplicate}
              onTogglePublished={onTogglePublished}
              onAskDelete={onAskDelete}
            />
          </div>
        )}
      </div>
    </Primitives_Card>
  );
}

/** The less common actions, behind a boxed "more" button so the row keeps Preview and Edit in view. */
function SiteRowMenu({
  name,
  status,
  canDuplicate,
  onDuplicate,
  onTogglePublished,
  onAskDelete,
}: {
  name: string;
  status: SiteStatus;
  canDuplicate: boolean;
  onDuplicate: () => void;
  onTogglePublished: () => void;
  onAskDelete: () => void;
}) {
  return (
    <SubframeCore.DropdownMenu.Root>
      <SubframeCore.DropdownMenu.Trigger asChild={true}>
        <IconButton
          variant="neutral-secondary"
          size="small"
          className="h-9 w-9"
          aria-label={`More actions for ${name}`}
          icon={<FeatherMoreHorizontal />}
        />
      </SubframeCore.DropdownMenu.Trigger>
      <SubframeCore.DropdownMenu.Portal>
        <SubframeCore.DropdownMenu.Content side="bottom" align="end" sideOffset={4} asChild={true}>
          <DropdownMenu>
            {canDuplicate ? (
              <DropdownMenu.DropdownItem icon={<FeatherCopy />} onSelect={onDuplicate}>
                Duplicate
              </DropdownMenu.DropdownItem>
            ) : null}
            <DropdownMenu.DropdownItem
              icon={status === "published" ? <FeatherEyeOff /> : <FeatherGlobe />}
              onSelect={onTogglePublished}
            >
              {status === "published" ? "Mark as draft" : "Mark as published"}
            </DropdownMenu.DropdownItem>
            <DropdownMenu.DropdownDivider />
            <DropdownMenu.DropdownItem icon={<FeatherTrash />} onSelect={onAskDelete}>
              Delete
            </DropdownMenu.DropdownItem>
          </DropdownMenu>
        </SubframeCore.DropdownMenu.Content>
      </SubframeCore.DropdownMenu.Portal>
    </SubframeCore.DropdownMenu.Root>
  );
}

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const userId = user?.id ?? "";
  const fullName =
    typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const accountLabel = fullName || user?.email || "";

  return (
    <DashboardContent
      key={userId}
      userId={userId}
      accountLabel={accountLabel}
      accountEmail={user?.email ?? ""}
      onSignOut={signOut}
    />
  );
}

function DashboardContent({
  userId,
  accountLabel,
  accountEmail,
  onSignOut,
}: {
  userId: string;
  accountLabel: string;
  accountEmail: string;
  onSignOut: () => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const navigate = useNavigate();
  const [sites, setSites] = useState<SavedSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(() => Boolean(userId));
  const [loadError, setLoadError] = useState<{ reason: string; message: string } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [busySiteId, setBusySiteId] = useState<string | null>(null);
  const [draftSharing, setDraftSharing] = useState<WebsiteDocumentV3 | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  React.useEffect(() => {
    if (!userId) return;

    let active = true;
    listCloudWebsites(supabaseWebsiteAdapter, userId).then((res) => {
      if (!active) return;
      setLoadingSites(false);
      if (!res.ok) {
        setLoadError({ reason: res.reason, message: res.message });
        setSites([]);
        return;
      }
      const workedOn = res.sites
        .filter((s) => hasBeenWorkedOnCloud(s))
        .map((s) => toSavedSite(s, userId));
      setSites(workedOn);
      if (res.skippedInvalid > 0) {
        setNotice(`${res.skippedInvalid} saved website${res.skippedInvalid === 1 ? "" : "s"} could not be read.`);
      }
    });

    return () => {
      active = false;
    };
  }, [userId, reloadNonce]);

  const refreshStatuses = () => {
    setSites((prev) =>
      prev.map((s) => ({
        ...s,
        status: siteStatus(
          browserStore(),
          { id: s.id, templateId: s.doc.provenance.blueprintId, brandName: s.doc.brand.name },
          userId,
        ),
      })),
    );
  };

  const onSaveRename = async (id: string, nextName: string) => {
    const target = sites.find((s) => s.id === id);
    setRenamingId(null);
    if (!target) return;
    setBusySiteId(id);
    const result = await renameCloudWebsite(
      supabaseWebsiteAdapter,
      userId,
      id,
      nextName,
      target.revision,
    );
    setBusySiteId(null);
    if (!result.ok) {
      setNotice(result.message);
      if (result.reason === "conflict") {
        setReloadNonce((n) => n + 1);
      }
      return;
    }
    setNotice(null);
    const updated = toSavedSite(result.site, userId);
    setSites((prev) =>
      prev
        .map((s) => (s.id === id ? updated : s))
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    );
  };

  const onTogglePublished = (id: string, isPublished: boolean) => {
    if (isPublished) markUnpublished(browserStore(), id, userId);
    else markPublished(browserStore(), id, new Date(), userId);
    refreshStatuses();
  };

  const onDuplicate = async (id: string) => {
    setBusySiteId(id);
    const takenNames = sites.map((s) => s.doc.brand.name);
    const result = await duplicateCloudWebsite(supabaseWebsiteAdapter, userId, id, takenNames);
    setBusySiteId(null);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(null);
    setRenamingId(null);
    const createdSite = toSavedSite(result.site, userId);
    setSites((prev) => [createdSite, ...prev]);
  };

  const onDelete = async (id: string) => {
    setBusySiteId(id);
    const result = await deleteCloudWebsite(supabaseWebsiteAdapter, userId, id);
    setBusySiteId(null);
    setConfirmingId(null);
    if (renamingId === id) setRenamingId(null);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(null);
    setSites((prev) => prev.filter((s) => s.id !== id));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    const res = await onSignOut();
    setLoggingOut(false);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      <header className="flex w-full flex-col items-center border-b border-solid border-border-subtle bg-surface-page">
        <div className="flex w-full max-w-[1200px] items-center justify-between gap-4 px-6 py-4 mobile:px-4">
          <Link
            to="/"
            aria-label="Fastwebs"
            className="inline-flex shrink-0 items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <BrandLogo variant="full" tone="auto" size="md" alt="" />
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            {accountLabel ? (
              <span
                title={accountEmail || accountLabel}
                className="min-w-0 max-w-[220px] truncate text-web-small font-web-small text-text-secondary mobile:max-w-[130px]"
              >
                {accountLabel}
              </span>
            ) : null}
            <Primitives_Button
              variant="outline"
              size="small"
              loading={loggingOut}
              disabled={loggingOut}
              className="flex-none whitespace-nowrap"
              onClick={handleLogout}
            >
              Log Out
            </Primitives_Button>
          </div>
        </div>
      </header>

      <main className="flex w-full flex-col items-center bg-surface-page">
        <div className="flex w-full max-w-[1000px] flex-col items-start gap-8 px-6 pb-12 pt-12 mobile:gap-6 mobile:px-4 mobile:pb-8 mobile:pt-8">
          <div className="flex w-full items-center justify-between gap-4">
            <h1 className="whitespace-nowrap text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
              Your Sites
            </h1>
            <Primitives_Button variant="primary" size="medium" className="flex-none whitespace-nowrap" onClick={() => navigate("/templates")}>
              + New Site
            </Primitives_Button>
          </div>

          {notice ? (
            <Alert variant="warning" title={notice} />
          ) : null}

          {loadingSites ? (
            <Primitives_Card variant="surface-subtle" density="default" bordered={true}>
              <div className="flex w-full items-center gap-3 py-4 text-web-body font-web-body text-text-secondary" aria-busy="true">
                <Loader size="small" />
                <span>Loading your websites…</span>
              </div>
            </Primitives_Card>
          ) : loadError ? (
            <Primitives_Card variant="surface-subtle" density="default" bordered={true}>
              <div className="flex w-full flex-col items-start gap-4">
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  Could not load your websites
                </span>
                <span className="text-web-body font-web-body text-text-secondary">{loadError.message}</span>
                <div className="flex items-center gap-2">
                  {loadError.reason === "auth" ? (
                    <Primitives_Button variant="primary" size="small" onClick={() => navigate("/signin?redirect=%2Fdashboard")}>
                      Sign in
                    </Primitives_Button>
                  ) : (
                    <Primitives_Button
                      variant="primary"
                      size="small"
                      onClick={() => {
                        setLoadingSites(true);
                        setLoadError(null);
                        setReloadNonce((n) => n + 1);
                      }}
                    >
                      Retry
                    </Primitives_Button>
                  )}
                </div>
              </div>
            </Primitives_Card>
          ) : sites.length === 0 ? (
            <Primitives_Card variant="surface-subtle" density="default" bordered={true}>
              <div className="flex w-full flex-col items-start gap-4">
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">No sites yet</span>
                <span className="text-web-body font-web-body text-text-secondary">
                  Choose a template and start editing. Your websites appear here once you work on them.
                </span>
                <Primitives_Button variant="primary" size="small" className="flex-none whitespace-nowrap" onClick={() => navigate("/templates")}>
                  Choose a template
                </Primitives_Button>
              </div>
            </Primitives_Card>
          ) : (
            <div className="flex w-full flex-col gap-4">
              {sites.map((site) => (
                <div key={site.id} className={busySiteId === site.id ? "pointer-events-none opacity-60" : undefined}>
                  <SiteRow
                    name={site.name}
                    category={site.category}
                    updatedAt={site.updatedAt}
                    status={site.status}
                    canShareAndDuplicate={true}
                    confirming={confirmingId === site.id}
                    renaming={renamingId === site.id}
                    onStartRename={() => {
                      setConfirmingId(null);
                      setNotice(null);
                      setRenamingId(site.id);
                    }}
                    onSaveRename={(nextName) => {
                      void onSaveRename(site.id, nextName);
                    }}
                    onCancelRename={() => setRenamingId(null)}
                    onTogglePublished={() => onTogglePublished(site.id, site.status === "published")}
                    onPreview={() => navigate(`/websites/${site.id}/preview`)}
                    onShareDraft={() => setDraftSharing(site.doc)}
                    onDuplicate={() => {
                      void onDuplicate(site.id);
                    }}
                    onAskDelete={() => {
                      setRenamingId(null);
                      setConfirmingId(site.id);
                    }}
                    onCancelDelete={() => setConfirmingId(null)}
                    onConfirmDelete={() => {
                      void onDelete(site.id);
                    }}
                    onEdit={() => navigate(`/editor/${site.id}`)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {draftSharing ? (
        <ShareDraftDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setDraftSharing(null);
              refreshStatuses();
            }
          }}
          doc={draftSharing}
        />
      ) : null}
    </div>
  );
}
