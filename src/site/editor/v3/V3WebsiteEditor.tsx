// Customer-facing Fastwebs editor workspace for WebsiteDocumentV3.
// Matches the standard Fastwebs EditorPage chrome and visual motive (top bar, collapsible resizable sidebar,
// mode switcher, dynamic multi-page PageSwitcher, icon-only device toggles, right-side Theme drawer,
// and unified undo/redo history shared across Pitch Mode and universal schema-driven Build Mode).

import { preferredScrollBehavior } from "../../scrollBehavior";
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FeatherCheck,
  FeatherChevronDown,
  FeatherHelpCircle,
  FeatherMonitor,
  FeatherPalette,
  FeatherRotateCcw,
  FeatherSend,
  FeatherSmartphone,
  FeatherTablet,
  FeatherX,
} from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Primitives_Badge, Primitives_Button } from "@/ui";
import { ShareDraftDialog } from "@/pages/ShareDraftDialog";
import { buildSignInUrl } from "@/auth/redirectSafety";
import type { SiteViewport } from "../../sharedTypes";
import {
  addSection,
  buildStarterDataForVariant,
  defaultV3Registry,
  discoverBuildAddableSections,
  duplicateSection,
  MAX_PAGES_V3,
  MAX_SECTIONS_PER_PAGE_V3,
  moveSection,
  moveSectionToIndex,
  removeSection,
  resolveEffectivePageChrome,
  selectAfterV3SectionRemoval,
  updateDesign,
  type WebsiteDocumentV3,
} from "../../v3";
import { defaultV3RendererRegistry } from "../../v3/starterRenderers";
import type { CanvasAction } from "../../v3/preview/V3CanvasToolbar";
import {
  buttonSnapshot,
  type ButtonAddress,
  type ButtonOpenTab,
} from "../../v3/preview/buttonVariations";
import {
  applyDecorationAction,
  type DecorationActionMessage,
} from "../../v3/preview/decorationControls";
import {
  applyMedia,
  isMediaRemovable,
  mediaAssetsEqual,
  resolveMedia,
  type InlineMediaTarget,
  type MediaAction,
} from "../../v3/preview/inlineMedia";
import { applyInlineText, type InlineTextChange } from "../../v3/preview/inlineText";
import {
  createAsyncAutosaveController,
  type AsyncSaveOutcome,
  type AsyncSaveStatus,
} from "../asyncAutosaveController";
import { SaveStatusLabel } from "../SaveStatus";
import { useResizableSidebar } from "../useResizableSidebar";
import { useV3Document } from "./useV3Document";
import { V3BuildPanel } from "./V3BuildPanel";
import { V3ContextualButtonDialog } from "./V3ContextualButtonDialog";
import {
  V3ContextualMediaDialog,
  type ContextualMediaDialogMode,
} from "./V3ContextualMediaDialog";
import { V3DesignPanel, type V3DesignTab } from "./V3DesignPanel";
import { V3PagesPanel } from "./V3PagesPanel";
import { V3PitchPanel } from "./V3PitchPanel";
import { V3PreviewFrame } from "./V3PreviewFrame";
import { V3SectionChooser } from "./V3SectionChooser";

type Mode = "pitch" | "build";

const MODE_HINT: Record<Mode, string> = {
  pitch: "Personalize the site and prepare the client proposal",
  build: "Full creative control over sections and variants",
};

const pillClass = (active: boolean) =>
  `text-web-small font-web-small px-3 py-1 rounded-md transition-all ${
    active ? "bg-surface-page text-text-primary font-medium shadow-sm" : "text-text-muted hover:text-text-secondary"
  }`;

const iconButtonClass =
  "flex h-8 w-8 items-center justify-center rounded-md mobile:h-11 mobile:w-11 text-text-secondary hover:bg-surface-subtle hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent";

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

/** Compact icon-only segmented control for preview device selection. */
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
    <div
      role="group"
      aria-label={label}
      className="flex items-center gap-0.5 rounded-lg border border-solid border-border-subtle bg-surface-page p-0.5"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-label={o.label}
            aria-pressed={active}
            title={o.label}
            onClick={() => onChange(o.value)}
            className={`flex h-7 w-8 items-center justify-center rounded-md text-web-small font-web-small transition-all ${
              active ? "bg-surface-muted font-medium text-text-primary shadow-sm" : "text-text-muted hover:text-text-secondary"
            }`}
          >
            <span className="flex text-web-body" aria-hidden>
              {o.icon}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function PanelToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const label = open ? "Hide editing panel" : "Show editing panel";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={open}
      title={label}
      className="flex h-8 w-8 flex-none items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary mobile:h-11 mobile:w-11"
    >
      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2.5" />
        <path d="M8 3.75v12.5" />
        <path
          d="M13.25 8.25 11.5 10l1.75 1.75"
          className={`origin-center transition-transform duration-200 ease-out ${open ? "" : "rotate-180"}`}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      </svg>
    </button>
  );
}

