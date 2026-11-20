// Build Mode: section-level control over the same document Pitch Mode edits.
//   Navigator      every section in page order. Click a section to open its editor right under its row; click it again to close.
//                  Drag the handle (or use the arrows) to reorder.
//   Selected       layout (variant) choice, content fields, appearance and actions for one section, shown inline under its row.
//   Add / website  add from the registry; website-wide typography; reset.
// Every change goes through the typed document operations, so nothing here can write an invalid document.

import React, { useEffect, useRef, useState } from "react";
import { Primitives_Button } from "@/ui";
import {
  FIXED_TYPES,
  addSection,
  canRemove,
  changeVariant,
  duplicateSection,
  moveSection,
  moveSectionToSlot,
  removeSection,
  resetSection,
  resetSite,
  setHeadingFont,
  setSectionStyle,
  updateSectionProp,
} from "../document";
import { ICON_CHOICES, SECTION_REGISTRY, VARIANT_DESCRIPTIONS, getVariant } from "../registry";
import { HEADING_FONTS, SECTION_SPACINGS, SECTION_TONES, type Choice } from "../style";
import { safeImageUrl } from "../urls";
import type { PropSpec, SectionInstance, SectionType, SiteDocument } from "../types";
import { groupFields, sectionLabels, selectionAfterRemoval } from "./buildModel";
import { ButtonControls } from "./ButtonControls";
import { ChoiceRow } from "./ChoiceRow";
import type { Commit } from "./types";

const ADDABLE = (Object.keys(SECTION_REGISTRY) as SectionType[]).filter((t) => !FIXED_TYPES.includes(t));

const selectClass =
  "h-9 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-2 text-web-small font-web-small text-text-primary";
const smallButton =
  "h-7 min-w-7 px-1.5 rounded-md border border-solid border-border-subtle bg-surface-page text-web-small text-text-secondary hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed";
const fieldClass =
  "w-full rounded-lg border border-solid border-border-strong bg-surface-page px-2 py-1.5 text-web-small font-web-small text-text-primary focus:outline-none focus:border-focus-ring";
const sectionTitle = "text-web-small font-web-small font-medium text-text-primary";

interface BuildPanelProps {
  doc: SiteDocument;
  commit: Commit;
  /** Ends a run of typing so the next edit is its own undo step. */
  endTyping: () => void;
  selectedId: string | null;
  selectedFieldKey: string | null;
  /** Select a section (or nothing); pass a field key to select one of its fields too. */
  onSelect: (id: string | null, fieldKey?: string | null) => void;
}

/** Two-step confirmation shown in place, instead of a browser dialog. */
function Confirm({ message, confirmLabel, onConfirm, onCancel }: { message: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div role="alertdialog" aria-label={message} className="flex w-full flex-col gap-2 rounded-lg border border-solid border-border-strong bg-surface-page p-3">
      <span className="text-web-small text-text-primary">{message}</span>
      <div className="flex gap-2">
        <Primitives_Button size="small" variant="primary" onClick={onConfirm}>
          {confirmLabel}
        </Primitives_Button>
        <Primitives_Button size="small" variant="secondary" onClick={onCancel}>
          Cancel
        </Primitives_Button>
      </div>
    </div>
  );
}

