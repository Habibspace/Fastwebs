// Schema-driven right-hand inspector panel for Internal Section Studio.
// Reuses shared SchemaSectionControls for Content, Layout, and Section Style,
// and layers Section Studio's dark workshop tabs & full Design/Typography showcase controls on top.
// Zero Subframe or external UI-kit dependencies.

import type { SiteHeadingFont } from "../../sharedTypes";
import { updateDesign } from "../operations";
import { defaultV3Registry } from "../starterSchemas";
import { V3_PALETTES } from "../theme";
import { V3_FONT_PAIRINGS, findV3FontFamily } from "../typography";
import type {
  ComponentRoleV3,
  SectionInstanceV3,
  VariantDefinitionV3,
  WebsiteDocumentV3,
} from "../types";
import {
  SchemaButtonGroupsEditor,
  SchemaButtonsEditor,
  SchemaContentFieldsEditor,
  SchemaFieldGroup,
  SchemaLayoutOptionsEditor,
  SchemaPageChromeModeEditor,
  SchemaSectionStyleEditor,
  SchemaVariantSelector,
  type SchemaCommitFn,
} from "./SchemaSectionControls";

export type StudioInspectorTab = "content" | "layout" | "design";

export interface PropertiesPanelProps {
  doc: WebsiteDocumentV3;
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  variant: VariantDefinitionV3;
  allVariants: readonly VariantDefinitionV3[];
  isRendered: boolean;
  activeTab: StudioInspectorTab;
  onTabChange: (tab: StudioInspectorTab) => void;
  onChangeDoc: (nextDoc: WebsiteDocumentV3) => void;
  onLoadSample?: () => void;
}

const SELECT_CLASS =
  "w-full border border-white/12 bg-[#111110] px-2 py-1.5 text-xs text-[#eceae4] focus:border-[#d9865b] focus:outline-none";

const LABEL_CLASS = "block text-[11px] font-medium tracking-[0.04em] text-white/65 mb-1";