function ModeHelp() {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className={`${iconButtonClass} ${open ? "bg-surface-muted text-text-primary" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="What are Pitch and Build?"
        aria-expanded={open}
        aria-controls="v3-mode-help"
        title="What are Pitch and Build?"
      >
        <FeatherHelpCircle />
      </button>
      {open ? (
        <div
          id="v3-mode-help"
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

function V3PageSwitcher({
  doc,
  pageId,
  showAddPage = false,
  canAddPage = false,
  onSelect,
  onAddPage,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  showAddPage?: boolean;
  canAddPage?: boolean;
  onSelect: (pageId: string) => void;
  onAddPage?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative flex items-center gap-2"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <span className="text-web-small font-web-small text-text-muted">Pages:</span>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="v3-page-menu"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-8 items-center gap-1.5 rounded-md border border-solid border-border-subtle bg-surface-page px-3 text-web-small font-web-small font-medium text-text-primary transition-colors hover:bg-surface-subtle ${
          open ? "bg-surface-subtle" : ""
        }`}
      >
        <span className="max-w-[7.5rem] truncate">{current?.title ?? "Home"}</span>
        <FeatherChevronDown className={`h-4 w-4 flex-none text-text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open ? (
        <div
          id="v3-page-menu"
          role="menu"
          aria-label="Pages"
          className="absolute left-1/2 top-full z-20 mt-2 flex min-w-[12rem] -translate-x-1/2 flex-col rounded-lg border border-solid border-border-subtle bg-surface-page py-1 shadow-lg"
        >
          {doc.pages.map((p) => {
            const active = p.id === current?.id;
            return (
              <button
                key={p.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onSelect(p.id);
                  setOpen(false);
                }}
                className={`flex items-center justify-between gap-4 px-3 py-2 text-left text-web-small font-web-small transition-colors hover:bg-surface-subtle ${
                  active ? "font-medium text-text-primary" : "text-text-secondary"
                }`}
              >
                <span>{p.title}</span>
                {active ? <FeatherCheck className="h-4 w-4 flex-none text-brand-600" aria-hidden /> : null}
              </button>
            );
          })}
          {showAddPage ? (
            <>
              <div role="separator" className="my-1 h-px bg-border-subtle" />
              <button
                type="button"
                role="menuitem"
                disabled={!canAddPage}
                title={canAddPage ? "Add a new page" : "This website has reached its page limit"}
                onClick={() => {
                  setOpen(false);
                  onAddPage?.();
                }}
                className="flex items-center gap-2 px-3 py-2 text-left text-web-small font-web-small font-medium text-text-primary transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span aria-hidden>+</span>
                <span>Add page</span>
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface V3WebsiteEditorProps {
  createInitialDoc: () => WebsiteDocumentV3;
  /** When omitted (dev workbench /__v3-editor), runs in-memory only. When set, persists to cloud storage via autosave. */
  persistence?: {
    websiteId: string;
    savedAt: Date;
    revision: number;
    save: (doc: WebsiteDocumentV3, expectedRevision: number) => Promise<AsyncSaveOutcome>;
    onReloadLatest?: () => void;
  };
  notice?: string;
}

const NOOP_SAVE_STATUS: AsyncSaveStatus = { kind: "saved", at: new Date(0), revision: 1 };
const noopSubscribe = () => () => {};
const getNoopStatus = () => NOOP_SAVE_STATUS;

export function V3WebsiteEditor({ createInitialDoc, persistence, notice }: V3WebsiteEditorProps) {
  const { doc, commit, undo, redo, endTyping, canUndo, canRedo } = useV3Document(createInitialDoc);
  const initialDesign = useMemo(() => createInitialDoc().design, [createInitialDoc]);
  const sidebar = useResizableSidebar();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<Mode>("pitch");
  const [buildWorkspaceTab, setBuildWorkspaceTab] =
    useState<"sections" | "pages">("sections");
  const [addPageRequestNonce, setAddPageRequestNonce] = useState(0);
  const [inspectorRequest, setInspectorRequest] = useState<{ tab: "content" | "layout" | "style" } | null>(null);
  const [insertRequest, setInsertRequest] = useState<{ pageId: string; anchorId: string | null; side: "before" | "after" } | null>(null);
  const [designOpen, setDesignOpen] = useState(false);
  const [designTab, setDesignTab] = useState<V3DesignTab>("theme");
  const [viewport, setViewport] = useState<SiteViewport>("desktop");
  const [pageId, setPageId] = useState<string>(() => doc.homePageId);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [selectedButtonSlotId, setSelectedButtonSlotId] = useState<string | null>(null);
  const [selectionOrigin, setSelectionOrigin] = useState<"canvas" | "inspector">("inspector");
  const [mediaModal, setMediaModal] = useState<{
    mode: ContextualMediaDialogMode;
    pageId: string;
    target: InlineMediaTarget;
  } | null>(null);
  const [buttonModal, setButtonModal] = useState<{
    address: ButtonAddress;
    tab: ButtonOpenTab;
    snapshot: string;
  } | null>(null);
  const [noticeVisible, setNoticeVisible] = useState(Boolean(notice));
  const [inlineTextError, setInlineTextError] = useState<string | null>(null);
  const [shareDoc, setShareDoc] = useState<WebsiteDocumentV3 | null>(null);
  const [publishingNav, setPublishingNav] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  const [autosave] = useState(() =>
    persistence
      ? createAsyncAutosaveController<WebsiteDocumentV3>({
          save: persistence.save,
          initial: {
            doc,
            savedAt: persistence.savedAt,
            revision: persistence.revision,
          },
        })
      : null,
  );
  useEffect(() => {
    autosave?.setLatest(doc);
  }, [autosave, doc]);
  const saveStatus = useSyncExternalStore(
    autosave ? autosave.subscribe : noopSubscribe,
    autosave ? autosave.getStatus : getNoopStatus,
  );

  useEffect(() => {
    if (!autosave) return;
    const detachEditor = autosave.attachEditor();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") void autosave.flush();
    };
    const onPageHide = () => {
      void autosave.flush();
    };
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
      void detachEditor();
    };
  }, [autosave]);

  const activePageId = doc.pages.some((p) => p.id === pageId) ? pageId : doc.homePageId;
  const activeChromeModes = resolveEffectivePageChrome(doc, activePageId);
  if (
    (selectedSectionId === doc.chrome.header.id && activeChromeModes.header === "hidden") ||
    (selectedSectionId === doc.chrome.footer.id && activeChromeModes.footer === "hidden")
  ) {
    setSelectedSectionId(null);
    setSelectedFieldKey(null);
    setSelectedButtonSlotId(null);
    setMediaModal(null);
    setButtonModal(null);
  }

  const insertScopeKey = `${mode}:${activePageId}`;
  const [prevInsertScopeKey, setPrevInsertScopeKey] = useState(insertScopeKey);
  if (insertScopeKey !== prevInsertScopeKey) {
    setPrevInsertScopeKey(insertScopeKey);
    if (insertRequest !== null) setInsertRequest(null);
  }

  const designChanged =
    doc.design.theme !== initialDesign.theme ||
    doc.design.paletteId !== initialDesign.paletteId ||
    JSON.stringify(doc.design.brandTheme ?? null) !== JSON.stringify(initialDesign.brandTheme ?? null) ||
    doc.design.fontPairingId !== initialDesign.fontPairingId ||
    doc.design.headingFont !== initialDesign.headingFont ||
    JSON.stringify(doc.design.typography ?? null) !== JSON.stringify(initialDesign.typography ?? null);

  const handleSelectSection = useCallback(
    (sectionId: string | null, fieldKey: string | null = null) => {
      setInspectorRequest(null);
      setSelectionOrigin("inspector");
      setSelectedSectionId(sectionId);
      setSelectedFieldKey(sectionId ? fieldKey : null);
      setSelectedButtonSlotId(null);
      if (sectionId) {
        setBuildWorkspaceTab("sections");
      }
      if (sectionId && sidebar.collapsed) {
        sidebar.toggle();
      }
    },
    [sidebar],
  );

  const handleSelectCanvasSection = useCallback(
    (sectionId: string | null, fieldKey: string | null = null, buttonSlotId: string | null = null) => {
      setInspectorRequest(null);
      setSelectionOrigin("canvas");
      setSelectedSectionId(sectionId);
      setSelectedFieldKey(sectionId ? fieldKey : null);
      setSelectedButtonSlotId(sectionId ? buttonSlotId : null);
      if (sectionId) {
        setBuildWorkspaceTab("sections");
      }
    },
    [],
  );

  const handleCanvasAction = (targetPageId: string, sectionId: string, action: CanvasAction) => {
    if (mode !== "build" || targetPageId !== activePageId || sectionId !== selectedSectionId) return;
    const page = doc.pages.find((p) => p.id === targetPageId);
    if (!page) return;
    const body = page.sections.some((s) => s.id === sectionId);
    const chrome = sectionId === doc.chrome.header.id || sectionId === doc.chrome.footer.id;
    if (!body && !chrome) return;
    if (action === "content" || action === "layout" || action === "style") {
      handleSelectSection(sectionId, null);
      setInspectorRequest({ tab: action });
      return;
    }
    if (!body) return;
    if (action === "add-before" || action === "add-after") {
      if (page.sections.length < MAX_SECTIONS_PER_PAGE_V3) {
        setInsertRequest({
          pageId: targetPageId,
          anchorId: sectionId,
          side: action === "add-before" ? "before" : "after",
        });
      }
      return;
    }
    if (action === "up" || action === "down") {
      commit((d) => moveSection(d, targetPageId, sectionId, action === "up" ? -1 : 1), null);
      return;
    }
    if (action === "duplicate") {
      const oldIds = new Set(page.sections.map((s) => s.id));
      const next = duplicateSection(doc, targetPageId, sectionId);
      if (next === doc) return;
      const added = next.pages.find((p) => p.id === targetPageId)?.sections.find((s) => !oldIds.has(s.id));
      commit(() => next, null);
      if (added) {
        setSelectedSectionId(added.id);
        setSelectedFieldKey(null);
        setSelectedButtonSlotId(null);
      }
      return;
    }
    if (action === "delete") {
      const next = removeSection(doc, targetPageId, sectionId);
      if (next === doc) return;
      commit(() => next, null);
      setSelectedSectionId(selectAfterV3SectionRemoval(doc, next, targetPageId, sectionId));
      setSelectedFieldKey(null);
      setSelectedButtonSlotId(null);
    }
  };

  const handleCanvasReorder = (targetPageId: string, sectionId: string, index: number) => {
    if (mode !== "build" || targetPageId !== activePageId || sectionId !== selectedSectionId) return;
    commit((d) => {
      const sections = d.pages.find((p) => p.id === targetPageId)?.sections;
      if (
        !sections ||
        !sections.some((s) => s.id === sectionId) ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= sections.length
      ) {
        return d;
      }
      return moveSectionToIndex(d, targetPageId, sectionId, index);
    }, null);
  };

  const handleInlineTextChange = (change: InlineTextChange) => {
    if (mode !== "build" || change.pageId !== activePageId) return;
    endTyping();
    const next = applyInlineText(doc, change);
    if (next === doc && change.value !== change.previous) {
      setInlineTextError(
        "That text change could not be applied (it may exceed the limit or contain invalid formatting).",
      );
      return;
    }
    setInlineTextError(null);
    commit((current) => applyInlineText(current, change), null);
  };

  const validMediaModal = useMemo(() => {
    if (!mediaModal || mode !== "build" || activePageId !== mediaModal.pageId) {
      return null;
    }
    const current = resolveMedia(doc, mediaModal.target);
    if (
      !current ||
      current.variant !== mediaModal.target.variant ||
      !mediaAssetsEqual(current.value, mediaModal.target.value)
    ) {
      return null;
    }
    return mediaModal;
  }, [mediaModal, mode, activePageId, doc]);

  const handleMediaAction = (action: MediaAction, target: InlineMediaTarget) => {
    if (mode !== "build" || target.pageId !== activePageId) return;
    if (action === "reset") {
      endTyping();
      commit(
        (current) =>
          applyMedia(
            current,
            {
              ...target,
              previous: target.value,
              next: { ...target.value, focalPoint: { x: 0.5, y: 0.5 } },
            },
            false,
          ),
        null,
      );
      return;
    }
    if (action === "remove") {
      if (!isMediaRemovable(doc, target)) return;
      endTyping();
      commit(
        (current) =>
          applyMedia(
            current,
            {
              ...target,
              previous: target.value,
              next: { url: "", alt: target.value.alt },
            },
            true,
          ),
        null,
      );
      setSelectedFieldKey(null);
      return;
    }
    setMediaModal({ mode: action, pageId: target.pageId, target });
  };

  const validButtonModal = useMemo(() => {
    if (!buttonModal || mode !== "build" || activePageId !== buttonModal.address.pageId) {
      return null;
    }
    const currentSnap = buttonSnapshot(doc, buttonModal.address);
    if (!currentSnap || currentSnap !== buttonModal.snapshot) {
      return null;
    }
    return buttonModal;
  }, [buttonModal, mode, activePageId, doc]);

  const handleButtonOpen = (address: ButtonAddress, tab: ButtonOpenTab) => {
    if (mode !== "build" || address.pageId !== activePageId) return;
    const snap = buttonSnapshot(doc, address);
    if (!snap) return;
    setButtonModal({ address, tab, snapshot: snap });
  };

  const handleDecorationAction = (message: DecorationActionMessage) => {
    if (mode !== "build" || message.pageId !== activePageId) return;
    endTyping();
    commit((current) => applyDecorationAction(current, message), null);
    setSelectedFieldKey(null);
  };

  const chooseCanvasSection = (type: string, variant: string) => {
    const request = insertRequest;
    if (!request || mode !== "build" || request.pageId !== activePageId) {
      setInsertRequest(null);
      return;
    }
    const page = doc.pages.find((p) => p.id === request.pageId);
    if (!page || page.sections.length >= MAX_SECTIONS_PER_PAGE_V3) return;
    const index =
      request.anchorId === null
        ? page.sections.length
        : page.sections.findIndex((s) => s.id === request.anchorId);
    if (index < 0) {
      setInsertRequest(null);
      return;
    }
    const groups = discoverBuildAddableSections(defaultV3Registry, defaultV3RendererRegistry);
    if (!groups.some((g) => g.type === type && g.variants.some((v) => v.variantId === variant))) {
      return;
    }
    const starterData = buildStarterDataForVariant(type, variant, defaultV3Registry, doc);
    const addedDoc = addSection(doc, page.id, type, variant, {
      starterData,
      registry: defaultV3Registry,
    });
    if (addedDoc === doc) return;
    const oldIds = new Set(page.sections.map((s) => s.id));
    const added = addedDoc.pages.find((p) => p.id === page.id)?.sections.find((s) => !oldIds.has(s.id));
    if (!added) return;
    const destination =
      request.anchorId === null ? index : index + (request.side === "after" ? 1 : 0);
    const next = moveSectionToIndex(addedDoc, page.id, added.id, destination);
    commit(() => next, null);
    setSelectedSectionId(added.id);
    setSelectedFieldKey(null);
    setSelectedButtonSlotId(null);
    setInspectorRequest(null);
    setInsertRequest(null);
  };

  const handleSelectPage = useCallback(
    (nextPageId: string) => {
      setPageId((prev) => {
        if (prev !== nextPageId) {
          mainRef.current?.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
        }
        return nextPageId;
      });
      const nextChrome = resolveEffectivePageChrome(doc, nextPageId);
      setSelectedSectionId((prevSelected) => {
        if (!prevSelected) return null;
        if (prevSelected === doc.chrome.header.id) {
          return nextChrome.header === "hidden" ? null : prevSelected;
        }
        if (prevSelected === doc.chrome.footer.id) {
          return nextChrome.footer === "hidden" ? null : prevSelected;
        }
        const targetPage = doc.pages.find((p) => p.id === nextPageId);
        return targetPage?.sections.some((s) => s.id === prevSelected) ? prevSelected : null;
      });
      setSelectedFieldKey(null);
      setSelectedButtonSlotId(null);
      setMediaModal(null);
      setButtonModal(null);
      setInlineTextError(null);
    },
    [doc],
  );

  const handleRequestAddPage = useCallback(() => {
    if (mode !== "build" || doc.pages.length >= MAX_PAGES_V3) return;
    if (sidebar.collapsed) sidebar.toggle();
    setBuildWorkspaceTab("pages");
    setAddPageRequestNonce((n) => n + 1);
  }, [doc.pages.length, mode, sidebar]);

  // Undo / redo & section Escape deselection when focus is outside editable controls or open dialogs.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Escape") {
        if (
          mode === "build" &&
          selectedSectionId !== null &&
          !e.defaultPrevented &&
          insertRequest === null &&
          validMediaModal === null &&
          validButtonModal === null &&
          shareDoc === null &&
          !target?.closest?.("[role='dialog'], [role='alertdialog'], [role='menu']")
        ) {
          handleSelectCanvasSection(null);
        }
        return;
      }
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
  }, [
    undo,
    redo,
    mode,
    selectedSectionId,
    insertRequest,
    validMediaModal,
    validButtonModal,
    shareDoc,
    handleSelectCanvasSection,
  ]);

  return (
    <div
      className={`flex h-screen w-full flex-col bg-surface-page mobile:h-auto mobile:min-h-screen ${
        sidebar.dragging ? "cursor-col-resize select-none" : ""
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex min-h-14 w-full flex-none flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-solid border-border-subtle bg-surface-page px-4 py-2 mobile:px-3">
        <div className="flex min-w-0 flex-[1_1_8rem] items-center gap-3 mobile:flex-wrap mobile:gap-x-3 mobile:gap-y-1">
          <Link
            to="/"
            aria-label="Fastwebs"
            className="inline-flex flex-none items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring mobile:min-h-11"
          >
            <BrandLogo variant="responsive" tone="auto" size="sm" alt="" />
          </Link>
          <span className="h-5 w-px flex-none bg-border-subtle max-[1099px]:hidden" aria-hidden />
          <span className="flex-none max-[1099px]:hidden">
            <Primitives_Badge variant="brand" size="small">
              {doc.provenance.industryCategory}
            </Primitives_Badge>
          </span>
          <span className="h-5 w-px flex-none bg-border-subtle mobile:hidden" aria-hidden />
          <span
            data-testid="v3-editor-brand-name"
            className="min-w-[8rem] truncate text-web-small font-web-small font-medium text-text-primary"
          >
            {doc.brand.name || "Untitled Business"}
          </span>
        </div>

        <div className="flex flex-none items-center gap-2 mobile:order-last mobile:w-full mobile:justify-between">
          {autosave ? (
            <SaveStatusLabel
              status={saveStatus}
              onRetry={() => void autosave.retry()}
              onReloadConflict={persistence?.onReloadLatest}
              onSignIn={() =>
                navigate(buildSignInUrl(location.pathname, location.search, location.hash))
              }
            />
          ) : (
            <span
              role="status"
              title="Edits stay in memory during this development preview milestone and are not persisted."
              className="text-web-small font-web-small text-text-muted whitespace-nowrap"
            >
              In-memory preview · Not saved
            </span>
          )}
          <button
            type="button"
            className={iconButtonClass}
            onClick={undo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M7 4L3 8l4 4" />
              <path d="M3 8h8a5 5 0 010 10H8" />
            </svg>
          </button>
          <button
            type="button"
            className={iconButtonClass}
            onClick={redo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M13 4l4 4-4 4" />
              <path d="M17 8H9a5 5 0 000 10h3" />
            </svg>
          </button>
          {persistence ? (
            <Primitives_Button
              variant="outline"
              size="small"
              icon={<FeatherSend />}
              aria-label="Share preview"
              className="mobile:min-h-11 mobile:min-w-11"
              onClick={() => {
                endTyping();
                setShareDoc(doc);
              }}
            >
              <span className="mobile:sr-only">Share preview</span>
            </Primitives_Button>
          ) : null}
        </div>
        {persistence ? (
          <Primitives_Button
            className="flex-none"
            variant="primary"
            size="small"
            loading={publishingNav}
            disabled={publishingNav}
            onClick={async () => {
              if (!autosave || !autosave.hasUnsaved()) {
                navigate(`/editor/${persistence.websiteId}/publish`);
                return;
              }
              setPublishingNav(true);
              const synced = await autosave.flush();
              setPublishingNav(false);
              if (synced || !autosave.hasUnsaved()) {
                navigate(`/editor/${persistence.websiteId}/publish`);
              }
            }}
          >
            Publish
          </Primitives_Button>
        ) : null}
      </header>

      {shareDoc ? (
        <ShareDraftDialog
          open
          onOpenChange={(next) => {
            if (!next) setShareDoc(null);
          }}
          doc={shareDoc}
          ensureSaved={
            autosave
              ? async () => {
                  autosave.setLatest(shareDoc);
                  const ok = await autosave.flush();
                  if (ok || !autosave.hasUnsaved()) {
                    return { ok: true };
                  }
                  const latestStatus = autosave.getStatus();
                  return {
                    ok: false,
                    message:
                      latestStatus.kind === "error"
                        ? latestStatus.message
                        : "Pending website changes could not be saved before creating the preview.",
                  };
                }
              : undefined
          }
        />
      ) : null}

      {saveStatus.kind === "error" && (saveStatus.reason === "conflict" || saveStatus.reason === "auth") ? (
        <div
          role="alert"
          className="flex w-full flex-none flex-wrap items-center justify-between gap-3 border-b border-solid border-error-200 bg-error-50 px-4 py-2.5 text-web-small font-web-small text-error-900 dark:border-error-700/50 dark:bg-error-900/30 dark:text-error-200"
        >
          <span>{saveStatus.message}</span>
          {saveStatus.reason === "conflict" && persistence?.onReloadLatest ? (
            <Primitives_Button
              variant="outline"
              size="small"
              onClick={persistence.onReloadLatest}
            >
              Reload latest version
            </Primitives_Button>
          ) : saveStatus.reason === "auth" ? (
            <Primitives_Button
              variant="outline"
              size="small"
              onClick={() =>
                navigate(buildSignInUrl(location.pathname, location.search, location.hash))
              }
            >
              Sign in again
            </Primitives_Button>
          ) : null}
        </div>
      ) : null}

      {notice && noticeVisible ? (
        <div role="status" className="flex w-full flex-none items-center justify-between gap-4 border-b border-solid border-border-subtle bg-surface-subtle px-4 py-2 text-web-small font-web-small text-text-secondary">
          <span>{notice}</span>
          <button type="button" className="underline hover:text-text-primary" onClick={() => setNoticeVisible(false)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {inlineTextError ? (
        <div role="alert" className="flex w-full flex-none items-center justify-between gap-4 border-b border-solid border-error-200 bg-error-50 px-4 py-2 text-web-small font-web-small text-error-900 dark:border-error-700/50 dark:bg-error-900/30 dark:text-error-200">
          <span>{inlineTextError}</span>
          <button type="button" className="underline hover:text-error-700 dark:hover:text-error-100" onClick={() => setInlineTextError(null)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Workspace */}
      <div className="flex min-h-0 w-full flex-1 items-stretch mobile:flex-col">
        {/* Resizable collapsible sidebar */}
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
            {mode === "build" ? (
              <div className="flex w-full items-center gap-2">
                <div
                  role="group"
                  aria-label="Build tools"
                  className="flex flex-1 gap-1 rounded-lg bg-surface-muted p-1"
                >
                  {(["sections", "pages"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      aria-pressed={buildWorkspaceTab === tab}
                      className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                        buildWorkspaceTab === tab
                          ? "bg-surface-page text-text-primary shadow-sm"
                          : "text-text-muted hover:text-text-primary"
                      }`}
                      onClick={() => setBuildWorkspaceTab(tab)}
                    >
                      {tab === "sections" ? "Sections" : "Pages"}
                    </button>
                  ))}
                </div>
                <span className="-mr-1.5 flex flex-none items-center mobile:hidden">
                  <PanelToggle open onToggle={sidebar.toggle} />
                </span>
              </div>
            ) : (
              <div className="flex w-full items-center justify-between gap-2 border-b border-solid border-border-subtle pb-3">
                <p className="text-web-caption font-web-caption text-text-muted">
                  For full edit control, select BUILD mode
                </p>
                <span className="-mr-1.5 flex flex-none items-center mobile:hidden">
                  <PanelToggle open onToggle={sidebar.toggle} />
                </span>
              </div>
            )}

            {mode === "pitch" ? (
              <V3PitchPanel
                doc={doc}
                commit={commit}
                endTyping={endTyping}
                activePageId={activePageId}
                onSelectPage={handleSelectPage}
              />
            ) : buildWorkspaceTab === "pages" ? (
              <V3PagesPanel
                doc={doc}
                activePageId={activePageId}
                commit={commit}
                onSelectPage={handleSelectPage}
                createRequestNonce={addPageRequestNonce}
              />
            ) : (
              <V3BuildPanel
                doc={doc}
                pageId={activePageId}
                commit={commit}
                endTyping={endTyping}
                selectedId={selectedSectionId}
                selectedFieldKey={selectedFieldKey}
                focusSelectedField={selectionOrigin !== "canvas"}
                inspectorRequest={inspectorRequest}
                onSelect={handleSelectSection}
                prepareEnquiryVerification={autosave ? async () => {
                  autosave.setLatest(doc);
                  return await autosave.flush();
                } : undefined}
                onOpenDesign={() => setDesignOpen(true)}
              />
            )}
          </aside>
        </div>

        {/* Sidebar resize handle */}
        {!sidebar.collapsed && !sidebar.narrow ? (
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
        ) : null}

        {/* Preview Stage */}
        <main
          onClick={(e) => {
            if (mode !== "build" || selectedSectionId === null || e.defaultPrevented) return;
            const target = e.target as HTMLElement | null;
            if (
              target?.closest?.(
                "[data-v3-stage-controls], [data-v3-stage-frame], [role='menu'], [role='dialog'], [role='alertdialog']",
              )
            ) {
              return;
            }
            handleSelectCanvasSection(null);
          }}
          className={`flex min-h-0 min-w-0 grow shrink-0 basis-0 flex-col bg-surface-muted mobile:overflow-visible ${
            sidebar.dragging ? "pointer-events-none" : ""
          }`}
        >
          <div
            data-v3-stage-controls="true"
            className="relative z-10 grid w-full flex-none grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-solid border-border-subtle bg-surface-muted px-6 py-3 mobile:flex mobile:flex-wrap mobile:justify-between mobile:gap-y-2 mobile:px-4"
          >
            <div className="flex items-center gap-2 justify-self-start">
              {sidebar.collapsed ? <PanelToggle open={false} onToggle={sidebar.toggle} /> : null}
              <div
                role="group"
                aria-label="Editor mode"
                title={MODE_HINT[mode]}
                className="flex items-center gap-1 rounded-lg border border-solid border-border-subtle bg-surface-page p-1"
              >
                <button
                  type="button"
                  className={pillClass(mode === "pitch")}
                  aria-pressed={mode === "pitch"}
                  onClick={() => {
                    setMode("pitch");
                    setMediaModal(null);
                    setButtonModal(null);
                    setInlineTextError(null);
                  }}
                >
                  Pitch
                </button>
                <button
                  type="button"
                  className={pillClass(mode === "build")}
                  aria-pressed={mode === "build"}
                  onClick={() => setMode("build")}
                >
                  Build
                </button>
              </div>
              <ModeHelp />
            </div>

            <div className="flex items-center gap-2 justify-self-center">
              <V3PageSwitcher
                doc={doc}
                pageId={activePageId}
                showAddPage={mode === "build"}
                canAddPage={doc.pages.length < MAX_PAGES_V3}
                onSelect={handleSelectPage}
                onAddPage={handleRequestAddPage}
              />
            </div>

            <div className="flex items-center gap-2 justify-self-end">
              <Segmented
                label="Preview device"
                value={viewport}
                options={VIEWPORT_OPTIONS}
                onChange={setViewport}
              />
              <button
                type="button"
                className={`${iconButtonClass} ${designOpen ? "bg-surface-muted text-text-primary" : ""}`}
                onClick={() => setDesignOpen((open) => !open)}
                aria-label="Theme"
                aria-expanded={designOpen}
                aria-controls="theme-panel"
                title="Theme"
              >
                <FeatherPalette />
              </button>
            </div>
          </div>

          <div
            ref={mainRef}
            className="scroll-slim flex min-h-0 w-full flex-1 flex-col items-start overflow-x-hidden overflow-y-auto px-6 pb-4 pt-3 mobile:overflow-visible mobile:px-4"
          >
            <div
              data-v3-stage-frame="true"
              className={
                viewport !== "mobile"
                  ? "w-full shrink-0 overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page shadow-md"
                  : "w-full shrink-0"
              }
            >
              <V3PreviewFrame
                doc={doc}
                pageId={activePageId}
                viewport={viewport}
                selectable={mode === "build"}
                selectedSectionId={mode === "build" ? selectedSectionId : null}
                selectedFieldKey={mode === "build" ? selectedFieldKey : null}
                selectedButtonSlotId={mode === "build" ? selectedButtonSlotId : null}
                onSelectSection={handleSelectCanvasSection}
                onSectionAction={handleCanvasAction}
                onSectionReorder={handleCanvasReorder}
                onInlineTextChange={handleInlineTextChange}
                onInlineTextError={setInlineTextError}
                onMediaAction={handleMediaAction}
                onButtonOpen={handleButtonOpen}
                onDecorationAction={handleDecorationAction}
                onPageChange={handleSelectPage}
              />
            </div>
          </div>
        </main>

        {/* Right-side theme & typography drawer */}
        {designOpen ? (
          <aside
            id="theme-panel"
            aria-label="Theme and typography"
            className="flex h-full w-[360px] flex-none flex-col border-l border-solid border-border-subtle bg-surface-subtle mobile:h-[70vh] mobile:w-full mobile:border-l-0 mobile:border-t"
          >
            <div className="flex flex-none items-center justify-between gap-2 border-b border-solid border-border-subtle px-6 pt-4 pb-0 mobile:px-4">
              <div
                role="tablist"
                aria-label="Theme and typography"
                className="flex items-end gap-5"
              >
                {(
                  [
                    { id: "theme", label: "Theme" },
                    { id: "typography", label: "Typography" },
                  ] as const
                ).map((t) => {
                  const active = designTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      id={`v3-theme-tab-${t.id}`}
                      aria-selected={active}
                      aria-controls={`v3-theme-tabpanel-${t.id}`}
                      onClick={() => setDesignTab(t.id)}
                      className={`font-heading-2 text-[19px] leading-6 tracking-[-0.015em] whitespace-nowrap shrink-0 pb-3.5 -mb-px border-b-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:rounded-sm ${
                        active
                          ? "border-text-primary font-semibold text-text-primary"
                          : "border-transparent font-medium text-text-muted hover:border-border-strong hover:text-text-secondary"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-none items-center gap-1 pb-2.5">
                {designChanged ? (
                  <button
                    type="button"
                    className={iconButtonClass}
                    onClick={() =>
                      commit(
                        (d) =>
                          updateDesign(d, {
                            theme: initialDesign.theme,
                            paletteId: initialDesign.paletteId,
                            brandTheme: initialDesign.brandTheme,
                            fontPairingId: initialDesign.fontPairingId,
                            headingFont: initialDesign.headingFont,
                            typography: initialDesign.typography,
                          }),
                        null,
                      )
                    }
                    aria-label="Reset theme"
                    title="Reset theme"
                  >
                    <FeatherRotateCcw className="h-4 w-4" aria-hidden />
                  </button>
                ) : null}
                <button
                  type="button"
                  className={iconButtonClass}
                  onClick={() => setDesignOpen(false)}
                  aria-label="Close theme panel"
                  title="Close theme panel"
                >
                  <FeatherX />
                </button>
              </div>
            </div>
            <div
              role="tabpanel"
              id={`v3-theme-tabpanel-${designTab}`}
              aria-labelledby={`v3-theme-tab-${designTab}`}
              className="scroll-slim flex min-h-0 grow flex-col overflow-y-auto px-6 pb-6 pt-4 mobile:px-4"
            >
              <V3DesignPanel
                doc={doc}
                initialDesign={initialDesign}
                commit={commit}
                tab={designTab}
                activePageId={activePageId}
                showWebsiteMotion={mode === "build"}
                showAdvancedTypography={mode === "build"}
              />
            </div>
          </aside>
        ) : null}
      </div>
      {mode === "build" && insertRequest?.pageId === activePageId ? (
        <V3SectionChooser
          doc={doc}
          onClose={() => setInsertRequest(null)}
          onChoose={chooseCanvasSection}
        />
      ) : null}
      {validMediaModal ? (
        <V3ContextualMediaDialog
          key={`${validMediaModal.mode}:${validMediaModal.pageId}:${validMediaModal.target.sectionId}:${validMediaModal.target.field}:${validMediaModal.target.itemId ?? ""}:${validMediaModal.target.itemField ?? ""}`}
          mode={validMediaModal.mode}
          doc={doc}
          target={validMediaModal.target}
          onClose={() => setMediaModal(null)}
          onApply={(nextAsset) => {
            endTyping();
            commit(
              (current) =>
                applyMedia(
                  current,
                  {
                    ...validMediaModal.target,
                    previous: validMediaModal.target.value,
                    next: nextAsset,
                  },
                  isMediaRemovable(current, validMediaModal.target),
                ),
              null,
            );
            setMediaModal(null);
          }}
        />
      ) : null}
      {validButtonModal ? (
        <V3ContextualButtonDialog
          key={`${validButtonModal.address.pageId}:${validButtonModal.address.sectionId}:${validButtonModal.address.slotId}:${validButtonModal.tab}:${validButtonModal.snapshot}`}
          doc={doc}
          address={validButtonModal.address}
          initialTab={validButtonModal.tab}
          previousSnapshot={validButtonModal.snapshot}
          onClose={() => setButtonModal(null)}
          onApply={({ doc: nextDoc, changed, removed }) => {
            if (changed) {
              endTyping();
              commit(() => nextDoc, null);
            }
            if (removed) {
              setSelectedButtonSlotId(null);
              setSelectedFieldKey(null);
            }
            setButtonModal(null);
          }}
        />
      ) : null}
    </div>
  );
}
