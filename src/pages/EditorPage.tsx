import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Primitives_Badge, Primitives_Button } from "@/ui";
import { TEMPLATES, getTemplate } from "@/templates/registry";
import { SitePreviewFrame } from "@/site/preview/SitePreviewFrame";
import type { SiteDocument, SiteViewport } from "@/site/types";
import { FeatherHelpCircle, FeatherMonitor, FeatherPalette, FeatherSend, FeatherSmartphone, FeatherTablet, FeatherX } from "@subframe/core";
import { ShareDraftDialog } from "./ShareDraftDialog";
import { ThemeColours, ThemeList } from "@/site/editor/BrandControls";
import { useSiteDocument } from "@/site/editor/useSiteDocument";
import { browserStore, loadWebsite, saveWebsite } from "@/site/editor/websiteStorage";
import { createAutosaveController } from "@/site/editor/autosaveController";
import { SaveStatusLabel } from "@/site/editor/SaveStatus";
import { PitchPanel } from "@/site/editor/PitchPanel";
import { BuildPanel } from "@/site/editor/BuildPanel";
import { useResizableSidebar } from "@/site/editor/useResizableSidebar";
import { WebsiteRecoveryScreen } from "./WebsiteRecoveryScreen";

type Mode = "pitch" | "build";

/** Tooltip on the Pitch / Build toggle. */
const MODE_HINT: Record<Mode, string> = {
  pitch: "Personalize the site and prepare the client proposal",
  build: "Full creative control over sections and variants",
};

const pillClass = (active: boolean) =>
  `text-web-small font-web-small px-3 py-1 rounded-md transition-all ${
    active ? "bg-surface-page text-text-primary font-medium shadow-sm" : "text-text-muted hover:text-text-secondary"
  }`;

interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon: React.ReactNode;
}

const VIEWPORT_OPTIONS: SegmentOption<SiteViewport>[] = [
  { value: "desktop", label: "Desktop", icon: <FeatherMonitor /> },
  { value: "tablet", label: "Tablet", icon: <FeatherTablet /> },
  { value: "mobile", label: "Mobile", icon: <FeatherSmartphone /> },
];