export function PropertiesPanel({
  doc,
  pageId,
  section,
  role,
  variant,
  allVariants,
  isRendered,
  activeTab,
  onTabChange,
  onChangeDoc,
  onLoadSample,
}: PropertiesPanelProps) {
  const commitStudio: SchemaCommitFn = (updater) => {
    onChangeDoc(updater(doc));
  };

  const curatedPairings = V3_FONT_PAIRINGS.filter((p) => p.curated);
  const legacyPairings = V3_FONT_PAIRINGS.filter((p) => !p.curated);
  const activePairing =
    V3_FONT_PAIRINGS.find((p) => p.id === doc.design.fontPairingId) ?? V3_FONT_PAIRINGS[0];
  const displayMeta = findV3FontFamily(activePairing.displayFontId);
  const bodyMeta = findV3FontFamily(activePairing.bodyFontId);

  return (
    <aside className="flex h-full w-full flex-col border-l border-white/10 bg-[#171715] text-[#eceae4]">
      {/* Panel Header */}
      <div className="border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold tracking-wide text-white">
            {section.type}
          </span>
          <span
            className={`shrink-0 border px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] ${
              isRendered
                ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                : "border-amber-400/35 bg-amber-400/10 text-amber-200"
            }`}
          >
            {isRendered ? "Rendered" : "Schema only"}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-white/55">
          {variant.label} · {role}
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-white/10 bg-[#141413]">
        {(
          [
            { id: "content", label: "Content" },
            { id: "layout", label: "Layout" },
            { id: "design", label: "Design" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`border-b-2 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? "border-[#d9865b] text-white"
                : "border-transparent text-white/55 hover:text-white/85"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {activeTab === "content" ? (
          <SchemaFieldGroup title="Schema Fields" appearance="studio">
            <SchemaContentFieldsEditor
              doc={doc}
              pageId={pageId}
              section={section}
              role={role}
              variant={variant}
              schemaRegistry={defaultV3Registry}
              appearance="studio"
              commit={commitStudio}
            />
          </SchemaFieldGroup>
        ) : null}

        {activeTab === "layout" ? (
          <>
            <SchemaFieldGroup title="Variant" appearance="studio">
              <SchemaVariantSelector
                doc={doc}
                pageId={pageId}
                section={section}
                role={role}
                variant={variant}
                allVariants={allVariants}
                schemaRegistry={defaultV3Registry}
                appearance="studio"
                showTechnicalIds
                commit={commitStudio}
                onLoadSample={onLoadSample}
              />
            </SchemaFieldGroup>

            {role === "header" || role === "footer" ? (
              <SchemaFieldGroup title="Page Chrome Preview Mode" appearance="studio">
                <SchemaPageChromeModeEditor
                  doc={doc}
                  pageId={pageId}
                  role={role}
                  appearance="studio"
                  commit={commitStudio}
                />
              </SchemaFieldGroup>
            ) : null}

            {variant.options && variant.options.length > 0 ? (
              <SchemaFieldGroup title="Layout Options" appearance="studio">
                <SchemaLayoutOptionsEditor
                  pageId={pageId}
                  section={section}
                  role={role}
                  variant={variant}
                  schemaRegistry={defaultV3Registry}
                  appearance="studio"
                  commit={commitStudio}
                />
              </SchemaFieldGroup>
            ) : null}

            {variant.buttonGroups && variant.buttonGroups.length > 0 ? (
              <SchemaFieldGroup title="Button Groups" appearance="studio">
                <SchemaButtonGroupsEditor
                  pageId={pageId}
                  section={section}
                  role={role}
                  variant={variant}
                  schemaRegistry={defaultV3Registry}
                  appearance="studio"
                  commit={commitStudio}
                />
              </SchemaFieldGroup>
            ) : null}

            {variant.buttons && variant.buttons.length > 0 ? (
              <SchemaFieldGroup title="Buttons" appearance="studio">
                <SchemaButtonsEditor
                  doc={doc}
                  pageId={pageId}
                  section={section}
                  role={role}
                  variant={variant}
                  schemaRegistry={defaultV3Registry}
                  appearance="studio"
                  commit={commitStudio}
                />
              </SchemaFieldGroup>
            ) : null}
          </>
        ) : null}

        {activeTab === "design" ? (
          <>
            <SchemaFieldGroup title="Section Surface & Spacing" appearance="studio">
              <SchemaSectionStyleEditor
                pageId={pageId}
                section={section}
                role={role}
                appearance="studio"
                commit={commitStudio}
              />
            </SchemaFieldGroup>

            <SchemaFieldGroup title="Document Palette & Theme" appearance="studio">
              <div className="space-y-3">
                <div>
                  <span className={LABEL_CLASS}>Color scheme</span>
                  <div className="grid grid-cols-2 border border-white/12">
                    {(["light", "dark"] as const).map((theme) => (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => onChangeDoc(updateDesign(doc, { theme }))}
                        className={`py-1.5 text-xs capitalize transition-colors ${
                          doc.design.theme === theme
                            ? "bg-white font-medium text-[#141311]"
                            : "bg-[#111110] text-white/65 hover:text-white"
                        }`}
                      >
                        {theme}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Palette</label>
                  <select
                    value={doc.design.paletteId ?? V3_PALETTES[0].id}
                    onChange={(e) => onChangeDoc(updateDesign(doc, { paletteId: e.target.value }))}
                    className={SELECT_CLASS}
                  >
                    {V3_PALETTES.map((pal) => (
                      <option key={pal.id} value={pal.id}>
                        {pal.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </SchemaFieldGroup>

            <SchemaFieldGroup title="Typography Foundation" appearance="studio">
              <div className="space-y-3">
                <div>
                  <label className={LABEL_CLASS}>Curated font pairing</label>
                  <select
                    aria-label="Font pairing"
                    value={doc.design.fontPairingId ?? V3_FONT_PAIRINGS[0].id}
                    onChange={(e) => {
                      const nextDoc = updateDesign(doc, {
                        fontPairingId: e.target.value,
                        headingFont: undefined,
                      });
                      onChangeDoc(nextDoc);
                    }}
                    className={SELECT_CLASS}
                  >
                    <optgroup label="Curated Combinations (SIL OFL 1.1)">
                      {curatedPairings.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} — {p.description}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Starter Pairings">
                      {legacyPairings.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} — {p.description}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div className="border border-white/10 bg-[#141413] p-2.5 text-[11px] leading-relaxed text-white/65">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#eceae4]">{activePairing.label}</span>
                    <span className="text-[10px] text-white/45">On-demand</span>
                  </div>
                  <p className="mt-1 text-white/55">
                    Display: {displayMeta?.family} ({displayMeta?.license})
                  </p>
                  <p className="text-white/55">
                    Body: {bodyMeta?.family} ({bodyMeta?.license})
                  </p>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Heading font override</label>
                  <select
                    value={doc.design.headingFont ?? "default"}
                    onChange={(e) => {
                      const val = e.target.value as SiteHeadingFont | "default";
                      onChangeDoc(
                        updateDesign(doc, {
                          headingFont: val === "default" ? undefined : val,
                        }),
                      );
                    }}
                    className={SELECT_CLASS}
                  >
                    <option value="default">Pairing default</option>
                    <option value="serif">Serif fallback (Playfair Display)</option>
                    <option value="sans">Sans fallback (Clash Display)</option>
                  </select>
                </div>
              </div>
            </SchemaFieldGroup>
          </>
        ) : null}
      </div>
    </aside>
  );
}
