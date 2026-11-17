import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Primitives_Badge, Primitives_Button } from "@/ui";
import { TEMPLATES, getTemplate } from "@/templates/registry";
import { SitePreviewFrame } from "@/site/preview/SitePreviewFrame";
import type { SiteDocument, SiteTheme, SiteViewport } from "@/site/types";
import { setTheme } from "@/site/document";
import { resolveTheme } from "@/site/themes";
import { FeatherMonitor, FeatherMoon, FeatherSmartphone, FeatherSun, FeatherTablet } from "@subframe/core";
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

/** One-line guidance under the mode toggle. The first line is the headline, the rest supporting. */
const MODE_COPY: Record<Mode, string[]> = {
  pitch: ["Send your client a quick demo", "Need full edit control? Select 'Build' mode."],
  build: ["Click any text or image in the preview to edit it directly."],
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

const THEME_OPTIONS: SegmentOption<SiteTheme>[] = [
  { value: "light", label: "Light", icon: <FeatherSun /> },
  { value: "dark", label: "Dark", icon: <FeatherMoon /> },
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
  "flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent";

/** "Side panel" glyph used to hide and show the editing panel. */
function PanelIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="14" height="12" rx="2" />
      <path d="M8 4v12" />
    </svg>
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
  const [viewport, setViewport] = useState<SiteViewport>("desktop");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);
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
      {/* Top bar: Fastwebs | niche | brand on the left; save status, history and publish on the right */}
      <header className="sticky top-0 z-20 flex h-14 w-full flex-none items-center justify-between gap-4 border-b border-solid border-border-subtle bg-surface-page px-4 mobile:h-auto mobile:flex-wrap mobile:py-2">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80 transition-opacity">
            Fastwebs
          </Link>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <Primitives_Badge variant="brand" size="small">
            {activeDef.category}
          </Primitives_Badge>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <span className="min-w-0 truncate text-web-small font-web-small font-medium text-text-primary">
            {doc.brand.name}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2">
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
            className="ml-1"
            variant={isPublished ? "secondary" : "primary"}
            size="small"
            onClick={() => setIsPublished(true)}
          >
            {isPublished ? "✓ Published" : "Publish"}
          </Primitives_Button>
        </div>
      </header>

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
          <div className="flex w-full items-center gap-3">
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
            <button
              type="button"
              className={`${iconButtonClass} ml-auto -mr-3 mobile:hidden`}
              onClick={sidebar.toggle}
              aria-label="Hide editing panel"
              title="Hide editing panel"
            >
              <PanelIcon />
            </button>
          </div>
          <div className="-mt-3 flex w-full flex-col gap-1">
            {MODE_COPY[mode].map((line) => (
              <p
                key={line}
                className="text-web-small font-web-small text-text-secondary"
              >
                {line}
              </p>
            ))}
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
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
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
            <div className="flex items-center gap-2">
              <Segmented label="Preview device" value={viewport} options={VIEWPORT_OPTIONS} onChange={setViewport} />
              <Segmented
                label="Site theme"
                value={resolveTheme(doc)}
                options={THEME_OPTIONS}
                onChange={(t) => commit((d) => setTheme(d, t))}
              />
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
      </div>
    </div>
  );
}
