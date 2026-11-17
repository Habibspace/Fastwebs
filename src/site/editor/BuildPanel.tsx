// Build Mode: section-level control. Click a section in the preview or in this
// list to select it. Choose variants from the curated registry only.

import React, { useEffect, useRef, useState } from "react";
import { Primitives_Button } from "@/ui";
import {
  FIXED_TYPES,
  REQUIRED_TYPES,
  addSection,
  canRemove,
  changeVariant,
  duplicateSection,
  moveSection,
  removeSection,
  resetSection,
  resetSite,
  updateSectionProp,
} from "../document";
import { SECTION_REGISTRY, getVariant } from "../registry";
import type { SectionType, SiteDocument } from "../types";
import type { Commit } from "./types";

const ADDABLE = (Object.keys(SECTION_REGISTRY) as SectionType[]).filter((t) => !FIXED_TYPES.includes(t));

const selectClass =
  "h-9 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-2 text-web-small font-web-small text-text-primary";
const iconButtonClass =
  "h-8 min-w-8 px-2 rounded-md border border-solid border-border-subtle bg-surface-page text-web-small text-text-secondary hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed";

const fieldClass =
  "w-full rounded-lg border border-solid border-border-strong bg-surface-page px-2 py-1.5 text-web-small font-web-small text-text-primary focus:outline-none focus:border-focus-ring";

interface BuildPanelProps {
  doc: SiteDocument;
  commit: Commit;
  selectedId: string | null;
  selectedFieldKey: string | null;
  /** Select a section; pass a field key to select one of its fields too. */
  onSelect: (id: string, fieldKey?: string | null) => void;
}

export function BuildPanel({ doc, commit, selectedId, selectedFieldKey, onSelect }: BuildPanelProps) {
  const [newType, setNewType] = useState<SectionType>(ADDABLE[0]);
  const [newVariant, setNewVariant] = useState<string>(SECTION_REGISTRY[ADDABLE[0]].variants[0].id);
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});

  // A field selected in the preview gets focus here, which scrolls it into view.
  useEffect(() => {
    if (selectedFieldKey) fieldRefs.current[selectedFieldKey]?.focus();
  }, [selectedId, selectedFieldKey]);

  const pickType = (type: SectionType) => {
    setNewType(type);
    setNewVariant(SECTION_REGISTRY[type].variants[0].id);
  };

  const handleResetSite = () => {
    if (window.confirm("Reset this website to the template's original copy? Your edits will be lost.")) {
      commit(() => resetSite(doc.templateId));
    }
  };

  return (
    <>
      <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Sections</span>
      <span className="text-web-small text-text-muted">
        Click a section in the preview or below to select it.
      </span>

      <div className="flex w-full flex-col gap-2">
        {doc.sections.map((section, index) => {
          const spec = SECTION_REGISTRY[section.type];
          const locked = FIXED_TYPES.includes(section.type);
          const required = REQUIRED_TYPES.includes(section.type);
          const selected = selectedId === section.id;
          return (
            <div
              key={section.id}
              onClick={() => {
                if (!selected) onSelect(section.id, null);
              }}
              className={`flex w-full cursor-pointer flex-col gap-2 rounded-lg border border-solid p-3 ${
                selected ? "border-focus-ring bg-surface-page" : "border-border-subtle bg-surface-page"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-web-small font-web-small font-medium text-text-primary">
                  {spec.label}
                  {required ? " (required)" : ""}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Move up"
                    className={iconButtonClass}
                    disabled={locked || index <= 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit((d) => moveSection(d, section.id, -1));
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    className={iconButtonClass}
                    disabled={locked || index >= doc.sections.length - 2}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit((d) => moveSection(d, section.id, 1));
                    }}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label="Duplicate section"
                    title="Duplicate"
                    className={iconButtonClass}
                    disabled={locked}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit((d) => duplicateSection(d, section.id));
                    }}
                  >
                    ⧉
                  </button>
                  <button
                    type="button"
                    aria-label="Remove section"
                    className={iconButtonClass}
                    disabled={!canRemove(doc, section.id)}
                    onClick={(e) => {
                      e.stopPropagation();
                      commit((d) => removeSection(d, section.id));
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>

              <select
                aria-label={`${spec.label} variant`}
                className={selectClass}
                value={section.variant}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => commit((d) => changeVariant(d, section.id, e.target.value))}
              >
                {spec.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>

              {selected && (
                <div className="flex w-full flex-col gap-3 border-t border-solid border-border-subtle pt-3">
                  {(getVariant(section.type, section.variant)?.props ?? [])
                    .filter((p) => p.kind === "text" || p.kind === "multiline")
                    .map((p) => {
                      const value = section.props[p.key] ?? "";
                      const change = (next: string) =>
                        commit((d) => updateSectionProp(d, section.id, p.key, next), `build:${section.id}:${p.key}`);
                      const focusRing = selectedFieldKey === p.key ? "ring-2 ring-focus-ring" : "";
                      const common = {
                        "aria-label": p.label,
                        value,
                        onFocus: () => onSelect(section.id, p.key),
                        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(e.target.value),
                      };
                      return (
                        <label key={p.key} className="flex w-full flex-col gap-1">
                          <span className="text-web-caption font-medium text-text-secondary">{p.label}</span>
                          {p.kind === "multiline" ? (
                            <textarea
                              {...common}
                              ref={(el) => {
                                fieldRefs.current[p.key] = el;
                              }}
                              rows={3}
                              className={`${fieldClass} resize-y ${focusRing}`}
                            />
                          ) : (
                            <input
                              {...common}
                              ref={(el) => {
                                fieldRefs.current[p.key] = el;
                              }}
                              className={`${fieldClass} ${focusRing}`}
                            />
                          )}
                        </label>
                      );
                    })}
                </div>
              )}

              <button
                type="button"
                className="self-start text-web-small text-text-muted hover:text-text-primary underline"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Reset the ${spec.label.toLowerCase()} section to template copy?`)) {
                    commit((d) => resetSection(d, section.id));
                  }
                }}
              >
                Reset section
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex w-full flex-col gap-2 rounded-lg border border-dashed border-border-strong p-3">
        <span className="text-web-small font-web-small font-medium text-text-primary">Add section</span>
        <select
          aria-label="Section type"
          className={selectClass}
          value={newType}
          onChange={(e) => pickType(e.target.value as SectionType)}
        >
          {ADDABLE.map((t) => (
            <option key={t} value={t}>
              {SECTION_REGISTRY[t].label}
            </option>
          ))}
        </select>
        <select
          aria-label="Section variant"
          className={selectClass}
          value={newVariant}
          onChange={(e) => setNewVariant(e.target.value)}
        >
          {SECTION_REGISTRY[newType].variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <Primitives_Button
          variant="secondary"
          size="small"
          onClick={() => commit((d) => addSection(d, newType, newVariant))}
        >
          Add section
        </Primitives_Button>
      </div>

      <button
        type="button"
        onClick={handleResetSite}
        className="self-start text-web-small text-text-muted hover:text-text-primary underline"
      >
        Reset website to template
      </button>
    </>
  );
}