/** Compact segmented control for preview options (device, theme). */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5 rounded-lg border border-solid border-border-subtle bg-surface-page p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            title={o.label}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-web-small font-web-small transition-all ${
              active ? "bg-surface-muted font-medium text-text-primary shadow-sm" : "text-text-muted hover:text-text-secondary"
            }`}
          >
            <span className="flex text-web-body" aria-hidden>{o.icon}</span>
            <span className="hidden xl:inline">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const iconButtonClass =
  "flex h-8 w-8 items-center justify-center rounded-md mobile:h-11 mobile:w-11 text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent";

/** "Side panel" glyph used to hide and show the editing panel. */
function PanelIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="14" height="12" rx="2" />
      <path d="M8 4v12" />
    </svg>
  );
}

/** Help for the Pitch / Build toggle: a small question mark that opens a short explanation. */
function ModeHelp() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        className={`${iconButtonClass} ${open ? "bg-surface-muted text-text-primary" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="What are Pitch and Build?"
        aria-expanded={open}
        aria-controls="mode-help"
        title="What are Pitch and Build?"
      >
        <FeatherHelpCircle />
      </button>
      {open ? (
        <div
          id="mode-help"
          role="dialog"
          aria-label="Pitch and Build"
          className="absolute left-1/2 top-full z-20 mt-2 w-80 -translate-x-1/2 rounded-lg border border-solid border-border-subtle bg-surface-page p-4 shadow-lg"
        >
          <button
            type="button"
            className={`${iconButtonClass} absolute right-2 top-2`}
            onClick={() => setOpen(false)}
            aria-label="Close"
            title="Close"
          >
            <FeatherX />
          </button>
          <dl className="flex flex-col gap-3 pr-8 text-web-small font-web-small text-text-secondary">
            <div>
              <dt className="font-medium text-text-primary">Pitch</dt>
              <dd>Use Pitch if you want a quick website just to pitch your client.</dd>
            </div>
            <div>
              <dt className="font-medium text-text-primary">Build</dt>
              <dd>Use Build when you are ready to customise the full website for your brand.</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  );
}

/**
 * /editor/:websiteId. Loads one saved website. Nothing is written here: the editor only
 * mounts with a document that was read and validated, and only saves after an edit.
 */
export default function EditorPage() {
  const { websiteId = "" } = useParams();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  const loaded = useMemo(() => loadWebsite(browserStore(), websiteId), [websiteId]);

  switch (loaded.kind) {
    case "ok":
      return (
        <WebsiteEditor
          key={websiteId}
          websiteId={websiteId}
          initialDoc={loaded.doc}
          savedAt={new Date(loaded.updatedAt)}
          notice={notice}
        />
      );
    case "missing":
      return <WebsiteRecoveryScreen variant="not-found" websiteId={websiteId} />;
    case "unavailable":
      return <WebsiteRecoveryScreen variant="unavailable" />;
    case "unsupported-version":
      return <WebsiteRecoveryScreen variant="unsupported" websiteId={websiteId} raw={loaded.raw} />;
    case "invalid":
      return <WebsiteRecoveryScreen variant="invalid" websiteId={websiteId} raw={loaded.raw} />;
  }
}

function WebsiteEditor({
  websiteId,
  initialDoc,
  savedAt,
  notice,
}: {
  websiteId: string;
  initialDoc: SiteDocument;
  savedAt: Date;
  notice?: string;
}) {
  const { doc, commit, undo, redo, endTyping, canUndo, canRedo } = useSiteDocument(() => initialDoc);
  const activeDef = getTemplate(doc.templateId) || TEMPLATES.smithdental;

  const sidebar = useResizableSidebar();

  const [mode, setMode] = useState<Mode>("pitch");
  // The theme panel opens on the right, opposite the editing panel. Closed by default.
  const [themeOpen, setThemeOpen] = useState(false);
  const [viewport, setViewport] = useState<SiteViewport>("desktop");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);
  // The website as it was when "Share preview" was chosen. Null while the dialog is closed.
  const [shareDoc, setShareDoc] = useState<SiteDocument | null>(null);
  const [noticeVisible, setNoticeVisible] = useState(Boolean(notice));

  /** Select a section, optionally one of its fields (from the preview or the Build panel). */
  const select = (sectionId: string | null, fieldKey: string | null = null) => {
    setSelectedId(sectionId);
    setSelectedFieldKey(sectionId ? fieldKey : null);
  };

  // One controller per open website. It starts from the loaded document, so mounting never saves.
  const [autosave] = useState(() =>
    createAutosaveController<SiteDocument>({
      save: (d) => saveWebsite(browserStore(), websiteId, d),
      initial: { doc: initialDoc, savedAt },
    }),
  );
  useEffect(() => {
    autosave.setLatest(doc);
  }, [autosave, doc]);
  const saveStatus = useSyncExternalStore(autosave.subscribe, autosave.getStatus);

  // Page exit: save the latest document, and warn before leaving with unsaved changes.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") autosave.flush();
    };
    const onPageHide = () => autosave.flush();
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!autosave.hasUnsaved()) return;
      e.preventDefault();
      e.returnValue = "";
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
      autosave.flush();
      autosave.stop();
    };
  }, [autosave]);

  // Undo / redo shortcuts. Skipped while typing so native text undo still works.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  return (
    <div
      className={`flex h-screen w-full flex-col bg-surface-page mobile:h-auto mobile:min-h-screen ${
        sidebar.dragging ? "cursor-col-resize select-none" : ""
      }`}
    >
      {/* Top bar: Fastwebs | niche | brand on the left; save status, history and actions on the right.
          On phones the name keeps its width and the actions move to a second row. */}
      <header className="sticky top-0 z-20 flex min-h-14 w-full flex-none flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-solid border-border-subtle bg-surface-page px-4 py-2 mobile:px-3">
        {/* Same left side as the preview page: Fastwebs | niche | brand. Wraps inside itself on phones, so the name keeps its width. */}
        <div className="flex min-w-0 flex-[1_1_8rem] items-center gap-3 mobile:flex-wrap mobile:gap-x-3 mobile:gap-y-1">
          <Link to="/" className="flex flex-none items-center text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80 transition-opacity mobile:min-h-11">
            Fastwebs
          </Link>
          <span className="h-5 w-px flex-none bg-border-subtle max-[1099px]:hidden" aria-hidden />
          <span className="flex-none max-[1099px]:hidden">
            <Primitives_Badge variant="brand" size="small">
              {activeDef.category}
            </Primitives_Badge>
          </span>
          <span className="h-5 w-px flex-none bg-border-subtle mobile:hidden" aria-hidden />
          <span className="min-w-[8rem] truncate text-web-small font-web-small font-medium text-text-primary">{doc.brand.name}</span>
        </div>

        {/* Save status and history. On phones this moves to its own row, under the name and Publish. */}
        <div className="flex flex-none items-center gap-2 mobile:order-last mobile:w-full mobile:justify-between">
          <SaveStatusLabel status={saveStatus} onRetry={() => autosave.retry()} />
          <button type="button" className={iconButtonClass} onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M7 4L3 8l4 4" />
              <path d="M3 8h8a5 5 0 010 10H8" />
            </svg>
          </button>
          <button type="button" className={iconButtonClass} onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M13 4l4 4-4 4" />
              <path d="M17 8H9a5 5 0 000 10h3" />
            </svg>
          </button>
          <Primitives_Button
            variant="outline"
            size="small"
            icon={<FeatherSend />}
            aria-label="Share preview"
            className="mobile:min-h-11 mobile:min-w-11"
            onClick={() => {
              // Save anything still pending, so the stored website and the link agree, then snapshot the current document.
              autosave.flush();
              setShareDoc(doc);
            }}
          >
            <span className="mobile:sr-only">Share preview</span>
          </Primitives_Button>
        </div>
        <Primitives_Button
          className="flex-none"
          variant={isPublished ? "secondary" : "primary"}
          size="small"
          onClick={() => setIsPublished(true)}
        >
          {isPublished ? "✓ Published" : "Publish"}
        </Primitives_Button>
      </header>

      {/* A link to this website as it is now, with every edit. Mounted only while open, with the document it was opened with. */}
      {shareDoc ? (
        <ShareDraftDialog
          open
          onOpenChange={(next) => {
            if (!next) setShareDoc(null);
          }}
          doc={shareDoc}
        />
      ) : null}

      {notice && noticeVisible ? (
        <div role="status" className="flex w-full flex-none items-center justify-between gap-4 border-b border-solid border-border-subtle bg-surface-subtle px-4 py-2 text-web-small font-web-small text-text-secondary">
          <span>{notice}</span>
          <button type="button" className="underline hover:text-text-primary" onClick={() => setNoticeVisible(false)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Workspace: sidebar and preview scroll independently */}
      <div className="flex min-h-0 w-full flex-1 items-stretch mobile:flex-col">
        {/* Resizable, collapsible editing panel. The inner aside keeps its full width while the
            wrapper animates to 0, so content never reflows during the slide. */}
        <div
          className={`flex flex-none overflow-hidden mobile:w-full mobile:overflow-visible ${
            sidebar.dragging ? "" : "transition-[width] duration-200 ease-out"
          }`}
          style={
            {
              "--sb-full": `${sidebar.width}px`,
              "--sb-w": sidebar.collapsed ? "0px" : `${sidebar.width}px`,
              width: "var(--sb-w)",
            } as React.CSSProperties
          }
          inert={sidebar.collapsed}
        >
        <aside className="scroll-slim flex h-full w-[var(--sb-full)] flex-none flex-col items-start gap-5 overflow-y-auto border-r border-solid border-border-subtle bg-surface-subtle px-6 py-6 mobile:w-full mobile:overflow-visible mobile:px-4 mobile:border-b mobile:border-r-0">
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-web-small font-web-small text-text-secondary">Change or replace whatever you want, all are optional.</span>
            <button
              type="button"
              className={`${iconButtonClass} -mr-3 mobile:hidden`}
              onClick={sidebar.toggle}
              aria-label="Hide editing panel"
              title="Hide editing panel"
            >
              <PanelIcon />
            </button>
          </div>
          <div role="separator" aria-hidden className="h-px w-full flex-none bg-border-subtle" />

          {mode === "pitch" ? (
            <PitchPanel doc={doc} commit={commit} />
          ) : (
            <BuildPanel
              doc={doc}
              commit={commit}
              endTyping={endTyping}
              selectedId={selectedId}
              selectedFieldKey={selectedFieldKey}
              onSelect={select}
            />
          )}
        </aside>
        </div>

        {/* Drag handle on the panel's right edge. Arrow keys resize, double-click resets. */}
        {!sidebar.collapsed && !sidebar.narrow && (
          <div className="relative z-10 w-0 flex-none">
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize editing panel"
              aria-valuenow={sidebar.width}
              aria-valuemin={sidebar.min}
              aria-valuemax={sidebar.max}
              tabIndex={0}
              title="Drag to resize · double-click to reset"
              onDoubleClick={sidebar.reset}
              {...sidebar.handleProps}
              className="group absolute inset-y-0 -left-1.5 flex w-3 cursor-col-resize touch-none justify-center focus:outline-none"
            >
              <span
                className={`h-full w-0.5 transition-colors ${
                  sidebar.dragging
                    ? "bg-brand-600"
                    : "bg-transparent group-hover:bg-brand-600/60 group-focus-visible:bg-brand-600"
                }`}
              />
            </div>
          </div>
        )}

        {/* Live Preview Area: the site at published desktop width, scaled to fit */}
        <main
          className={`scroll-slim flex grow shrink-0 basis-0 flex-col items-start gap-3 overflow-x-hidden overflow-y-auto bg-surface-muted px-6 py-4 mobile:overflow-visible mobile:px-4 ${
            sidebar.dragging ? "pointer-events-none" : ""
          }`}
        >
          <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 mobile:flex mobile:flex-wrap mobile:justify-between mobile:gap-y-2">
            <div className="flex items-center gap-2 justify-self-start">
              {sidebar.collapsed && (
                <button
                  type="button"
                  className={iconButtonClass}
                  onClick={sidebar.toggle}
                  aria-label="Show editing panel"
                  title="Show editing panel"
                >
                  <PanelIcon />
                </button>
              )}
              <span className="text-web-small font-web-small font-medium text-text-secondary">Live Preview</span>
            </div>
            <div className="flex items-center gap-1 justify-self-center">
              <div
                role="group"
                aria-label="Editor mode"
                title={MODE_HINT[mode]}
                className="flex items-center gap-1 rounded-lg border border-solid border-border-subtle bg-surface-page p-1"
              >
                <button type="button" className={pillClass(mode === "pitch")} aria-pressed={mode === "pitch"} onClick={() => setMode("pitch")}>
                  Pitch
                </button>
                <button type="button" className={pillClass(mode === "build")} aria-pressed={mode === "build"} onClick={() => setMode("build")}>
                  Build
                </button>
              </div>
              <ModeHelp />
            </div>
            <div className="flex items-center gap-2 justify-self-end">
              <Segmented label="Preview device" value={viewport} options={VIEWPORT_OPTIONS} onChange={setViewport} />
              <button
                type="button"
                className={`${iconButtonClass} ${themeOpen ? "bg-surface-muted text-text-primary" : ""}`}
                onClick={() => setThemeOpen((open) => !open)}
                aria-label="Theme"
                aria-expanded={themeOpen}
                aria-controls="theme-panel"
                title="Theme"
              >
                <FeatherPalette />
              </button>
            </div>
          </div>

          <div
            className={
              viewport !== "mobile"
                ? "w-full shrink-0 overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page shadow-md"
                : "w-full shrink-0"
            }
          >
            <SitePreviewFrame
              doc={doc}
              viewport={viewport}
              selectable={mode === "build"}
              sectionId={mode === "build" ? selectedId : null}
              fieldKey={mode === "build" ? selectedFieldKey : null}
              onSelect={select}
            />
          </div>
        </main>

        {/* Right-side theme panel: the same width and surface as the editing panel, on the other side. */}
        {themeOpen ? (
          <aside
            id="theme-panel"
            aria-label="Theme"
            className="flex h-full w-[360px] flex-none flex-col border-l border-solid border-border-subtle bg-surface-subtle mobile:h-[70vh] mobile:w-full mobile:border-l-0 mobile:border-t"
          >
            <div className="flex flex-none items-center justify-between gap-3 px-6 pb-3 pt-6 mobile:px-4">
              <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Theme</span>
              <button
                type="button"
                className={iconButtonClass}
                onClick={() => setThemeOpen(false)}
                aria-label="Close theme panel"
                title="Close theme panel"
              >
                <FeatherX />
              </button>
            </div>
            <div className="scroll-slim flex min-h-0 grow flex-col overflow-y-auto px-6 pb-6 mobile:px-4">
              <ThemeList doc={doc} commit={commit} />
            </div>
            <div className="scroll-slim flex max-h-[42%] flex-none flex-col overflow-y-auto border-t border-solid border-border-subtle px-6 py-4 mobile:px-4">
              <ThemeColours doc={doc} commit={commit} />
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
