import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as SubframeCore from "@subframe/core";
import { FeatherCopy, FeatherEyeOff, FeatherGlobe, FeatherMoreHorizontal, FeatherSend, FeatherTrash } from "@subframe/core";
import { ShareDraftDialog } from "./ShareDraftDialog";
import { DropdownMenu, IconButton, Primitives_Button, Primitives_Card } from "@/ui";
import { getTemplate } from "@/templates/registry";
import { browserStore, loadWebsite } from "@/site/editor/websiteStorage";
import { deleteWebsite, duplicateWebsite, hasBeenWorkedOn, storedWebsiteIds } from "@/site/editor/websiteLibrary";
import { previewPath } from "@/site/share";
import type { SiteDocument } from "@/site/types";
import { markPublished, markUnpublished, siteStatus, type SiteStatus } from "@/site/editor/siteStatus";

// The dashboard lists the websites this browser has worked on: a site created from a template and never
// touched stays out of the list until someone edits it. Edit opens the editor; Preview opens the shared concept;
// Duplicate saves a copy under a new id. Each site shows its status: Draft, Concept sent, or Published.

interface SavedSite {
  id: string;
  doc: SiteDocument;
  updatedAt: string;
  category: string;
  status: SiteStatus;
}

const STATUS_LABEL: Record<SiteStatus, string> = { draft: "Draft", sent: "Concept sent", published: "Published" };
const STATUS_DOT: Record<SiteStatus, string> = { draft: "bg-text-muted", sent: "bg-text-primary", published: "bg-success-700" };

/** Every readable website that has been worked on, newest first. Damaged or unknown entries are skipped. */
function readSites(): SavedSite[] {
  const store = browserStore();
  const sites: SavedSite[] = [];
  for (const id of storedWebsiteIds(store)) {
    const result = loadWebsite(store, id);
    if (result.kind !== "ok") continue;
    const template = getTemplate(result.doc.templateId);
    if (!template) continue;
    if (!hasBeenWorkedOn(store, result.doc)) continue;
    const status = siteStatus(store, { id, templateId: result.doc.templateId, brandName: result.doc.brand.name });
    sites.push({ id, doc: result.doc, updatedAt: result.updatedAt, category: template.category, status });
  }
  return sites.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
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

function SiteRow({
  name,
  category,
  updatedAt,
  status,
  confirming,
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
  confirming: boolean;
  onPreview: () => void;
  /** Share a link to this website as it is saved now, with its edits. */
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
          <div className="flex w-full min-w-0 items-center gap-3">
            <span className="min-w-0 truncate text-web-heading-4 font-web-heading-4 text-text-primary mobile:text-web-body-large mobile:font-web-body-large mobile:font-medium">
              {name}
            </span>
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
            <span className="whitespace-nowrap text-web-small font-web-small text-text-secondary mr-1">Delete this site?</span>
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
            <Primitives_Button variant="outline" size="small" icon={<FeatherSend />} className="flex-none whitespace-nowrap" onClick={onShareDraft}>
              Share preview
            </Primitives_Button>
            <Primitives_Button variant="primary" size="small" className="flex-none whitespace-nowrap" onClick={onEdit}>
              Edit
            </Primitives_Button>
            <SiteRowMenu
              name={name}
              status={status}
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
  onDuplicate,
  onTogglePublished,
  onAskDelete,
}: {
  name: string;
  status: SiteStatus;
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
            <DropdownMenu.DropdownItem icon={<FeatherCopy />} onSelect={onDuplicate}>
              Duplicate
            </DropdownMenu.DropdownItem>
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
  const navigate = useNavigate();
  const [sites, setSites] = useState(readSites);
  const [notice, setNotice] = useState<string | null>(null);
  // The site whose row is asking "Delete this site?". Nothing is removed until its Delete is confirmed.
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  // The site whose draft link dialog is open. Mounted only while open.
  const [draftSharing, setDraftSharing] = useState<SavedSite | null>(null);

  const onTogglePublished = (id: string, isPublished: boolean) => {
    if (isPublished) markUnpublished(browserStore(), id);
    else markPublished(browserStore(), id);
    setSites(readSites());
  };

  const onDuplicate = (id: string) => {
    const result = duplicateWebsite(browserStore(), id);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(null);
    setSites(readSites());
  };

  const onDelete = (id: string) => {
    const result = deleteWebsite(browserStore(), id);
    setConfirmingId(null);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setNotice(null);
    setSites(readSites());
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Same header as the marketing pages: a 1200px container, logo left, action right, so both sit in the same place. */}
      <header className="flex w-full flex-col items-center border-b border-solid border-border-subtle bg-surface-page">
        <div className="flex w-full max-w-[1200px] items-center justify-between gap-4 px-6 py-4 mobile:px-4">
          <Link to="/" className="whitespace-nowrap text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80">
            Fastwebs
          </Link>
          {/* No accounts yet, so signing out returns to the home page. */}
          <Primitives_Button variant="outline" size="small" className="flex-none whitespace-nowrap" onClick={() => navigate("/")}>
            Log Out
          </Primitives_Button>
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
            <span role="status" className="text-web-small font-web-small text-text-secondary">
              {notice}
            </span>
          ) : null}

          {sites.length === 0 ? (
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
                <SiteRow
                  key={site.id}
                  name={site.doc.brand.name.trim() || "Untitled site"}
                  category={site.category}
                  updatedAt={site.updatedAt}
                  status={site.status}
                  confirming={confirmingId === site.id}
                  onTogglePublished={() => onTogglePublished(site.id, site.status === "published")}
                  onPreview={() => navigate(previewPath(site.doc.templateId, site.doc.brand.name))}
                  onShareDraft={() => setDraftSharing(site)}
                  onDuplicate={() => onDuplicate(site.id)}
                  onAskDelete={() => setConfirmingId(site.id)}
                  onCancelDelete={() => setConfirmingId(null)}
                  onConfirmDelete={() => onDelete(site.id)}
                  onEdit={() => navigate(`/editor/${site.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {draftSharing ? (
        <ShareDraftDialog
          open
          onOpenChange={(open) => {
            if (!open) setDraftSharing(null);
          }}
          doc={draftSharing.doc}
        />
      ) : null}

    </div>
  );
}