export function BuildPanel({ doc, commit, endTyping, selectedId, selectedFieldKey, onSelect }: BuildPanelProps) {
  const [newType, setNewType] = useState<SectionType>(ADDABLE[0]);
  const [newVariant, setNewVariant] = useState<string>(SECTION_REGISTRY[ADDABLE[0]].variants[0].id);
  const [pending, setPending] = useState<{ kind: "delete" | "reset" | "site"; id?: string } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropSlot, setDropSlot] = useState<number | null>(null);
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null>>({});
  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const labels = sectionLabels(doc);
  const selected: SectionInstance | undefined = doc.sections.find((s) => s.id === selectedId);

  // Opening a section brings its row to the top of the panel, so its editor starts right below it.
  useEffect(() => {
    if (selectedId) rowRefs.current[selectedId]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [selectedId]);

  // A field selected in the preview gets focus here, which scrolls it into view.
  useEffect(() => {
    if (selectedFieldKey) fieldRefs.current[selectedFieldKey]?.focus();
  }, [selectedId, selectedFieldKey]);

  const pickType = (type: SectionType) => {
    setNewType(type);
    setNewVariant(SECTION_REGISTRY[type].variants[0].id);
  };

  const afterAdd = (before: SiteDocument, after: SiteDocument) => {
    const added = after.sections.find((s) => !before.sections.some((o) => o.id === s.id));
    if (added) onSelect(added.id, null);
  };

  const doDuplicate = (section: SectionInstance) => {
    const next = duplicateSection(doc, section.id);
    if (next === doc) return;
    commit(() => next);
    afterAdd(doc, next);
  };

  const doRemove = (section: SectionInstance) => {
    const next = removeSection(doc, section.id);
    if (next === doc) return;
    commit(() => next);
    onSelect(selectionAfterRemoval(doc, next, section.id), null);
    setPending(null);
  };

  const dropOn = (slot: number) => {
    if (dragId) commit((d) => moveSectionToSlot(d, dragId, slot));
    setDragId(null);
    setDropSlot(null);
  };

  const renderField = (section: SectionInstance, p: PropSpec) => {
    const value = section.props[p.key] ?? "";
    const change = (next: string) => commit((d) => updateSectionProp(d, section.id, p.key, next), `build:${section.id}:${p.key}`);
    const ring = selectedFieldKey === p.key ? "ring-2 ring-focus-ring" : "";
    const isImage = /image/i.test(p.key);
    const register = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null) => {
      fieldRefs.current[p.key] = el;
    };
    const common = { "aria-label": p.label, onFocus: () => onSelect(section.id, p.key), onBlur: endTyping };

    let control: React.ReactNode;
    if (p.kind === "icon") {
      const known = ICON_CHOICES.some((c) => c.id === value);
      control = (
        <select
          {...common}
          ref={register}
          value={value}
          onChange={(e) => commit((d) => updateSectionProp(d, section.id, p.key, e.target.value))}
          className={`${selectClass} ${ring}`}
        >
          {!known && <option value={value}>{value ? `${value} (not available)` : "None"}</option>}
          {ICON_CHOICES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      );
    } else if (p.kind === "multiline") {
      control = (
        <textarea {...common} ref={register} value={value} rows={3} onChange={(e) => change(e.target.value)} className={`${fieldClass} resize-y ${ring}`} />
      );
    } else {
      control = (
        <input
          {...common}
          ref={register}
          value={value}
          placeholder={isImage || p.key === "imageUrl" ? "https://…" : undefined}
          onChange={(e) => change(e.target.value)}
          className={`${fieldClass} ${ring}`}
        />
      );
    }
    const badImage = (isImage || p.key === "imageUrl") && value.trim() !== "" && safeImageUrl(value) === "";
    return (
      <label key={p.key} className="flex w-full flex-col gap-1">
        <span className="text-[12px] leading-4 font-medium text-text-secondary">{p.label}</span>
        {control}
        {badImage && (
          <span role="alert" className="text-[12px] leading-4 text-text-muted">
            This address can't be shown. Use a link that starts with https://.
          </span>
        )}
      </label>
    );
  };

  const selectedSpec = selected ? SECTION_REGISTRY[selected.type] : undefined;
  const variantSpec = selected ? getVariant(selected.type, selected.variant) : undefined;
  const locked = selected ? FIXED_TYPES.includes(selected.type) : false;

  // The editor for the selected section. It is shown inside that section's row in the navigator.
  const inlineEditor =
    selected && selectedSpec ? (
        <section aria-label={`Edit ${labels[selected.id]}`} className="flex w-full flex-col gap-5">
          {/* Layout: the same pill row as the appearance options, with the chosen layout's description beneath it */}
          {selectedSpec.variants.length > 1 ? (
            <div className="flex w-full flex-col gap-2">
              <ChoiceRow
                label="Layout"
                value={selected.variant}
                choices={selectedSpec.variants.map((v) => ({ id: v.id, label: v.label, description: VARIANT_DESCRIPTIONS[`${selected.type}/${v.id}`] }))}
                onPick={(id) => commit((d) => changeVariant(d, selected.id, id))}
              />
              <div className="flex flex-col gap-0.5 text-[12px] leading-4 text-text-muted">
                <span>{VARIANT_DESCRIPTIONS[`${selected.type}/${selected.variant}`] ?? ""}</span>
                <span>Your text stays with the section when you switch.</span>
              </div>
            </div>
          ) : (
            <span className="text-web-small text-text-muted">
              {variantSpec?.label ?? selected.variant} is the only layout for this section.
            </span>
          )}

          {/* Content */}
          <fieldset className="flex w-full flex-col gap-3">
            <legend className={sectionTitle}>Content</legend>
            {groupFields(variantSpec?.props ?? []).map((group, i) => (
              <div
                key={`${group.label ?? "general"}-${i}`}
                role={group.label ? "group" : undefined}
                aria-label={group.label ?? undefined}
                className="flex w-full flex-col gap-3"
              >
                {group.label && <span className="text-[12px] leading-4 font-medium uppercase tracking-wide text-text-muted">{group.label}</span>}
                {group.props.map((p) => renderField(selected, p))}
              </div>
            ))}
            {(variantSpec?.props.length ?? 0) === 0 && <span className="text-web-small text-text-muted">This layout has no editable text.</span>}
          </fieldset>

          {/* Buttons */}
          {variantSpec?.buttons && variantSpec.buttons.length > 0 && (
            <ButtonControls doc={doc} section={selected} variant={variantSpec} labels={labels} commit={commit} endTyping={endTyping} />
          )}

          {/* Appearance */}
          <fieldset className="flex w-full flex-col gap-3">
            <legend className={sectionTitle}>Appearance</legend>
            <ChoiceRow
              label="Background and text"
              value={selected.style?.tone ?? "default"}
              choices={SECTION_TONES}
              onPick={(tone) => commit((d) => setSectionStyle(d, selected.id, { tone }))}
            />
            <ChoiceRow
              label="Space above and below"
              value={selected.style?.spacing ?? "default"}
              choices={SECTION_SPACINGS}
              onPick={(spacing) => commit((d) => setSectionStyle(d, selected.id, { spacing }))}
            />
          </fieldset>

          {pending?.kind === "delete" && pending.id === selected.id && (
            <Confirm
              message={`Delete the ${labels[selected.id]} section and its content? You can undo this with Undo.`}
              confirmLabel="Delete section"
              onConfirm={() => doRemove(selected)}
              onCancel={() => setPending(null)}
            />
          )}
          {pending?.kind === "reset" && pending.id === selected.id && (
            <Confirm
              message={`Reset the ${labels[selected.id]} section to the template's copy and look? Your edits to it will be replaced (Undo restores them).`}
              confirmLabel="Reset section"
              onConfirm={() => {
                commit((d) => resetSection(d, selected.id));
                setPending(null);
              }}
              onCancel={() => setPending(null)}
            />
          )}

          {/* Section actions, quiet and below the content they act on */}
          <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-solid border-border-subtle pt-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={smallButton}
                disabled={locked}
                title={locked ? "Header and footer can't be duplicated" : "Duplicate this section"}
                onClick={() => doDuplicate(selected)}
              >
                Duplicate
              </button>
              <button
                type="button"
                className={smallButton}
                disabled={!canRemove(doc, selected.id)}
                title={
                  canRemove(doc, selected.id)
                    ? "Delete this section"
                    : locked
                      ? "Header and footer can't be deleted"
                      : "A page needs at least one of these"
                }
                onClick={() => setPending({ kind: "delete", id: selected.id })}
              >
                Delete
              </button>
            </div>
            <button
              type="button"
              className="text-web-small text-text-muted underline hover:text-text-primary"
              onClick={() => setPending({ kind: "reset", id: selected.id })}
            >
              Reset to template
            </button>
          </div>
        </section>
    ) : null;

  return (
    <>
      {/* Navigator */}
      <div className="flex w-full flex-col gap-1">
        <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Sections</span>
        <span className="text-web-small text-text-muted">Click a section to edit it under its name. Drag the handle to reorder.</span>
      </div>

      <ol
        aria-label="Page sections"
        className="flex w-full flex-col"
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropSlot(null);
        }}
      >
        {doc.sections.map((section, index) => {
          const isLocked = FIXED_TYPES.includes(section.type);
          const active = selectedId === section.id;
          const variantLabel = getVariant(section.type, section.variant)?.label ?? section.variant;
          const showLineBefore = dragId !== null && dropSlot === index;
          const showLineAfter = dragId !== null && dropSlot === doc.sections.length && index === doc.sections.length - 1;
          return (
            <li
              key={section.id}
              ref={(el) => {
                rowRefs.current[section.id] = el;
              }}
              data-testid={`nav-${section.id}`}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                setDropSlot(e.clientY < rect.top + rect.height / 2 ? index : index + 1);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dropSlot !== null) dropOn(dropSlot);
              }}
              className={`relative ${showLineBefore ? "before:absolute before:-top-px before:left-0 before:right-0 before:h-0.5 before:bg-focus-ring" : ""} ${
                showLineAfter ? "after:absolute after:-bottom-px after:left-0 after:right-0 after:h-0.5 after:bg-focus-ring" : ""
              }`}
            >
              <div
                className={`my-0.5 flex w-full items-center gap-2 rounded-lg border border-solid px-2 py-1.5 ${
                  active ? "border-focus-ring bg-surface-page" : "border-border-subtle bg-surface-page"
                } ${dragId === section.id ? "opacity-50" : ""}`}
              >
                <span
                  role="img"
                  aria-label={isLocked ? "Fixed position" : `Drag to reorder ${labels[section.id]}`}
                  title={isLocked ? "Header and footer stay in place" : "Drag to reorder"}
                  draggable={!isLocked}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", section.id);
                    setDragId(section.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setDropSlot(null);
                  }}
                  className={`flex-none select-none px-1 text-text-muted ${isLocked ? "opacity-30" : "cursor-grab active:cursor-grabbing"}`}
                >
                  ⋮⋮
                </span>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  aria-expanded={active}
                  onClick={() => onSelect(active ? null : section.id, null)}
                  className="flex min-w-0 flex-1 flex-col items-start text-left"
                >
                  <span className={`truncate text-web-small ${active ? "font-medium" : ""} text-text-primary`}>
                    {labels[section.id]}
                  </span>
                  <span className="truncate text-[12px] leading-4 text-text-muted">{variantLabel}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Move ${labels[section.id]} up`}
                  className={smallButton}
                  disabled={isLocked || index <= 1}
                  onClick={() => commit((d) => moveSection(d, section.id, -1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move ${labels[section.id]} down`}
                  className={smallButton}
                  disabled={isLocked || index >= doc.sections.length - 2}
                  onClick={() => commit((d) => moveSection(d, section.id, 1))}
                >
                  ↓
                </button>
              </div>
              {active && inlineEditor && (
                <div className="mb-3 ml-4 flex w-full flex-col border-l border-solid border-border-subtle pb-1 pl-4 pt-2">{inlineEditor}</div>
              )}
            </li>
          );
        })}
      </ol>

      {!inlineEditor && (
        <div className="flex w-full flex-col gap-1 rounded-lg border border-dashed border-border-strong p-3">
          <span className={sectionTitle}>{selectedId ? "That section is no longer on the page" : "No section selected"}</span>
          <span className="text-web-small text-text-muted">Click a section above or in the preview to edit its layout, content and appearance.</span>
        </div>
      )}

      {/* Add */}
      <div role="separator" aria-hidden className="h-px w-full flex-none bg-border-subtle" />
      <div className="flex w-full flex-col gap-2 rounded-lg border border-dashed border-border-strong p-3">
        <span className={sectionTitle}>Add section</span>
        <select aria-label="Section type" className={selectClass} value={newType} onChange={(e) => pickType(e.target.value as SectionType)}>
          {ADDABLE.map((t) => (
            <option key={t} value={t}>
              {SECTION_REGISTRY[t].label}
            </option>
          ))}
        </select>
        <select aria-label="Section variant" className={selectClass} value={newVariant} onChange={(e) => setNewVariant(e.target.value)}>
          {SECTION_REGISTRY[newType].variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <span className="text-[12px] leading-4 text-text-muted">{VARIANT_DESCRIPTIONS[`${newType}/${newVariant}`] ?? ""}</span>
        <Primitives_Button
          variant="secondary"
          size="small"
          onClick={() => {
            const next = addSection(doc, newType, newVariant);
            commit(() => next);
            afterAdd(doc, next);
          }}
        >
          Add section above the footer
        </Primitives_Button>
      </div>

      {/* Website-wide */}
      <div className="flex w-full flex-col gap-3">
        <span className={sectionTitle}>Website</span>
        <ChoiceRow
          label="Heading typeface"
          value={doc.headingFont ?? "template"}
          choices={[{ id: "template", label: "Template", description: "The template's own choice" } as Choice<string>, ...HEADING_FONTS]}
          onPick={(id) => commit((d) => setHeadingFont(d, id === "template" ? undefined : (id as "serif" | "sans")))}
        />
        {pending?.kind === "site" ? (
          <Confirm
            message="Reset this whole website to the template's original copy and look? All your edits are replaced (Undo restores them)."
            confirmLabel="Reset website"
            onConfirm={() => {
              commit(() => resetSite(doc));
              onSelect(null, null);
              setPending(null);
            }}
            onCancel={() => setPending(null)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setPending({ kind: "site" })}
            className="self-start text-web-small text-text-muted underline hover:text-text-primary"
          >
            Reset website to template
          </button>
        )}
      </div>
    </>
  );
}
