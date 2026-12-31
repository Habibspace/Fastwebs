import { reconcileV3Typography } from "../../v3/typography";
import { V3EnquiryDeliveryControls } from "./V3EnquiryDeliveryControls";
// Universal, schema-driven Build Mode panel for WebsiteDocumentV3.
// Matches the standard BuildPanel visual motive (Sections navigator with indented inline editor,
// dashed Add section card, and Website heading typography) while reusing v3 build helpers,
// document operations, and shared SchemaSectionControls for every registered + renderable component.

import { loadTemplateBlueprint } from "@/templates/loadBlueprint";
import { preferredScrollBehavior } from "../../scrollBehavior";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Primitives_Button } from "@/ui";
import { HEADING_FONTS, type Choice } from "../../style";
import type { SiteHeadingFont } from "../../sharedTypes";
import {
  addSection,
  buildStarterDataForVariant,
  defaultV3Registry,
  discoverBuildAddableSections,
  duplicateSection,
  findV3SectionById,
  listV3BuildSections,
  moveSection,
  moveSectionToIndex,
  removeSection,
  selectAfterV3SectionRemoval,
  updateDesign,
  updateSectionData,
  type TemplateBlueprintV3,
  type V3ComponentRegistry,
  type WebsiteDocumentV3,
} from "../../v3";
import type { V3RendererRegistry } from "../../v3/renderRegistry";
import { defaultV3RendererRegistry } from "../../v3/starterRenderers";
import {
  SchemaButtonGroupsEditor,
  SchemaButtonsEditor,
  SchemaContentFieldsEditor,
  SchemaFieldGroup,
  SchemaLayoutOptionsEditor,
  SchemaMobileActionBarEditor,
  SchemaNavigationEditor,
  SchemaPageChromeModeEditor,
  SchemaSectionStyleEditor,
  SchemaVariantSelector,
} from "../../v3/studio/SchemaSectionControls";
import { parseDecorationFieldKey } from "../../v3/preview/decorationControls";
import { globalTextField } from "../../v3/preview/globalText";
import { BrandIdentityControl, BrandInputControl, BrandSocialControls } from "./V3BrandControls";
import { ChoiceRow } from "../ChoiceRow";
import type { V3Commit } from "./useV3Document";

type InspectorSubTab = "content" | "layout" | "style";

const smallButtonClass =
  "h-7 rounded-md border border-solid border-border-subtle bg-surface-page px-2.5 text-[12px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap";
const reorderButtonClass =
  "flex h-7 w-7 flex-none items-center justify-center rounded-md border border-solid border-border-subtle bg-surface-page text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-30";
const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-solid border-border-strong bg-surface-page px-2.5 text-[13px] leading-5 text-text-primary transition-colors hover:border-text-muted focus:border-focus-ring focus:outline-none";
const sectionTitle = "text-web-small font-web-small font-medium text-text-primary";

function ConfirmDeleteDialog({
  sectionLabel,
  onConfirm,
  onCancel,
}: {
  sectionLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-label={`Remove ${sectionLabel}`}
      className="flex w-full flex-col gap-2.5 rounded-lg border border-solid border-border-strong bg-surface-subtle/70 p-3"
    >
      <span className="text-[12px] leading-4 text-text-primary">
        Delete the {sectionLabel} section and its content? You can undo this with Undo.
      </span>
      <div className="flex gap-2">
        <Primitives_Button size="small" variant="primary" onClick={onConfirm}>
          Delete section
        </Primitives_Button>
        <Primitives_Button size="small" variant="secondary" onClick={onCancel}>
          Cancel
        </Primitives_Button>
      </div>
    </div>
  );
}

export interface V3BuildPanelProps {
  doc: WebsiteDocumentV3;
  pageId: string;
  commit: V3Commit;
  endTyping: () => void;
  selectedId: string | null;
  selectedFieldKey: string | null;
  focusSelectedField?: boolean;
  inspectorRequest?: { tab: InspectorSubTab } | null;
  onSelect: (sectionId: string | null, fieldKey?: string | null) => void;
  onOpenDesign?: () => void;
  prepareEnquiryVerification?: () => Promise<boolean>;
  schemaRegistry?: V3ComponentRegistry;
  rendererRegistry?: V3RendererRegistry;
}

