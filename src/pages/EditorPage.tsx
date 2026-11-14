import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Primitives_Badge, Primitives_Button } from "@/ui";
import { TEMPLATES, TEMPLATE_LIST, getTemplate } from "@/templates/registry";
import { SiteRenderer } from "@/site/render";
import { buildDocument, isTemplateId } from "@/site/defaults";
import type { SiteDocument, TemplateId } from "@/site/types";
import { useSiteDocument } from "@/site/editor/useSiteDocument";
import { loadDraft, saveDraft } from "@/site/editor/draftStorage";
import { PitchPanel } from "@/site/editor/PitchPanel";
import { BuildPanel } from "@/site/editor/BuildPanel";

type Mode = "pitch" | "build";
type SaveState = { status: "saved" | "saving" | "error"; at?: Date };

const MODE_HINT: Record<Mode, string> = {
  pitch: "Personalize the site and prepare the client proposal",
  build: "Full creative control over sections and variants",
};

const pillClass = (active: boolean) =>
  `text-web-small font-web-small px-3 py-1 rounded-md transition-all ${
    active ? "bg-surface-page text-text-primary font-medium shadow-sm" : "text-text-muted hover:text-text-secondary"
  }`;

const iconButtonClass =
  "flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent";

export default function EditorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = (searchParams.get("template") || "carepulse").toLowerCase();
  const templateId: TemplateId = isTemplateId(requested) ? requested : "carepulse";
  const activeDef = getTemplate(templateId) || TEMPLATES.carepulse;

  const { doc, commit, replace, undo, redo, canUndo, canRedo } = useSiteDocument(
    () => loadDraft(templateId) ?? buildDocument(templateId),
  );

  const [mode, setMode] = useState<Mode>("pitch");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);
  const [save, setSave] = useState<SaveState>({ status: "saved" });

  // Switching template loads that template's draft (or its defaults).
  const loadedFor = useRef<TemplateId>(templateId);
  useEffect(() => {
    if (loadedFor.current === templateId) return;
    loadedFor.current = templateId;
    replace(loadDraft(templateId) ?? buildDocument(templateId));
    setSelectedId(null);
    setIsPublished(false);
  }, [templateId, replace]);

  // Autosave, debounced. Status is shown in the toolbar.
  useEffect(() => {
    setSave({ status: "saving" });
    const timer = window.setTimeout(() => {
      try {
        saveDraft(doc);
        setSave({ status: "saved", at: new Date() });
      } catch {
        setSave({ status: "error" });
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [doc]);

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

  const handleSelectTemplate = (id: string) => {
    setSearchParams({ template: id });
  };

  const saveLabel =
    save.status === "saving"
      ? "Saving…"
      : save.status === "error"
        ? "Not saved: browser storage unavailable"
        : `Saved${save.at ? ` ${save.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}`;

  const saveDot =
    save.status === "saving" ? "bg-amber-400" : save.status === "error" ? "bg-red-500" : "bg-green-500";

  return (
    <div className="flex h-screen w-full flex-col bg-surface-page mobile:h-auto mobile:min-h-screen">
      {/* Single top bar: identity + template, mode, history/save/publish */}
      <header className="sticky top-0 z-20 grid h-14 w-full flex-none grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-solid border-border-subtle bg-surface-page px-4 mobile:flex mobile:h-auto mobile:flex-wrap mobile:py-2">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80 transition-opacity">
            Fastwebs
          </Link>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-web-small font-web-small">
            <Link to="/dashboard" className="text-text-muted hover:text-text-primary transition-colors">
              Dashboard
            </Link>
            <span className="text-text-muted" aria-hidden>/</span>
            <label className="relative flex items-center">
              <span className="sr-only">Template</span>
              <select
                value={templateId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                title={`${activeDef.name} (${activeDef.category})`}
                className="cursor-pointer appearance-none rounded-md bg-transparent py-1 pl-2 pr-6 text-web-small font-web-small font-medium text-text-primary hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-border-subtle"
              >
                {TEMPLATE_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-text-muted" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </label>
          </nav>
        </div>

        <div
          role="group"
          aria-label="Editor mode"
          title={MODE_HINT[mode]}
          className="flex items-center gap-1 rounded-lg border border-solid border-border-subtle bg-surface-subtle p-1"
        >
          <button type="button" className={pillClass(mode === "pitch")} aria-pressed={mode === "pitch"} onClick={() => setMode("pitch")}>
            Pitch
          </button>
          <button type="button" className={pillClass(mode === "build")} aria-pressed={mode === "build"} onClick={() => setMode("build")}>
            Build
          </button>
        </div>

        <div className="flex items-center justify-end gap-2">
          <span
            role="status"
            aria-live="polite"
            title={saveLabel}
            className={`mr-2 flex items-center gap-1.5 text-web-caption mobile:hidden ${save.status === "error" ? "text-text-error" : "text-text-muted"}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${saveDot}`} aria-hidden />
            {saveLabel}
          </span>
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

      {/* Workspace: sidebar and preview scroll independently */}
      <div className="flex min-h-0 w-full flex-1 items-stretch mobile:flex-col">
        <aside className="flex w-[380px] flex-none flex-col items-start gap-5 overflow-y-auto border-r border-solid border-border-subtle bg-surface-subtle px-6 py-6 mobile:w-full mobile:overflow-visible mobile:px-4 mobile:border-b mobile:border-r-0">
          <Primitives_Badge variant="accent" size="medium">
            {activeDef.sectorLabel}
          </Primitives_Badge>

          {mode === "pitch" ? (
            <PitchPanel doc={doc} commit={commit} />
          ) : (
            <BuildPanel doc={doc} commit={commit} selectedId={selectedId} onSelect={setSelectedId} />
          )}
        </aside>

        {/* Live Preview Area */}
        <main className="flex grow shrink-0 basis-0 flex-col items-start gap-3 overflow-x-hidden overflow-y-auto bg-surface-muted px-6 py-4 mobile:overflow-visible mobile:px-4">
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-2 text-web-caption font-medium uppercase tracking-wide text-text-secondary">
              <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden />
              Live preview
            </span>
            {mode === "build" && <span className="text-web-caption text-text-muted">Click a section to select it</span>}
          </div>

          <div className="w-full overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page shadow-md transition-all">
            <SiteRenderer
              doc={doc}
              onSelectSection={mode === "build" ? setSelectedId : undefined}
              selectedSectionId={mode === "build" ? selectedId : null}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