export function V3BuildPanel({
  doc,
  pageId,
  commit,
  endTyping,
  selectedId,
  selectedFieldKey,
  focusSelectedField = true,
  inspectorRequest,
  onSelect,
  prepareEnquiryVerification,
  schemaRegistry = defaultV3Registry,
  rendererRegistry = defaultV3RendererRegistry,
}: V3BuildPanelProps) {
  const addableGroups = useMemo(
    () => discoverBuildAddableSections(schemaRegistry, rendererRegistry),
    [schemaRegistry, rendererRegistry],
  );

  const [newType, setNewType] = useState<string>(() => addableGroups[0]?.type ?? "");
  const [newVariantId, setNewVariantId] = useState<string>(
    () => addableGroups[0]?.variants[0]?.variantId ?? "",
  );
  const [subTab, setSubTab] = useState<InspectorSubTab>("content");
  const [prevInspectorRequest, setPrevInspectorRequest] = useState<{ tab: InspectorSubTab } | null>(null);
  if (inspectorRequest !== prevInspectorRequest) {
    setPrevInspectorRequest(inspectorRequest ?? null);
    if (inspectorRequest) setSubTab(inspectorRequest.tab);
  }
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [dragSectionId, setDragSectionId] = useState<string | null>(null);
  const [dropBodyIndex, setDropBodyIndex] = useState<number | null>(null);
  const [brandOpen, setBrandOpen] = useState(false);

  const activeGlobalField = selectedFieldKey ? globalTextField(selectedFieldKey) : null;
  const activeBrandLogo = selectedFieldKey === "brand.logo";
  const brandTriggerKey = activeBrandLogo ? "logo" : activeGlobalField;
  const [prevBrandTriggerKey, setPrevBrandTriggerKey] = useState(brandTriggerKey);
  if (brandTriggerKey !== prevBrandTriggerKey) {
    setPrevBrandTriggerKey(brandTriggerKey);
    if (brandTriggerKey) setBrandOpen(true);
  }

  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const effectiveNewGroup =
    addableGroups.find((g) => g.type === newType) ?? addableGroups[0];
  const effectiveNewVariant =
    effectiveNewGroup?.variants.find((v) => v.variantId === newVariantId) ??
    effectiveNewGroup?.variants[0];

  const summaries = useMemo(
    () => listV3BuildSections(doc, pageId, schemaRegistry),
    [doc, pageId, schemaRegistry],
  );

  const activePage = useMemo(
    () => doc.pages.find((p) => p.id === pageId) ?? doc.pages[0],
    [doc, pageId],
  );
  const activePageId = activePage?.id ?? pageId;

  const selectedEntry = useMemo(
    () => findV3SectionById(doc, activePageId, selectedId),
    [doc, activePageId, selectedId],
  );

  // Fetch defaults only for the selected film, including after reopening a saved website.
  const filmTemplateId = selectedEntry?.section.type === "core.hero" &&
    selectedEntry.section.variant === "cinematic-video" ? doc.provenance.blueprintId : null;
  const [filmTemplate, setFilmTemplate] = useState<TemplateBlueprintV3 | null>(null);
  useEffect(() => {
    if (!filmTemplateId) return;
    let active = true;
    void loadTemplateBlueprint(filmTemplateId).then((entry) => {
      if (active) setFilmTemplate(entry?.blueprint ?? null);
    }).catch(() => {
      if (active) setFilmTemplate(null);
    });
    return () => { active = false; };
  }, [filmTemplateId]);

  const templateFilm = filmTemplateId && filmTemplate?.id === filmTemplateId
    ? filmTemplate.pages.find((page) => page.id === activePageId)?.sections.find(
        (section) => section.id === selectedId && section.type === "core.hero" && section.variant === "cinematic-video",
      )
    : undefined;

  // Clear pending delete prompt when switching selection/page.
  const [prevSelectedKey, setPrevSelectedKey] = useState(`${activePageId}:${selectedId ?? ""}`);
  const currentSelectedKey = `${activePageId}:${selectedId ?? ""}`;
  if (currentSelectedKey !== prevSelectedKey) {
    setPrevSelectedKey(currentSelectedKey);
    if (pendingDeleteId !== null) setPendingDeleteId(null);
    if (selectedFieldKey && !parseDecorationFieldKey(selectedFieldKey)) setSubTab("content");
  }

  // Also switch to Content when clicking a field/image inside an already-selected section.
  const [prevFieldKey, setPrevFieldKey] = useState<string | null>(selectedFieldKey);
  if (selectedFieldKey !== prevFieldKey) {
    setPrevFieldKey(selectedFieldKey);
    if (selectedFieldKey && !parseDecorationFieldKey(selectedFieldKey)) setSubTab("content");
  }

  const prevScrollSectionIdRef = useRef<string | null>(null);

  useEffect(() => {
    const prevId = prevScrollSectionIdRef.current;
    prevScrollSectionIdRef.current = selectedId;
    if (selectedId && selectedId !== prevId && !selectedFieldKey) {
      rowRefs.current[selectedId]?.scrollIntoView({ block: "start", behavior: preferredScrollBehavior() });
    }
  }, [selectedId, selectedFieldKey]);

  const handleSelectAddType = (type: string) => {
    setNewType(type);
    const group = addableGroups.find((g) => g.type === type);
    setNewVariantId(group?.variants[0]?.variantId ?? "");
  };

  const handleAddSection = () => {
    if (!effectiveNewGroup || !effectiveNewVariant) return;
    const prevIds = new Set(activePage?.sections.map((s) => s.id) ?? []);
    const starterData = buildStarterDataForVariant(
      effectiveNewGroup.type,
      effectiveNewVariant.variantId,
      schemaRegistry,
      doc,
    );
    const nextDoc = addSection(doc, activePageId, effectiveNewGroup.type, effectiveNewVariant.variantId, {
      starterData,
      registry: schemaRegistry,
    });
    if (nextDoc === doc) return;
    commit(() => nextDoc, null);

    const nextPage = nextDoc.pages.find((p) => p.id === activePageId);
    const added = nextPage?.sections.find((s) => !prevIds.has(s.id));
    if (added) {
      setSubTab("content");
      onSelect(added.id, null);
    }
  };

  const handleDuplicate = (sectionId: string) => {
    const prevIds = new Set(activePage?.sections.map((s) => s.id) ?? []);
    const nextDoc = duplicateSection(doc, activePageId, sectionId, schemaRegistry);
    if (nextDoc === doc) return;
    commit(() => nextDoc, null);

    const nextPage = nextDoc.pages.find((p) => p.id === activePageId);
    const created = nextPage?.sections.find((s) => !prevIds.has(s.id));
    if (created) {
      onSelect(created.id, null);
    }
  };

  const handleRemove = (sectionId: string) => {
    const nextDoc = removeSection(doc, activePageId, sectionId);
    if (nextDoc === doc) return;
    commit(() => nextDoc, null);
    const nextSelected = selectAfterV3SectionRemoval(doc, nextDoc, activePageId, sectionId);
    onSelect(nextSelected, null);
    setPendingDeleteId(null);
  };

  const handleDropOnBodyIndex = (targetIndex: number) => {
    if (dragSectionId) {
      commit((d) => moveSectionToIndex(d, activePageId, dragSectionId, targetIndex), null);
    }
    setDragSectionId(null);
    setDropBodyIndex(null);
  };

  return (
    <>
      {/* Navigator */}
      <ol
        aria-label="Page sections"
        className="flex w-full flex-col gap-1.5"
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropBodyIndex(null);
        }}
      >
        {summaries.map((summary) => {
          const isOpen = selectedId === summary.id && selectedEntry?.section.id === summary.id;
          const comp = schemaRegistry.getComponent(summary.type);
          const variant = schemaRegistry.getVariant(summary.type, summary.variantId);
          const isDropTarget =
            !summary.isGlobal && dragSectionId !== null && dropBodyIndex === summary.bodyIndex;
          const subtitle = summary.isGlobal
            ? summary.hiddenOnPage
              ? "Global · Hidden on this page"
              : "Global"
            : summary.variantLabel;

          return (
            <li
              key={summary.id}
              ref={(el) => {
                rowRefs.current[summary.id] = el;
              }}
              onDragOver={
                !summary.isGlobal
                  ? (e) => {
                      if (!dragSectionId) return;
                      e.preventDefault();
                      setDropBodyIndex(summary.bodyIndex);
                    }
                  : undefined
              }
              onDrop={
                !summary.isGlobal
                  ? (e) => {
                      e.preventDefault();
                      handleDropOnBodyIndex(summary.bodyIndex);
                    }
                  : undefined
              }
              className={`relative ${isDropTarget ? "before:absolute before:-top-px before:left-0 before:right-0 before:h-0.5 before:bg-focus-ring" : ""}`}
            >
              {/* Unified Section Card (header + full-width inline editor when active) */}
              <div
                className={`overflow-hidden rounded-xl border border-solid transition-colors ${
                  isOpen
                    ? "border-border-strong bg-surface-page shadow-sm"
                    : "border-border-subtle bg-surface-page hover:border-border-strong"
                } ${dragSectionId === summary.id ? "opacity-50" : ""}`}
              >
                <div
                  className={`flex w-full items-center gap-2 px-2.5 py-2 ${
                    isOpen ? "border-b border-solid border-border-subtle bg-surface-subtle/80" : ""
                  }`}
                >
                  <span
                    role="img"
                    aria-label={summary.isGlobal ? "Fixed position" : `Drag to reorder ${summary.componentLabel}`}
                    title={summary.isGlobal ? "Header and footer stay in place" : "Drag to reorder"}
                    draggable={!summary.isGlobal}
                    onDragStart={
                      !summary.isGlobal
                        ? (e) => {
                            setDragSectionId(summary.id);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", summary.id);
                          }
                        : undefined
                    }
                    onDragEnd={() => {
                      setDragSectionId(null);
                      setDropBodyIndex(null);
                    }}
                    className={`flex flex-none select-none items-center justify-center px-0.5 text-text-disabled ${
                      summary.isGlobal ? "opacity-30" : "cursor-grab hover:text-text-muted active:cursor-grabbing"
                    }`}
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                      <circle cx="5.5" cy="3.5" r="1.1" />
                      <circle cx="10.5" cy="3.5" r="1.1" />
                      <circle cx="5.5" cy="8" r="1.1" />
                      <circle cx="10.5" cy="8" r="1.1" />
                      <circle cx="5.5" cy="12.5" r="1.1" />
                      <circle cx="10.5" cy="12.5" r="1.1" />
                    </svg>
                  </span>

                  <button
                    type="button"
                    aria-current={isOpen ? "true" : undefined}
                    aria-expanded={isOpen}
                    onClick={() => {
                      if (isOpen) {
                        onSelect(null, null);
                      } else {
                        setSubTab("content");
                        onSelect(summary.id, null);
                      }
                    }}
                    className="flex min-w-0 flex-1 flex-col items-start text-left"
                  >
                    <span className="w-full truncate text-[13px] leading-[18px] font-medium text-text-primary">
                      {summary.componentLabel}
                    </span>
                    <span className="w-full truncate text-[11px] leading-4 text-text-muted">{subtitle}</span>
                  </button>

                  <button
                    type="button"
                    aria-label={`Move ${summary.componentLabel} up`}
                    title={summary.isGlobal ? "Header and footer stay in place" : "Move up"}
                    className={reorderButtonClass}
                    disabled={summary.isGlobal || !summary.canMoveUp}
                    onClick={() =>
                      commit((d) => moveSection(d, activePageId, summary.id, -1), null)
                    }
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M8 12.5V3.5" />
                      <path d="M4.5 7L8 3.5 11.5 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${summary.componentLabel} down`}
                    title={summary.isGlobal ? "Header and footer stay in place" : "Move down"}
                    className={reorderButtonClass}
                    disabled={summary.isGlobal || !summary.canMoveDown}
                    onClick={() =>
                      commit((d) => moveSection(d, activePageId, summary.id, 1), null)
                    }
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M8 3.5v9" />
                      <path d="M4.5 9L8 12.5 11.5 9" />
                    </svg>
                  </button>
                </div>

                {/* Full-width Schema-Driven Section Inspector */}
                {isOpen && selectedEntry && comp && variant ? (
                  <div className="flex w-full flex-col gap-4 p-3.5">
                    {/* Section Inspector Sub-tabs */}
                    <div
                      role="tablist"
                      aria-label="Section properties"
                      className="grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1"
                    >
                      {(
                        [
                          { id: "content", label: "Content" },
                          { id: "layout", label: "Layout" },
                          { id: "style", label: "Style" },
                        ] as const
                      ).map((tab) => {
                        const active = subTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => {
                              setSubTab(tab.id);
                              if (tab.id !== "content" && selectedFieldKey) {
                                onSelect(summary.id, null);
                              }
                            }}
                            className={`rounded-md py-1.5 text-[12px] leading-4 transition-all whitespace-nowrap ${
                              active
                                ? "bg-surface-page font-medium text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                                : "font-normal text-text-muted hover:text-text-primary"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                  {subTab === "content" ? (
                    <div className="space-y-4">
                      {selectedEntry.role === "body" && <V3EnquiryDeliveryControls key={selectedEntry.section.id}
                        doc={doc} pageId={activePageId} section={selectedEntry.section} commit={commit}
                        prepareVerification={prepareEnquiryVerification} />}
                      <SchemaContentFieldsEditor
                        doc={doc}
                        pageId={activePageId}
                        section={selectedEntry.section}
                        role={selectedEntry.role}
                        variant={variant}
                        schemaRegistry={schemaRegistry}
                        appearance="editor"
                        focusedFieldKey={selectedFieldKey}
                        focusOnSelect={focusSelectedField}
                        onFocusField={(fk) => onSelect(summary.id, fk)}
                        commit={commit}
                        onEndTyping={endTyping}
                      />

                      {templateFilm && (
                        <button
                          type="button"
                          className={smallButtonClass}
                          onClick={() => {
                            endTyping();
                            commit((current) => {
                              const active = findV3SectionById(current, activePageId, templateFilm.id)?.section;
                              if (current.provenance.blueprintId !== filmTemplateId ||
                                  active?.type !== templateFilm.type || active.variant !== templateFilm.variant) return current;
                              const withVideo = updateSectionData(current, activePageId, templateFilm.id,
                                "videoUrl", templateFilm.data.videoUrl, schemaRegistry);
                              return updateSectionData(withVideo, activePageId, templateFilm.id,
                                "media", templateFilm.data.media, schemaRegistry);
                            }, null);
                          }}
                        >
                          Restore template media
                        </button>
                      )}

                      {selectedEntry.role === "header" ||
                      (selectedEntry.role === "footer" &&
                        (!Array.isArray(selectedEntry.section.data.quickLinks) ||
                          selectedEntry.section.data.quickLinks.length === 0)) ? (
                        <SchemaFieldGroup title="Navigation" appearance="editor">
                          <SchemaNavigationEditor
                            doc={doc}
                            schemaRegistry={schemaRegistry}
                            appearance="editor"
                            isMinimal={
                              selectedEntry.role === "header"
                                ? selectedEntry.section.variant === "minimal" ||
                                  activePage?.chrome?.header === "minimal"
                                : activePage?.chrome?.footer === "minimal"
                            }
                            note={
                              selectedEntry.role === "footer"
                                ? "Shared with your site header navigation (no footer quick links set)."
                                : "Shared across header and footer when no footer quick links are set."
                            }
                            focusedFieldKey={selectedFieldKey}
                            focusOnSelect={focusSelectedField}
                            onFocusField={(fk) => onSelect(summary.id, fk)}
                            commit={commit}
                            onEndTyping={endTyping}
                          />
                        </SchemaFieldGroup>
                      ) : null}
                    </div>
                  ) : null}

                  {subTab === "layout" ? (
                    <div className="space-y-4">
                      <SchemaFieldGroup title="Layout" appearance="editor">
                        <SchemaVariantSelector
                          doc={doc}
                          pageId={activePageId}
                          section={selectedEntry.section}
                          role={selectedEntry.role}
                          variant={variant}
                          allVariants={comp.variants}
                          schemaRegistry={schemaRegistry}
                          appearance="editor"
                          commit={commit}
                        />
                      </SchemaFieldGroup>

                      {selectedEntry.role === "header" || selectedEntry.role === "footer" ? (
                        <SchemaFieldGroup title="Page Display" appearance="editor">
                          <SchemaPageChromeModeEditor
                            doc={doc}
                            pageId={activePageId}
                            role={selectedEntry.role}
                            appearance="editor"
                            allowHidden
                            commit={commit}
                          />
                        </SchemaFieldGroup>
                      ) : null}

                      {selectedEntry.role === "header" ? (
                        <SchemaMobileActionBarEditor
                          doc={doc}
                          schemaRegistry={schemaRegistry}
                          commit={commit}
                          onEndTyping={endTyping}
                        />
                      ) : null}

                      {variant.options && variant.options.length > 0 ? (
                        <SchemaFieldGroup title="Layout Options" appearance="editor">
                          <SchemaLayoutOptionsEditor
                            pageId={activePageId}
                            section={selectedEntry.section}
                            role={selectedEntry.role}
                            variant={variant}
                            schemaRegistry={schemaRegistry}
                            appearance="editor"
                            commit={commit}
                          />
                        </SchemaFieldGroup>
                      ) : null}

                      {variant.buttonGroups && variant.buttonGroups.length > 0 ? (
                        <SchemaFieldGroup title="Button Groups" appearance="editor">
                          <SchemaButtonGroupsEditor
                            pageId={activePageId}
                            section={selectedEntry.section}
                            role={selectedEntry.role}
                            variant={variant}
                            schemaRegistry={schemaRegistry}
                            appearance="editor"
                            commit={commit}
                          />
                        </SchemaFieldGroup>
                      ) : null}

                      {variant.buttons && variant.buttons.length > 0 ? (
                        <SchemaFieldGroup title="Buttons" appearance="editor">
                          <SchemaButtonsEditor
                            doc={doc}
                            pageId={activePageId}
                            section={selectedEntry.section}
                            role={selectedEntry.role}
                            variant={variant}
                            schemaRegistry={schemaRegistry}
                            appearance="editor"
                            commit={commit}
                            onEndTyping={endTyping}
                          />
                        </SchemaFieldGroup>
                      ) : null}
                    </div>
                  ) : null}

                  {subTab === "style" ? (
                    <SchemaFieldGroup title="Appearance" appearance="editor">
                      <SchemaSectionStyleEditor
                        pageId={activePageId}
                        section={selectedEntry.section}
                        role={selectedEntry.role}
                        appearance="editor"
                        showEntrance
                        commit={commit}
                      />
                    </SchemaFieldGroup>
                  ) : null}

                    {/* Section actions, quiet and below the content they act on */}
                    <div className="border-t border-solid border-border-subtle pt-3">
                      {summary.isGlobal ? (
                        <p className="text-[12px] leading-[1.45] text-text-muted">
                          This global {summary.role} is shared across every page of your website.
                        </p>
                      ) : pendingDeleteId === summary.id ? (
                        <ConfirmDeleteDialog
                          sectionLabel={summary.componentLabel}
                          onConfirm={() => handleRemove(summary.id)}
                          onCancel={() => setPendingDeleteId(null)}
                        />
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className={smallButtonClass}
                            disabled={!summary.canDuplicate}
                            title={summary.canDuplicate ? "Duplicate this section" : "Cannot duplicate this section"}
                            onClick={() => handleDuplicate(summary.id)}
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            className={smallButtonClass}
                            disabled={!summary.canRemove}
                            title={summary.canRemove ? "Delete this section" : "Cannot delete this section"}
                            onClick={() => setPendingDeleteId(summary.id)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {!selectedEntry && selectedId ? (
        <div className="flex w-full flex-col gap-1 rounded-xl border border-dashed border-border-strong bg-surface-page/70 p-3.5">
          <span className={sectionTitle}>That section is no longer on the page</span>
        </div>
      ) : null}

      {/* Add */}
      <div role="separator" aria-hidden className="h-px w-full flex-none bg-border-subtle" />
      <div className="flex w-full flex-col gap-2.5 rounded-xl border border-dashed border-border-strong bg-surface-page/70 p-3.5">
        <span className={sectionTitle}>Add section</span>
        {addableGroups.length === 0 ? (
          <span className="text-web-small text-text-muted">No renderable sections are registered.</span>
        ) : (
          <>
            <select
              id="v3-add-section-type"
              aria-label="Add section type"
              value={effectiveNewGroup?.type ?? ""}
              onChange={(e) => handleSelectAddType(e.target.value)}
              className={selectClass}
            >
              {addableGroups.map((group) => (
                <option key={group.type} value={group.type}>
                  {group.label}
                </option>
              ))}
            </select>
            {effectiveNewGroup && effectiveNewGroup.variants.length > 0 ? (
              <select
                id="v3-add-section-variant"
                aria-label="Add section layout"
                value={effectiveNewVariant?.variantId ?? ""}
                onChange={(e) => setNewVariantId(e.target.value)}
                className={selectClass}
              >
                {effectiveNewGroup.variants.map((v) => (
                  <option key={v.variantId} value={v.variantId}>
                    {v.label}
                  </option>
                ))}
              </select>
            ) : null}
            <Primitives_Button
              variant="secondary"
              size="small"
              onClick={handleAddSection}
              disabled={!effectiveNewGroup || !effectiveNewVariant}
            >
              Add section above the footer
            </Primitives_Button>
          </>
        )}
      </div>

      {/* Business information shared across header, footer, contact, and {{tokens}} */}
      <div role="separator" aria-hidden className="h-px w-full flex-none bg-border-subtle" />
      <div className="w-full overflow-hidden rounded-xl border border-solid border-border-subtle bg-surface-page">
        <button
          type="button"
          aria-expanded={brandOpen}
          onClick={() => setBrandOpen((open) => !open)}
          className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-subtle/60 ${
            brandOpen ? "border-b border-solid border-border-subtle bg-surface-subtle/80" : ""
          }`}
        >
          <div className="flex min-w-0 flex-col">
            <span className={sectionTitle}>Business information</span>
            <span className="text-[11px] leading-4 text-text-muted">
              Shared across header, footer &amp; contact
            </span>
          </div>
          <svg
            className={`h-4 w-4 flex-none text-text-muted transition-transform ${brandOpen ? "rotate-180" : ""}`}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>

        {brandOpen ? (
          <div className="flex w-full flex-col gap-3.5 p-3.5">
            <BrandIdentityControl
              doc={doc}
              commit={commit}
              endTyping={endTyping}
              highlighted={activeBrandLogo}
            />
            <BrandInputControl
              fieldKey="name"
              label="Business Name"
              placeholder="e.g. Your business name"
              highlighted={activeGlobalField === "name"}
              focusWhenHighlighted={focusSelectedField}
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
            <BrandInputControl
              fieldKey="phone"
              label="Telephone"
              placeholder="555-0123"
              type="tel"
              highlighted={activeGlobalField === "phone"}
              focusWhenHighlighted={focusSelectedField}
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
            <BrandInputControl
              fieldKey="whatsapp"
              label="Business WhatsApp"
              placeholder="+91 98765 43210"
              type="tel"
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
            <BrandInputControl
              fieldKey="email"
              label="Email"
              placeholder="hello@yourbusiness.com"
              type="email"
              highlighted={activeGlobalField === "email"}
              focusWhenHighlighted={focusSelectedField}
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
            <BrandInputControl
              fieldKey="address"
              label="Address"
              placeholder="Street address, city, postal code"
              multiline
              highlighted={activeGlobalField === "address"}
              focusWhenHighlighted={focusSelectedField}
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
            <BrandInputControl
              fieldKey="hours"
              label="Hours"
              placeholder="Monday – Friday · 9:00 AM – 6:00 PM"
              multiline
              highlighted={activeGlobalField === "hours"}
              focusWhenHighlighted={focusSelectedField}
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
            <BrandSocialControls doc={doc} commit={commit} endTyping={endTyping} />
          </div>
        ) : null}
      </div>

      {/* Website-wide heading typeface matching BuildPanel */}
      <div className="flex w-full flex-col gap-3">
        <span className={sectionTitle}>Website</span>
        <ChoiceRow
          label="Heading typeface"
          value={doc.design.headingFont ?? "template"}
          choices={[
            { id: "template", label: "Template", description: "The pairing's own choice" } as Choice<string>,
            ...HEADING_FONTS,
          ]}
          onPick={(id) =>
            commit(
              (d) =>
                updateDesign(d, {
                  headingFont: id === "template" ? undefined : (id as SiteHeadingFont),
                  typography: reconcileV3Typography(
                    { ...d.design, headingFont: id === "template" ? undefined : (id as SiteHeadingFont) },
                    { displayFontId: undefined, headingFontId: undefined, displayWeight: undefined, headingWeight: undefined },
                  ),
                }),
              null,
            )
          }
        />
      </div>
    </>
  );
}
