import { depthPairStatus, isDepthLayer } from "../depthLayer";
import { MEDIA_DEVICES, MEDIA_FITS, MEDIA_RATIOS, updateDeviceMedia } from "../artDirection";
import type { MediaDeviceV3, MediaDeviceOverrideV3 } from "../types";
import { resolveCuratedComposition } from "../composition";
// Shared schema-driven editing controls for VariantDefinitionV3 & SectionInstanceV3.
// Reused identically by Internal Section Studio ("studio" appearance) and Customer v3 Build Mode ("editor" appearance).
// Pure React + Tailwind CSS (zero external UI kit dependencies).

import { preferredScrollBehavior } from "../../scrollBehavior";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DEFAULT_SHAPE, orderedSlots } from "../../buttons";
import type {
  ButtonAlign,
  ButtonColor,
  ButtonDirection,
  ButtonGap,
  ButtonIconId,
  ButtonShape,
  ButtonSize,
  ButtonStyle,
  ButtonWidth,
  SectionSpacing,
  SectionTone,
} from "../../sharedTypes";
import { resolveV3LinkTarget } from "../blueprint";
import {
  buildContactRowPreset,
  CONTACT_ROW_PRESETS,
  defaultContactRowLabel,
  isContactRowSource,
  isContactRowsVariant,
  legacyContactRows,
  readBoundBrandValue,
  readContactRows,
  resolveContactRow,
  type ContactRowSource,
} from "../contactRows";
import {
  resolveEffectiveListItemDisplayValue,
  resolveEffectiveScalarDisplayValue,
  type OptionalFieldDisplaySpec,
} from "../contentDefaults";
import {
  addNavChildItem,
  addNavItem,
  moveNavChildItem,
  moveNavItem,
  removeNavChildItem,
  removeNavItem,
  setMobileActionBar,
  setPageChromeOverride,
  setSectionMotion,
  updateNavItem,
} from "../operations";
import { updateV3BrandField } from "../pitch";
import { resetButtonAppearance, starterButtonLabel } from "../preview/buttonVariations";
import type { V3ComponentRegistry } from "../registry";
import { defaultV3Registry } from "../starterSchemas";
import { parseLinkTargetV3 } from "../validate";
import { V3ButtonVariations } from "./V3ButtonVariations";
import {
  isProseTextField,
  normalizeElementMotionV3,
  normalizeSectionMotionV3,
  supportsSectionStaggerV3,
  supportsEditorialEntranceV3,
  LINK_TYPES_V3,
  MAX_NAV_CHILDREN_V3,
  MAX_NAV_ITEMS_V3,
  V3_ID_PATTERN,
  type ButtonConfigV3,
  type ButtonGroupConfig,
  type ButtonSlotSpec,
  type ComponentRoleV3,
  type FieldDefV3,
  type FooterModeV3,
  type HeaderModeV3,
  type LinkTargetV3,
  type LinkTypeV3,
  type ListFieldDefV3,
  type ListItemV3,
  type MediaAssetV3,
  type MobileActionBarConfigV3,
  type NavItemV3,
  type ScalarFieldDefV3,
  type ScalarFieldValueV3,
  type SectionInstanceV3,
  type VariantDefinitionV3,
  type WebsiteDocumentV3,
} from "../types";
import { ImageDropZone } from "../../editor/ImageDropZone";
import { isDataImageUrl } from "../../editor/imageUpload";
import { isCloudMediaUrl } from "../mediaRef";
import {
  addInspectedListItem,
  buildDefaultListItem,
  applyInspectedVariantSwitch,
  inspectVariantSwitch,
  getInspectedSection,
  moveInspectedListItem,
  removeInspectedListItem,
  setInspectedButton,
  setInspectedButtonGroup,
  setInspectedOption,
  setInspectedStyle,
  updateInspectedData,
  updateInspectedListItem,
} from "./studioOperations";

import {
  depthComposition,
  groupContextualOptions,
  isContextualFieldVisible,
  isContextualListItemFieldVisible,
  isContextualOptionVisible,
} from "./contextualControls";

export type SchemaControlsAppearance = "studio" | "editor";

export type SchemaCommitFn = (
  updater: (currentDoc: WebsiteDocumentV3) => WebsiteDocumentV3,
  coalesceKey?: string | null,
) => void;

interface ThemeClasses {
  input: string;
  textarea: string;
  select: string;
  label: string;
  subLabel: string;
  optionalHint: string;
  warningText: string;
  sectionBorder: string;
  sectionHeading: string;
  cardBox: string;
  itemBox: string;
  itemBorder: string;
  mutedText: string;
  primaryText: string;
  smallBtn: string;
  dangerBtn: string;
  focusRing: string;
  accentInput: string;
  linkBtn: string;
}

const CLASSES: Record<SchemaControlsAppearance, ThemeClasses> = {
  studio: {
    input:
      "w-full border border-white/12 bg-[#111110] px-2.5 py-1.5 text-xs text-[#eceae4] placeholder:text-white/30 focus:border-[#d9865b] focus:outline-none",
    textarea:
      "w-full border border-white/12 bg-[#111110] px-2.5 py-1.5 text-xs leading-relaxed text-[#eceae4] placeholder:text-white/30 focus:border-[#d9865b] focus:outline-none",
    select:
      "w-full border border-white/12 bg-[#111110] px-2 py-1.5 text-xs text-[#eceae4] focus:border-[#d9865b] focus:outline-none",
    label: "block text-[11px] font-medium tracking-[0.04em] text-white/65 mb-1",
    subLabel: "mb-1 block text-[10px] text-white/50",
    optionalHint: "ml-1 text-white/35",
    warningText: "mt-1 text-[10px] text-amber-300/85",
    sectionBorder: "space-y-3 border-b border-white/10 pb-4 last:border-b-0 last:pb-0",
    sectionHeading: "text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50",
    cardBox: "space-y-2 border border-white/10 bg-[#141413] p-2.5",
    itemBox: "border border-white/10 bg-[#181816]",
    itemBorder: "border-t border-white/10",
    mutedText: "text-white/55",
    primaryText: "text-[#eceae4]",
    smallBtn:
      "border border-white/15 bg-[#1e1e1c] px-2 py-0.5 text-[11px] text-[#eceae4] transition-colors hover:border-[#d9865b] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0",
    dangerBtn:
      "border border-white/10 px-1.5 py-0.5 text-[10px] text-white/65 hover:border-red-400/50 hover:text-red-300 disabled:opacity-30",
    focusRing: "ring-2 ring-[#d9865b]",
    accentInput: "accent-[#d9865b]",
    linkBtn: "text-[11px] text-white/55 underline underline-offset-2 hover:text-white",
  },
  editor: {
    input:
      "h-9 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-3 text-[13px] leading-5 text-text-primary placeholder:text-text-disabled transition-colors hover:border-text-muted focus:border-focus-ring focus:outline-none",
    textarea:
      "w-full rounded-lg border border-solid border-border-strong bg-surface-page px-3 py-2 text-[13px] leading-relaxed text-text-primary placeholder:text-text-disabled transition-colors hover:border-text-muted focus:border-focus-ring focus:outline-none",
    select:
      "h-9 w-full min-w-0 rounded-lg border border-solid border-border-strong bg-surface-page px-2.5 text-[13px] leading-5 text-text-primary transition-colors hover:border-text-muted focus:border-focus-ring focus:outline-none",
    label: "block text-[12px] leading-4 font-medium text-text-secondary mb-1.5",
    subLabel: "mb-1 block text-[11px] leading-4 font-medium text-text-muted",
    optionalHint: "ml-1 font-normal text-text-disabled",
    warningText: "mt-1 text-web-caption font-web-caption text-warning-700 dark:text-warning-300",
    sectionBorder: "space-y-3 border-b border-solid border-border-subtle pb-4 last:border-b-0 last:pb-0",
    sectionHeading: "text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-text-muted",
    cardBox: "space-y-3 rounded-lg border border-solid border-border-subtle bg-surface-subtle/60 p-3",
    itemBox: "rounded-lg border border-solid border-border-subtle bg-surface-page",
    itemBorder: "border-t border-solid border-border-subtle",
    mutedText: "text-text-muted",
    primaryText: "text-text-primary",
    smallBtn:
      "h-7 rounded-md border border-solid border-border-subtle bg-surface-page px-2.5 text-[12px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap shrink-0",
    dangerBtn:
      "h-6 rounded border border-solid border-border-subtle px-1.5 text-[11px] text-text-secondary transition-colors hover:border-error-400 hover:text-error-700 dark:hover:text-error-300 disabled:opacity-30",
    focusRing: "ring-2 ring-focus-ring",
    accentInput: "accent-brand-600",
    linkBtn:
      "rounded-md px-2 py-0.5 text-[12px] font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary",
  },
};

const ICON_SUGGESTIONS: readonly { id: ButtonIconId; label: string }[] = [
  { id: "arrow-right", label: "Arrow" },
  { id: "calendar", label: "Calendar" },
  { id: "phone", label: "Phone" },
  { id: "mail", label: "Mail" },
  { id: "check", label: "Check" },
  { id: "external", label: "External link" },
  { id: "map-pin", label: "Map pin" },
];

export function SchemaFieldGroup({
  title,
  appearance = "editor",
  children,
}: {
  title: string;
  appearance?: SchemaControlsAppearance;
  children: ReactNode;
}) {
  const cls = CLASSES[appearance];
  return (
    <section className={cls.sectionBorder}>
      <h3 className={cls.sectionHeading}>{title}</h3>
      {children}
    </section>
  );
}

function DraftUrlInput({
  committedValue,
  placeholder,
  ariaLabel,
  appearance,
  inputRef,
  focused,
  onFocus,
  onCommit,
  onBlur,
}: {
  committedValue: string;
  placeholder: string;
  ariaLabel: string;
  appearance: SchemaControlsAppearance;
  inputRef?: (el: HTMLInputElement | null) => void;
  focused?: boolean;
  onFocus?: () => void;
  onCommit: (next: string) => void;
  onBlur?: () => void;
}) {
  const cls = CLASSES[appearance];
  const [draft, setDraft] = useState<{ committed: string; value: string }>(() => ({
    committed: committedValue,
    value: committedValue,
  }));
  const displayValue = draft.committed === committedValue ? draft.value : committedValue;
  const rejected = displayValue !== committedValue;

  return (
    <div>
      <input
        ref={inputRef}
        type="text"
        aria-label={ariaLabel}
        value={displayValue}
        placeholder={placeholder}
        onFocus={onFocus}
        onChange={(e) => {
          const val = e.target.value;
          setDraft({ committed: committedValue, value: val });
          onCommit(val);
        }}
        onBlur={onBlur}
        className={`${cls.input}${focused ? ` ${cls.focusRing}` : ""}`}
      />
      {rejected ? (
        <p className={cls.warningText}>
          Enter a valid destination (previous valid value stays active in preview).
        </p>
      ) : null}
    </div>
  );
}

const LINK_TYPE_LABELS: Record<LinkTypeV3, string> = {
  page: "Page",
  section: "Section",
  url: "URL",
  phone: "Phone",
  email: "Email",
};

export function LinkEditor({
  value,
  allowedTypes,
  doc,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  draftTextTargets = false,
  onChange,
  onEndTyping,
}: {
  value: LinkTargetV3 | undefined;
  allowedTypes?: readonly LinkTypeV3[];
  doc: WebsiteDocumentV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  /** Let authors enter a real text destination before replacing their current link. */
  draftTextTargets?: boolean;
  onChange: (next: LinkTargetV3, discrete: boolean) => void;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const types = allowedTypes && allowedTypes.length > 0 ? allowedTypes : LINK_TYPES_V3;
  const [draftType, setDraftType] = useState<LinkTypeV3 | null>(null);
  const current: LinkTargetV3 = draftType
    ? { type: draftType, value: "" }
    : value ?? { type: types[0], value: types[0] === "page" ? doc.homePageId : "" };

  const allSectionTargets: { id: string; pageId: string; label: string }[] = [];
  for (const p of doc.pages) {
    for (const s of p.sections) {
      const compLabel =
        schemaRegistry.getComponent(s.type)?.label ?? s.type.replace(/^[^.]+\./, "");
      const label = doc.pages.length > 1 ? `${p.title} · ${compLabel}` : compLabel;
      allSectionTargets.push({ id: s.id, pageId: p.id, label });
    }
  }

  const handleTypeChange = (nextType: LinkTypeV3) => {
    setDraftType(null);
    if (draftTextTargets && (nextType === "url" || nextType === "phone" || nextType === "email")) {
      if (nextType !== value?.type) setDraftType(nextType);
      return;
    }
    if (nextType === "page") {
      onChange({ type: "page", value: doc.pages[0]?.id ?? doc.homePageId }, true);
      return;
    }
    if (nextType === "section") {
      const first = allSectionTargets[0];
      onChange(
        {
          type: "section",
          value: first?.id ?? "",
          ...(first?.pageId ? { pageId: first.pageId } : {}),
        },
        true,
      );
      return;
    }
    if (nextType === "phone") {
      onChange({ type: "phone", value: doc.brand.phone || "+1 (503) 555-0148" }, true);
      return;
    }
    if (nextType === "email") {
      onChange({ type: "email", value: doc.brand.email || "hello@example.com" }, true);
      return;
    }
    onChange({ type: "url", value: "https://example.com" }, true);
  };

  return (
    <div className="grid grid-cols-[6.25rem_minmax(0,1fr)] gap-2">
      <div className="min-w-0">
        <select
          aria-label="Link type"
          value={current.type}
          onChange={(e) => handleTypeChange(e.target.value as LinkTypeV3)}
          className={cls.select}
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {LINK_TYPE_LABELS[t] ?? t}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-0">
        {current.type === "page" ? (
          <select
            aria-label="Target page"
            value={current.value}
            onChange={(e) => onChange({ type: "page", value: e.target.value }, true)}
            className={cls.select}
          >
            {doc.pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.slug})
              </option>
            ))}
          </select>
        ) : current.type === "section" && allSectionTargets.length > 0 ? (
          <select
            aria-label="Target section"
            value={`${current.pageId ?? doc.homePageId}::${current.value}`}
            onChange={(e) => {
              const [targetPageId, targetSectionId] = e.target.value.split("::");
              onChange({ type: "section", value: targetSectionId ?? "", pageId: targetPageId }, true);
            }}
            className={cls.select}
          >
            {allSectionTargets.map((s) => (
              <option key={`${s.pageId}::${s.id}`} value={`${s.pageId}::${s.id}`}>
                {s.label}
              </option>
            ))}
          </select>
        ) : (
          <DraftUrlInput
            key={draftTextTargets ? current.type : undefined}
            committedValue={current.value}
            placeholder={
              current.type === "phone"
                ? "+1 (503) 555-0148"
                : current.type === "email"
                  ? "hello@example.com"
                  : "https://..."
            }
            ariaLabel="Link destination"
            appearance={appearance}
            onCommit={(val) => {
              const next = { type: current.type, value: val };
              if (draftTextTargets &&
                (!parseLinkTargetV3(next, types).ok || !resolveV3LinkTarget(next, doc))) return;
              setDraftType(null);
              onChange(next, false);
            }}
            onBlur={onEndTyping}
          />
        )}
      </div>
    </div>
  );
}


// Site-wide Build controls, separate from the header action button.
export function SchemaMobileActionBarEditor({
  doc,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  commit,
  onEndTyping,
}: {
  doc: WebsiteDocumentV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const bar = doc.chrome.mobileActionBar;
  const update = (patch: Partial<MobileActionBarConfigV3>, coalesceKey?: string) => {
    commit((current) => setMobileActionBar(current, {
      ...(current.chrome.mobileActionBar ?? { enabled: false }),
      ...patch,
    }), coalesceKey);
  };

  return (
    <SchemaFieldGroup title="Mobile Action Bar" appearance={appearance}>
      <p className={`text-xs ${cls.mutedText}`}>Applies to all pages on mobile.</p>
      <label className={`flex items-center gap-2 text-xs ${cls.primaryText}`}>
        <input
          type="checkbox"
          className={cls.accentInput}
          checked={bar?.enabled ?? false}
          onChange={(event) => update({ enabled: event.target.checked })}
        />
        Show mobile action bar
      </label>
      <label className={`flex items-center gap-2 text-xs ${cls.primaryText}`}>
        <input
          type="checkbox"
          className={cls.accentInput}
          checked={bar?.phoneAction ?? false}
          onChange={(event) => update({ phoneAction: event.target.checked })}
        />
        Show phone button
      </label>
      <label className={cls.label}>
        Primary button label
        <input
          type="text"
          className={`mt-1 ${cls.input}`}
          value={bar?.primaryLabel ?? ""}
          maxLength={120}
          onChange={(event) => update({ primaryLabel: event.target.value }, "mobileActionBar.primaryLabel")}
          onBlur={onEndTyping}
        />
      </label>
      <fieldset className="min-w-0">
        <legend className={cls.label}>Primary button destination</legend>
        <LinkEditor
          value={bar?.primaryTarget}
          doc={doc}
          schemaRegistry={schemaRegistry}
          appearance={appearance}
          draftTextTargets
          onChange={(primaryTarget, discrete) => update(
            { primaryTarget },
            discrete ? undefined : "mobileActionBar.primaryTarget",
          )}
          onEndTyping={onEndTyping}
        />
      </fieldset>
    </SchemaFieldGroup>
  );
}

function MediaEditor({
  value,
  websiteId,
  fieldLabel,
  required = true,
  artDirection,
  appearance,
  inputRef,
  focused,
  onFocus,
  onChange,
  onEndTyping,
}: {
  value: MediaAssetV3 | undefined;
  websiteId: string;
  fieldLabel: string;
  required?: boolean;
  artDirection?: "crop" | "frame";
  appearance: SchemaControlsAppearance;
  inputRef?: (el: HTMLInputElement | null) => void;
  focused?: boolean;
  onFocus?: () => void;
  onChange: (next: MediaAssetV3, coalesceSuffix: string | null) => void;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const current: MediaAssetV3 = value ?? {
    url: "",
    alt: "",
    focalPoint: { x: 0.5, y: 0.5 },
  };
  const [expanded, setExpanded] = useState(false);
  const [device, setDevice] = useState<MediaDeviceV3>("mobile");
  const override = current.responsive?.[device] ?? {};
  const change = (patch: Partial<MediaDeviceOverrideV3>, suffix: string | null = null) => onChange(updateDeviceMedia(current, device, { ...override, ...patch }), suffix ? `responsive.${device}.${suffix}` : null);
  const fp = current.focalPoint ?? { x: 0.5, y: 0.5 };
  const urlInputValue = isDataImageUrl(current.url) || isCloudMediaUrl(current.url) ? "" : current.url;

  return (
    <div className={cls.cardBox}>
      <div>
        <span className={cls.subLabel}>Image URL</span>
        <DraftUrlInput
          committedValue={urlInputValue}
          placeholder="https://… or /images/photo.jpg"
          ariaLabel={`${fieldLabel} URL`}
          appearance={appearance}
          inputRef={inputRef}
          focused={focused}
          onFocus={onFocus}
          onCommit={(val) => onChange({ ...current, url: val }, "url")}
          onBlur={onEndTyping}
        />
      </div>

      <ImageDropZone
        currentUrl={current.url}
        websiteId={websiteId}
        fieldLabel={fieldLabel}
        appearance={appearance}
        allowClear={!required}
        onSelectImage={(mediaUrl, suggestedAlt) =>
          onChange(
            {
              ...current,
              url: mediaUrl,
              alt: current.alt || suggestedAlt,
            },
            null,
          )
        }
        onClear={() => onChange({ ...current, url: "" }, null)}
      />

      <div>
        <span className={cls.subLabel}>Alt text</span>
        <input
          type="text"
          aria-label={`${fieldLabel} alt text`}
          value={current.alt}
          onChange={(e) => onChange({ ...current, alt: e.target.value }, "alt")}
          onBlur={onEndTyping}
          className={cls.input}
          placeholder="Accessible image description"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={`mb-0.5 flex items-center justify-between text-[11px] ${cls.mutedText}`}>
            <span>Focal X</span>
            <span className="tabular-nums">{fp.x.toFixed(2)}</span>
          </span>
          <input
            type="range"
            aria-label={`${fieldLabel} focal X`}
            min={0}
            max={1}
            step={0.05}
            value={fp.x}
            onChange={(e) =>
              onChange(
                {
                  ...current,
                  focalPoint: { x: Number(e.target.value), y: fp.y },
                },
                "focalX",
              )
            }
            onBlur={onEndTyping}
            className={`w-full ${cls.accentInput}`}
          />
        </label>
        <label className="block">
          <span className={`mb-0.5 flex items-center justify-between text-[11px] ${cls.mutedText}`}>
            <span>Focal Y</span>
            <span className="tabular-nums">{fp.y.toFixed(2)}</span>
          </span>
          <input
            type="range"
            aria-label={`${fieldLabel} focal Y`}
            min={0}
            max={1}
            step={0.05}
            value={fp.y}
            onChange={(e) =>
              onChange(
                {
                  ...current,
                  focalPoint: { x: fp.x, y: Number(e.target.value) },
                },
                "focalY",
              )
            }
            onBlur={onEndTyping}
            className={`w-full ${cls.accentInput}`}
          />
        </label>
      </div>
      {artDirection && current.url && (
        <div className="mt-2 border-t border-current/10 pt-2">
          <button type="button" aria-expanded={expanded} className={cls.linkBtn} onClick={() => setExpanded(v => !v)}>
            Responsive art direction {expanded ? "−" : "+"}
          </button>
          {expanded && (
            <div className="mt-2 space-y-2">
              <div role="group" aria-label={`${fieldLabel} device`} className="grid grid-cols-3 gap-1">
                {MEDIA_DEVICES.map(d => <button type="button" key={d} aria-pressed={device === d}
                  onClick={() => { onEndTyping?.(); setDevice(d); }}
                  className={`rounded border px-1 py-2 text-[11px] capitalize ${device === d ? "font-semibold border-current" : "border-current/20"}`}>{d}</button>)}
              </div>
              <p className={`text-[11px] ${cls.mutedText}`}>Choose the matching Preview device to see this crop. Unset choices use the original image and framing.</p>
              <div key={device} className="space-y-2">
                <span className={cls.subLabel}>Device image (optional)</span>
                <DraftUrlInput appearance={appearance} ariaLabel={`${fieldLabel} ${device} image URL`}
                  committedValue={isDataImageUrl(override.url ?? "") || isCloudMediaUrl(override.url) ? "" : override.url ?? ""}
                  placeholder="Use original image" onCommit={url => change({ url: url || undefined }, "url")} onBlur={onEndTyping} />
                <ImageDropZone currentUrl={override.url ?? ""} websiteId={websiteId} appearance={appearance}
                  fieldLabel={`${fieldLabel} ${device} image`} allowClear={Boolean(override.url)}
                  onSelectImage={url => change({ url })} onClear={() => change({ url: undefined })} />
                <div className="flex items-center justify-between gap-2">
                  <span className={cls.subLabel}>Device focal point</span>
                  <button type="button" className={cls.linkBtn} onClick={() => change({ focalPoint: override.focalPoint ? undefined : { ...fp } })}>
                    {override.focalPoint ? "Use original" : "Customize"}
                  </button>
                </div>
                {override.focalPoint && <div className="grid grid-cols-2 gap-2">
                  {(["x", "y"] as const).map(axis => <label key={axis} className="block text-[11px]">
                    Focal {axis.toUpperCase()}
                    <input className={`w-full ${cls.accentInput}`} type="range" min={0} max={1} step={0.05}
                      aria-label={`${fieldLabel} ${device} focal ${axis.toUpperCase()}`}
                      value={override.focalPoint?.[axis] ?? fp[axis]}
                      onChange={e => change({ focalPoint: { ...(override.focalPoint ?? fp), [axis]: Number(e.target.value) } }, `focal-${axis}`)} onBlur={onEndTyping}/>
                  </label>)}
                </div>}
                <label className="block"><span className={cls.subLabel}>Image fit</span>
                  <select aria-label={`${fieldLabel} ${device} fit`} className={cls.select} value={override.fit ?? ""}
                    onChange={e => change({ fit: (e.target.value || undefined) as MediaDeviceOverrideV3["fit"] })}>
                    <option value="">Original</option>{MEDIA_FITS.map(fit => <option key={fit} value={fit}>{fit === "cover" ? "Fill frame" : "Fit entire image"}</option>)}
                  </select>
                </label>
                {artDirection === "frame" && <label className="block"><span className={cls.subLabel}>Image frame</span>
                  <select aria-label={`${fieldLabel} ${device} aspect ratio`} className={cls.select} value={override.ratio ?? ""}
                    onChange={e => change({ ratio: (e.target.value || undefined) as MediaDeviceOverrideV3["ratio"] })}>
                    <option value="">Original</option>{MEDIA_RATIOS.map(ratio => <option key={ratio} value={ratio}>{ratio} ({ratio === "square" ? "1:1" : ratio === "portrait" ? "4:5" : ratio === "landscape" ? "4:3" : "16:9"})</option>)}
                  </select>
                </label>}
                {current.responsive?.[device] && <button type="button" className={cls.linkBtn} onClick={() => onChange(updateDeviceMedia(current, device, undefined), null)}>Reset {device} to original</button>}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ScalarFieldControl({
  field,
  value,
  displaySpec,
  effectiveFallback,
  onRestoreDefault,
  doc,
  schemaRegistry,
  appearance,
  focused,
  focusOnSelect = true,
  onFocus,
  onChange,
  onEndTyping,
}: {
  field: ScalarFieldDefV3;
  value: ScalarFieldValueV3 | undefined;
  displaySpec?: OptionalFieldDisplaySpec | null;
  effectiveFallback?: string;
  onRestoreDefault?: () => void;
  doc: WebsiteDocumentV3;
  schemaRegistry: V3ComponentRegistry;
  appearance: SchemaControlsAppearance;
  focused?: boolean;
  focusOnSelect?: boolean;
  onFocus?: () => void;
  onChange: (next: ScalarFieldValueV3, coalesceSuffix: string | null) => void;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const controlRef = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null>(null);
  const ring = focused ? cls.focusRing : "";
  const isOverridden = Boolean(displaySpec && typeof value === "string");
  const displayText =
    typeof value === "string"
      ? value
      : displaySpec && typeof effectiveFallback === "string"
        ? effectiveFallback
        : "";
  const restoreLabel =
    displaySpec?.restoreKind === "automatic" ? "Restore automatic" : "Restore default";

  useEffect(() => {
    const el = controlRef.current;
    if (focused && el) {
      if (focusOnSelect && document.activeElement !== el) {
        el.focus({ preventScroll: true });
      }
      el.scrollIntoView?.({ block: "center", behavior: preferredScrollBehavior() });
    }
  }, [focused, focusOnSelect]);

  switch (field.kind) {
    case "text":
      if (isProseTextField(field)) {
        return (
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className={`${cls.label} mb-0`}>
                {field.label}
                {field.required === false ? <span className={cls.optionalHint}>(optional)</span> : null}
              </label>
              {isOverridden && onRestoreDefault ? (
                <button type="button" onClick={onRestoreDefault} className={cls.linkBtn}>
                  {restoreLabel}
                </button>
              ) : null}
            </div>
            <textarea
              ref={(el) => {
                controlRef.current = el;
              }}
              rows={field.key === "heading" ? 2 : 3}
              maxLength={field.maxLength}
              aria-label={field.label}
              value={displayText}
              placeholder={displaySpec ? "Empty hides label" : (field.placeholder ?? "")}
              onFocus={onFocus}
              onChange={(e) => onChange(e.target.value, "text")}
              onBlur={onEndTyping}
              className={`${cls.textarea} resize-y ${ring}`}
            />
          </div>
        );
      }
      return (
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className={`${cls.label} mb-0`}>
              {field.label}
              {field.required === false ? <span className={cls.optionalHint}>(optional)</span> : null}
            </label>
            {isOverridden && onRestoreDefault ? (
              <button type="button" onClick={onRestoreDefault} className={cls.linkBtn}>
                {restoreLabel}
              </button>
            ) : null}
          </div>
          <input
            ref={(el) => {
              controlRef.current = el;
            }}
            type="text"
            aria-label={field.label}
            value={displayText}
            placeholder={displaySpec ? "Empty hides label" : (field.placeholder ?? "")}
            onFocus={onFocus}
            onChange={(e) => onChange(e.target.value, "text")}
            onBlur={onEndTyping}
            className={`${cls.input} ${ring}`}
          />
        </div>
      );
    case "multiline":
      return (
        <div>
          <label className={cls.label}>
            {field.label}
            {field.required === false ? <span className={cls.optionalHint}>(optional)</span> : null}
          </label>
          <textarea
            ref={(el) => {
              controlRef.current = el;
            }}
            rows={3}
            aria-label={field.label}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder ?? ""}
            onFocus={onFocus}
            onChange={(e) => onChange(e.target.value, "text")}
            onBlur={onEndTyping}
            className={`${cls.textarea} resize-y ${ring}`}
          />
        </div>
      );
    case "select":
      return (
        <div>
          <label className={cls.label}>{field.label}</label>
          <select
            ref={(el) => {
              controlRef.current = el;
            }}
            aria-label={field.label}
            value={typeof value === "string" ? value : field.defaultValue ?? field.choices[0]?.value ?? ""}
            onFocus={onFocus}
            onChange={(e) => onChange(e.target.value, null)}
            className={`${cls.select} ${ring}`}
          >
            {field.choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      );
    case "icon":
      return (
        <div>
          <label className={cls.label}>
            {field.label}
            {field.required === false ? <span className={cls.optionalHint}>(optional)</span> : null}
          </label>
          {field.choices && field.choices.length > 0 ? (
            <select
              ref={(el) => {
                controlRef.current = el;
              }}
              aria-label={field.label}
              value={typeof value === "string" ? value : ""}
              onFocus={onFocus}
              onChange={(e) => onChange(e.target.value, null)}
              className={`${cls.select} ${ring}`}
            >
              {field.required === false ? <option value="">None</option> : null}
              {field.choices.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <select
              ref={(el) => {
                controlRef.current = el;
              }}
              aria-label={field.label}
              value={typeof value === "string" ? value : ""}
              onFocus={onFocus}
              onChange={(e) => onChange(e.target.value, null)}
              className={`${cls.select} ${ring}`}
            >
              <option value="">None</option>
              {ICON_SUGGESTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </div>
      );
    case "media":
      return (
        <div>
          <span className={cls.label}>{field.label}</span>
          <MediaEditor
            value={value && typeof value === "object" && "url" in value ? (value as MediaAssetV3) : undefined}
            websiteId={doc.websiteId}
            fieldLabel={field.label}
            required={field.required !== false}
            artDirection={field.artDirection}
            appearance={appearance}
            inputRef={(el) => {
              controlRef.current = el;
            }}
            focused={focused}
            onFocus={onFocus}
            onChange={(next, suffix) => onChange(next, suffix)}
            onEndTyping={onEndTyping}
          />
        </div>
      );
    case "link":
      return (
        <div>
          <span className={cls.label}>
            {field.label}
            {field.required === false ? <span className={cls.optionalHint}>(optional)</span> : null}
          </span>
          <LinkEditor
            value={value && typeof value === "object" && "type" in value ? (value as LinkTargetV3) : undefined}
            allowedTypes={field.allowedTypes}
            doc={doc}
            schemaRegistry={schemaRegistry}
            appearance={appearance}
            onChange={(next, discrete) => onChange(next, discrete ? null : "link")}
            onEndTyping={onEndTyping}
          />
        </div>
      );
  }
}

function parseListFieldFocus(
  focusedFieldKey: string | null | undefined,
  listKey: string,
): { index: number; subKey: string } | null {
  if (!focusedFieldKey) return null;
  const prefix = `${listKey}[`;
  if (!focusedFieldKey.startsWith(prefix)) return null;
  const rest = focusedFieldKey.slice(prefix.length);
  const match = /^(\d+)\]\.([A-Za-z0-9_]+)$/.exec(rest);
  if (!match) return null;
  return { index: Number(match[1]), subKey: match[2] };
}

const PREFERRED_LIST_SUMMARY_KEYS = [
  "title",
  "name",
  "question",
  "heading",
  "label",
  "value",
  "category",
];

function ListFieldEditor({
  field,
  items,
  doc,
  pageId,
  section,
  role,
  schemaRegistry,
  appearance,
  focusedFieldKey = null,
  focusOnSelect = true,
  onFocusField,
  commit,
  onEndTyping,
}: {
  field: ListFieldDefV3;
  items: ListItemV3[];
  doc: WebsiteDocumentV3;
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  schemaRegistry: V3ComponentRegistry;
  appearance: SchemaControlsAppearance;
  focusedFieldKey?: string | null;
  focusOnSelect?: boolean;
  onFocusField?: (fieldKey: string) => void;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  const sectionId = section.id;
  const cls = CLASSES[appearance];
  const minItems = field.minItems ?? 0;
  const maxItems = field.maxItems ?? 100;
  const focusedTarget = parseListFieldFocus(focusedFieldKey, field.key);
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    if (focusedTarget && items[focusedTarget.index]) {
      return items[focusedTarget.index].id;
    }
    return items[0]?.id ?? null;
  });
  const [prevFocusedKey, setPrevFocusedKey] = useState<string | null>(focusedFieldKey);
  if (focusedFieldKey !== prevFocusedKey) {
    setPrevFocusedKey(focusedFieldKey);
    const targetItem = focusedTarget ? items[focusedTarget.index] : undefined;
    if (targetItem && targetItem.id !== expandedId) {
      setExpandedId(targetItem.id);
    }
  }

  return (
    <div className={cls.cardBox}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-medium ${cls.primaryText}`}>
          {field.label}{" "}
          <span className={`tabular-nums ${cls.mutedText}`}>
            ({items.length}/{maxItems})
          </span>
        </span>
        <button
          type="button"
          disabled={items.length >= maxItems}
          onClick={() => {
            commit((currentDoc) => {
              const newItem = buildDefaultListItem(field, items, currentDoc);
              return addInspectedListItem(
                currentDoc,
                role,
                pageId,
                sectionId,
                field.key,
                newItem,
                schemaRegistry,
              );
            }, null);
          }}
          className={cls.smallBtn}
        >
          + Add item
        </button>
      </div>

      {items.length === 0 ? (
        <p className={`py-2 text-center text-[11px] ${cls.mutedText}`}>No items yet.</p>
      ) : (
        <div className="space-y-1.5">
          {items.map((item, idx) => {
            const summaryField =
              field.itemFields.find(
                (f) =>
                  PREFERRED_LIST_SUMMARY_KEYS.includes(f.key) &&
                  typeof item[f.key] === "string" &&
                  (item[f.key] as string).trim(),
              ) ??
              field.itemFields.find(
                (f) =>
                  f.key !== "indexLabel" &&
                  typeof item[f.key] === "string" &&
                  (item[f.key] as string).trim(),
              ) ??
              field.itemFields[0];
            const rawSummary = summaryField ? item[summaryField.key] : "";
            const title =
              typeof rawSummary === "string" && rawSummary.trim()
                ? rawSummary.trim()
                : `Item ${idx + 1}`;
            const isOpen = expandedId === item.id;

            return (
              <div key={item.id} className={cls.itemBox}>
                <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className={`min-w-0 flex-1 truncate text-left text-xs font-medium ${cls.primaryText}`}
                  >
                    <span className={`mr-2 tabular-nums text-[10px] ${cls.mutedText}`}>
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {title}
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Move ${title} up`}
                      disabled={idx === 0}
                      onClick={() =>
                        commit(
                          (currentDoc) =>
                            moveInspectedListItem(
                              currentDoc,
                              role,
                              pageId,
                              sectionId,
                              field.key,
                              item.id,
                              -1,
                              schemaRegistry,
                            ),
                          null,
                        )
                      }
                      className={cls.smallBtn}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${title} down`}
                      disabled={idx === items.length - 1}
                      onClick={() =>
                        commit(
                          (currentDoc) =>
                            moveInspectedListItem(
                              currentDoc,
                              role,
                              pageId,
                              sectionId,
                              field.key,
                              item.id,
                              1,
                              schemaRegistry,
                            ),
                          null,
                        )
                      }
                      className={cls.smallBtn}
                    >
                      Dn
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${title}`}
                      disabled={items.length <= minItems}
                      onClick={() =>
                        commit(
                          (currentDoc) =>
                            removeInspectedListItem(
                              currentDoc,
                              role,
                              pageId,
                              sectionId,
                              field.key,
                              item.id,
                              schemaRegistry,
                            ),
                          null,
                        )
                      }
                      className={cls.dangerBtn}
                    >
                      Del
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className={`space-y-2.5 px-2.5 py-2.5 ${cls.itemBorder}`}>
                    {field.itemFields.filter(sub => isContextualListItemFieldVisible(section, sub.key) && (sub.key !== "alternateImage" || section.options?.photoHover === "swap")).map((sub) => {
                      const resolved = resolveEffectiveListItemDisplayValue(
                        section,
                        field.key,
                        idx,
                        item[sub.key],
                        sub.key,
                      );
                      return (
                        <ScalarFieldControl
                          key={sub.key}
                          field={sub}
                          value={item[sub.key]}
                          displaySpec={resolved.spec}
                          effectiveFallback={resolved.value}
                          onRestoreDefault={
                            resolved.spec
                              ? () =>
                                  commit(
                                    (currentDoc) =>
                                      updateInspectedListItem(
                                        currentDoc,
                                        role,
                                        pageId,
                                        sectionId,
                                        field.key,
                                        item.id,
                                        { [sub.key]: undefined },
                                        schemaRegistry,
                                      ),
                                    null,
                                  )
                              : undefined
                          }
                          doc={doc}
                          schemaRegistry={schemaRegistry}
                          appearance={appearance}
                          focused={focusedTarget?.index === idx && focusedTarget.subKey === sub.key}
                          focusOnSelect={focusOnSelect}
                          onFocus={
                            onFocusField ? () => onFocusField(`${field.key}[${idx}].${sub.key}`) : undefined
                          }
                          onChange={(nextVal, suffix) =>
                            commit(
                              (currentDoc) =>
                                updateInspectedListItem(
                                  currentDoc,
                                  role,
                                  pageId,
                                  sectionId,
                                  field.key,
                                  item.id,
                                  { [sub.key]: nextVal },
                                  schemaRegistry,
                                ),
                              suffix
                                ? `v3build:${sectionId}:${field.key}:${item.id}:${sub.key}:${suffix}`
                                : null,
                            )
                          }
                          onEndTyping={onEndTyping}
                        />
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const LEGACY_CONTACT_ROW_FIELD_KEYS = new Set([
  "addressLabel",
  "telephoneLabel",
  "contactEmailLabel",
  "hoursLabel",
]);

const LEGACY_CONTACT_ROW_OPTION_KEYS = new Set([
  "showAddress",
  "showPhone",
  "showEmail",
  "showHours",
]);

function nextContactRowId(existing: readonly ListItemV3[], source: ContactRowSource): string {
  const used = new Set(existing.map((it) => it.id));
  const base = `row-${source}`;
  if (!used.has(base) && V3_ID_PATTERN.test(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!used.has(candidate)) return candidate;
  }
  return `row-${Date.now()}`;
}

function BoundContactBrandValueInput({
  source,
  doc,
  schemaRegistry,
  appearance,
  focused = false,
  focusOnSelect = true,
  onFocus,
  commit,
  onEndTyping,
}: {
  source: Exclude<ContactRowSource, "custom">;
  doc: WebsiteDocumentV3;
  schemaRegistry: V3ComponentRegistry;
  appearance: SchemaControlsAppearance;
  focused?: boolean;
  focusOnSelect?: boolean;
  onFocus?: () => void;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const multiline = source === "address" || source === "hours";
  const storedValue = readBoundBrandValue(doc.brand, source);
  const [draft, setDraft] = useState(storedValue);
  const [seen, setSeen] = useState(storedValue);
  const [errorText, setErrorText] = useState("");
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  if (storedValue !== seen) {
    setSeen(storedValue);
    setDraft(storedValue);
    setErrorText("");
  }

  useEffect(() => {
    const el = inputRef.current;
    if (focused && el) {
      if (focusOnSelect && document.activeElement !== el) {
        el.focus({ preventScroll: true });
      }
      el.scrollIntoView?.({ block: "center", behavior: preferredScrollBehavior() });
    }
  }, [focused, focusOnSelect]);

  const label = `${defaultContactRowLabel(source)} value`;
  const placeholder =
    source === "linkedin"
      ? "linkedin.com/in/yourname or handle"
      : source === "instagram"
        ? "@yourbusiness"
        : source === "facebook"
          ? "facebook.com/yourbusiness"
          : source === "phone"
            ? "+1 (503) 555-0148"
            : source === "email"
              ? "hello@yourbusiness.com"
              : source === "hours"
                ? "Mon–Fri · 9:00 AM – 6:00 PM"
                : "Street address, city, postal code";

  const handleChange = (nextVal: string) => {
    setDraft(nextVal);
    if (!multiline && /[\r\n]/.test(nextVal)) {
      setErrorText("This field must stay on a single line.");
      return;
    }
    const normalized = multiline ? nextVal.replace(/\r\n?/g, "\n") : nextVal;
    const check = updateV3BrandField(doc, source, normalized, schemaRegistry);
    if (!check.ok) {
      setErrorText(check.reason);
      return;
    }
    setErrorText("");
    commit((currentDoc) => {
      const applied = updateV3BrandField(currentDoc, source, normalized, schemaRegistry);
      return applied.ok ? applied.doc : currentDoc;
    }, `v3brand:${source}`);
  };

  const ring = focused ? cls.focusRing : "";

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className={`${cls.subLabel} mb-0`}>Shared business information</span>
      </div>
      {multiline ? (
        <textarea
          ref={(el) => {
            inputRef.current = el;
          }}
          rows={2}
          aria-label={label}
          value={draft}
          placeholder={placeholder}
          onFocus={onFocus}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={onEndTyping}
          className={`${cls.textarea} resize-y ${ring}`}
        />
      ) : (
        <input
          ref={(el) => {
            inputRef.current = el;
          }}
          type={source === "email" ? "email" : source === "phone" ? "tel" : "text"}
          aria-label={label}
          value={draft}
          placeholder={placeholder}
          onFocus={onFocus}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={onEndTyping}
          className={`${cls.input} ${ring}`}
        />
      )}
      {errorText ? (
        <p role="alert" className={cls.warningText}>
          {errorText}
        </p>
      ) : appearance !== "editor" ? (
        <p className={`mt-1 text-[11px] leading-relaxed ${cls.mutedText}`}>
          {storedValue.trim()
            ? "Synced across header, footer, contact sections, and {{tokens}}."
            : "Empty values stay hidden on the page until you enter details."}
        </p>
      ) : null}
    </div>
  );
}

function ensureMaterializedContactRows(
  currentDoc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  schemaRegistry: V3ComponentRegistry,
): WebsiteDocumentV3 {
  const currentSec = getInspectedSection(currentDoc, role, pageId, sectionId);
  if (!currentSec || currentSec.data[fieldKey] !== undefined) return currentDoc;
  return updateInspectedData(
    currentDoc,
    role,
    pageId,
    sectionId,
    fieldKey,
    legacyContactRows(currentSec),
    schemaRegistry,
  );
}

function ContactRowsEditor({
  field,
  doc,
  pageId,
  section,
  role,
  schemaRegistry,
  appearance,
  focusedFieldKey = null,
  focusOnSelect = true,
  onFocusField,
  commit,
  onEndTyping,
}: {
  field: ListFieldDefV3;
  doc: WebsiteDocumentV3;
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  schemaRegistry: V3ComponentRegistry;
  appearance: SchemaControlsAppearance;
  focusedFieldKey?: string | null;
  focusOnSelect?: boolean;
  onFocusField?: (fieldKey: string) => void;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  const sectionId = section.id;
  const cls = CLASSES[appearance];
  const maxItems = field.maxItems ?? 16;
  const items = section.data[field.key] !== undefined
    ? (Array.isArray(section.data[field.key]) ? (section.data[field.key] as ListItemV3[]) : [])
    : readContactRows(section);
  const focusedTarget = parseListFieldFocus(focusedFieldKey, field.key);

  const [selectedPresetId, setSelectedPresetId] = useState<string>("custom");
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    if (focusedTarget && items[focusedTarget.index]) {
      return items[focusedTarget.index].id;
    }
    return items[0]?.id ?? null;
  });
  const [prevFocusedKey, setPrevFocusedKey] = useState<string | null>(focusedFieldKey);
  if (focusedFieldKey !== prevFocusedKey) {
    setPrevFocusedKey(focusedFieldKey);
    const targetItem = focusedTarget ? items[focusedTarget.index] : undefined;
    if (targetItem && targetItem.id !== expandedId) {
      setExpandedId(targetItem.id);
    }
  }

  const handleAddPreset = (presetId: string) => {
    if (items.length >= maxItems) return;
    const presetItem = buildContactRowPreset(presetId);
    const source: ContactRowSource = isContactRowSource(presetItem.source) ? presetItem.source : "custom";
    const id = nextContactRowId(items, source);
    commit((currentDoc) => {
      const prepared = ensureMaterializedContactRows(
        currentDoc,
        role,
        pageId,
        sectionId,
        field.key,
        schemaRegistry,
      );
      return addInspectedListItem(
        prepared,
        role,
        pageId,
        sectionId,
        field.key,
        { ...presetItem, id },
        schemaRegistry,
      );
    }, null);
    setExpandedId(id);
  };

  const sourceField = field.itemFields.find((f) => f.key === "source");
  const labelField = field.itemFields.find((f) => f.key === "label");
  const valueField = field.itemFields.find((f) => f.key === "value");

  return (
    <div className={cls.cardBox}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`text-xs font-medium ${cls.primaryText}`}>
          {field.label}{" "}
          <span className={`tabular-nums ${cls.mutedText}`}>
            ({items.length}/{maxItems})
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <select
          aria-label="Contact detail preset"
          value={selectedPresetId}
          onChange={(e) => setSelectedPresetId(e.target.value)}
          className={cls.select}
        >
          {CONTACT_ROW_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={items.length >= maxItems}
          onClick={() => handleAddPreset(selectedPresetId)}
          className={cls.smallBtn}
        >
          + Add detail
        </button>
      </div>

      {items.length === 0 ? (
        <div className={`space-y-2 rounded-lg border border-dashed border-border-subtle px-3 py-4 text-center`}>
          <p className={`text-[11px] ${cls.mutedText}`}>
            No contact details shown. Add phone, email, address, hours, social, or custom rows.
          </p>
          <button
            type="button"
            disabled={items.length >= maxItems}
            onClick={() => handleAddPreset(selectedPresetId)}
            className={cls.smallBtn}
          >
            Add contact detail
          </button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {items.map((item, idx) => {
            const resolved = resolveContactRow(item, doc);
            const source = resolved.source;
            const summaryLabel =
              typeof item.label === "string"
                ? item.label.trim() || "(Hidden label)"
                : defaultContactRowLabel(source);
            const isOpen = expandedId === item.id;
            const resolvedLabel = resolveEffectiveListItemDisplayValue(
              section,
              field.key,
              idx,
              item.label,
              "label",
            );
            const hasExplicitLink = Boolean(
              item.link && typeof item.link === "object" && "type" in item.link,
            );

            return (
              <div key={item.id} className={cls.itemBox}>
                <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className={`min-w-0 flex-1 truncate text-left text-xs font-medium ${cls.primaryText}`}
                  >
                    <span className={`mr-2 tabular-nums text-[10px] ${cls.mutedText}`}>
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {summaryLabel}
                    {resolved.value ? (
                      <span className={`ml-1.5 text-[11px] font-normal ${cls.mutedText}`}>
                        · {resolved.value}
                      </span>
                    ) : null}
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Move ${summaryLabel} up`}
                      disabled={idx === 0}
                      onClick={() =>
                        commit((currentDoc) => {
                          const prepared = ensureMaterializedContactRows(
                            currentDoc,
                            role,
                            pageId,
                            sectionId,
                            field.key,
                            schemaRegistry,
                          );
                          return moveInspectedListItem(
                            prepared,
                            role,
                            pageId,
                            sectionId,
                            field.key,
                            item.id,
                            -1,
                            schemaRegistry,
                          );
                        }, null)
                      }
                      className={cls.smallBtn}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${summaryLabel} down`}
                      disabled={idx === items.length - 1}
                      onClick={() =>
                        commit((currentDoc) => {
                          const prepared = ensureMaterializedContactRows(
                            currentDoc,
                            role,
                            pageId,
                            sectionId,
                            field.key,
                            schemaRegistry,
                          );
                          return moveInspectedListItem(
                            prepared,
                            role,
                            pageId,
                            sectionId,
                            field.key,
                            item.id,
                            1,
                            schemaRegistry,
                          );
                        }, null)
                      }
                      className={cls.smallBtn}
                    >
                      Dn
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${summaryLabel}`}
                      onClick={() =>
                        commit((currentDoc) => {
                          const prepared = ensureMaterializedContactRows(
                            currentDoc,
                            role,
                            pageId,
                            sectionId,
                            field.key,
                            schemaRegistry,
                          );
                          return removeInspectedListItem(
                            prepared,
                            role,
                            pageId,
                            sectionId,
                            field.key,
                            item.id,
                            schemaRegistry,
                          );
                        }, null)
                      }
                      className={cls.dangerBtn}
                    >
                      Del
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className={`space-y-2.5 px-2.5 py-2.5 ${cls.itemBorder}`}>
                    {sourceField && sourceField.kind === "select" ? (
                      <div>
                        <label className={cls.label}>Detail type</label>
                        <select
                          aria-label={`${summaryLabel} detail type`}
                          value={source}
                          onChange={(e) => {
                            const nextSource = e.target.value as ContactRowSource;
                            commit((currentDoc) => {
                              const prepared = ensureMaterializedContactRows(
                                currentDoc,
                                role,
                                pageId,
                                sectionId,
                                field.key,
                                schemaRegistry,
                              );
                              return updateInspectedListItem(
                                prepared,
                                role,
                                pageId,
                                sectionId,
                                field.key,
                                item.id,
                                {
                                  source: nextSource,
                                  ...(nextSource === "custom"
                                    ? { value: typeof item.value === "string" ? item.value : "" }
                                    : { value: undefined }),
                                },
                                schemaRegistry,
                              );
                            }, null);
                          }}
                          className={cls.select}
                        >
                          {sourceField.choices.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}

                    {labelField ? (
                      <ScalarFieldControl
                        field={labelField}
                        value={item.label}
                        displaySpec={resolvedLabel.spec}
                        effectiveFallback={resolvedLabel.value}
                        onRestoreDefault={
                          resolvedLabel.spec
                            ? () =>
                                commit((currentDoc) => {
                                  const prepared = ensureMaterializedContactRows(
                                    currentDoc,
                                    role,
                                    pageId,
                                    sectionId,
                                    field.key,
                                    schemaRegistry,
                                  );
                                  return updateInspectedListItem(
                                    prepared,
                                    role,
                                    pageId,
                                    sectionId,
                                    field.key,
                                    item.id,
                                    { label: undefined },
                                    schemaRegistry,
                                  );
                                }, null)
                            : undefined
                        }
                        doc={doc}
                        schemaRegistry={schemaRegistry}
                        appearance={appearance}
                        focused={focusedTarget?.index === idx && focusedTarget.subKey === "label"}
                        focusOnSelect={focusOnSelect}
                        onFocus={
                          onFocusField ? () => onFocusField(`${field.key}[${idx}].label`) : undefined
                        }
                        onChange={(nextVal, suffix) =>
                          commit((currentDoc) => {
                            const prepared = ensureMaterializedContactRows(
                              currentDoc,
                              role,
                              pageId,
                              sectionId,
                              field.key,
                              schemaRegistry,
                            );
                            return updateInspectedListItem(
                              prepared,
                              role,
                              pageId,
                              sectionId,
                              field.key,
                              item.id,
                              { label: nextVal },
                              schemaRegistry,
                            );
                          }, suffix ? `v3build:${sectionId}:${field.key}:${item.id}:label:${suffix}` : null)
                        }
                        onEndTyping={onEndTyping}
                      />
                    ) : null}

                    {source === "custom" ? (
                      valueField ? (
                        <ScalarFieldControl
                          field={valueField}
                          value={item.value}
                          doc={doc}
                          schemaRegistry={schemaRegistry}
                          appearance={appearance}
                          focused={focusedTarget?.index === idx && focusedTarget.subKey === "value"}
                          focusOnSelect={focusOnSelect}
                          onFocus={
                            onFocusField ? () => onFocusField(`${field.key}[${idx}].value`) : undefined
                          }
                          onChange={(nextVal, suffix) =>
                            commit((currentDoc) => {
                              const prepared = ensureMaterializedContactRows(
                                currentDoc,
                                role,
                                pageId,
                                sectionId,
                                field.key,
                                schemaRegistry,
                              );
                              return updateInspectedListItem(
                                prepared,
                                role,
                                pageId,
                                sectionId,
                                field.key,
                                item.id,
                                { value: nextVal },
                                schemaRegistry,
                              );
                            }, suffix ? `v3build:${sectionId}:${field.key}:${item.id}:value:${suffix}` : null)
                          }
                          onEndTyping={onEndTyping}
                        />
                      ) : null
                    ) : (
                      <BoundContactBrandValueInput
                        source={source}
                        doc={doc}
                        schemaRegistry={schemaRegistry}
                        appearance={appearance}
                        focused={focusedTarget?.index === idx && focusedTarget.subKey === "value"}
                        focusOnSelect={focusOnSelect}
                        onFocus={
                          onFocusField ? () => onFocusField(`${field.key}[${idx}].value`) : undefined
                        }
                        commit={commit}
                        onEndTyping={onEndTyping}
                      />
                    )}

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className={`${cls.subLabel} mb-0`}>
                          Link <span className={cls.optionalHint}>(optional)</span>
                        </span>
                        {hasExplicitLink ? (
                          <button
                            type="button"
                            onClick={() =>
                              commit((currentDoc) => {
                                const prepared = ensureMaterializedContactRows(
                                  currentDoc,
                                  role,
                                  pageId,
                                  sectionId,
                                  field.key,
                                  schemaRegistry,
                                );
                                return updateInspectedListItem(
                                  prepared,
                                  role,
                                  pageId,
                                  sectionId,
                                  field.key,
                                  item.id,
                                  { link: undefined },
                                  schemaRegistry,
                                );
                              }, null)
                            }
                            className={cls.linkBtn}
                          >
                            Clear link
                          </button>
                        ) : null}
                      </div>

                      {hasExplicitLink ? (
                        <LinkEditor
                          value={item.link as LinkTargetV3}
                          doc={doc}
                          schemaRegistry={schemaRegistry}
                          appearance={appearance}
                          onChange={(nextLink, discrete) =>
                            commit((currentDoc) => {
                              const prepared = ensureMaterializedContactRows(
                                currentDoc,
                                role,
                                pageId,
                                sectionId,
                                field.key,
                                schemaRegistry,
                              );
                              return updateInspectedListItem(
                                prepared,
                                role,
                                pageId,
                                sectionId,
                                field.key,
                                item.id,
                                { link: nextLink },
                                schemaRegistry,
                              );
                            }, discrete ? null : `v3build:${sectionId}:${field.key}:${item.id}:link`)
                          }
                          onEndTyping={onEndTyping}
                        />
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] ${cls.mutedText}`}>
                            {source === "phone" ||
                            source === "email" ||
                            source === "linkedin" ||
                            source === "instagram" ||
                            source === "facebook"
                              ? "Links automatically when filled."
                              : "No link attached."}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              commit((currentDoc) => {
                                const prepared = ensureMaterializedContactRows(
                                  currentDoc,
                                  role,
                                  pageId,
                                  sectionId,
                                  field.key,
                                  schemaRegistry,
                                );
                                return updateInspectedListItem(
                                  prepared,
                                  role,
                                  pageId,
                                  sectionId,
                                  field.key,
                                  item.id,
                                  { link: resolved.link ?? { type: "url", value: "https://" } },
                                  schemaRegistry,
                                );
                              }, null)
                            }
                            className={cls.smallBtn}
                          >
                            + Add link
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SchemaContentFieldsEditor({
  doc,
  pageId,
  section,
  role,
  variant,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  focusedFieldKey = null,
  focusOnSelect = true,
  onFocusField,
  commit,
  onEndTyping,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  variant: VariantDefinitionV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  focusedFieldKey?: string | null;
  focusOnSelect?: boolean;
  onFocusField?: (fieldKey: string) => void;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  const isContactRows = isContactRowsVariant(section.type, section.variant);
  const visibleFields = variant.fields.filter(field =>
    (!isContactRows || !LEGACY_CONTACT_ROW_FIELD_KEYS.has(field.key)) &&
    isContextualFieldVisible(section, field.key),
  );

  if (visibleFields.length === 0) {
    return (
      <p className={`text-xs ${CLASSES[appearance].mutedText}`}>
        This variant has no editable content fields.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {visibleFields.map((field: FieldDefV3) => {
        if (field.kind === "list") {
          if (field.key === "contactRows" && isContactRows) {
            return (
              <ContactRowsEditor
                key={field.key}
                field={field}
                doc={doc}
                pageId={pageId}
                section={section}
                role={role}
                schemaRegistry={schemaRegistry}
                appearance={appearance}
                focusedFieldKey={focusedFieldKey}
                focusOnSelect={focusOnSelect}
                onFocusField={onFocusField}
                commit={commit}
                onEndTyping={onEndTyping}
              />
            );
          }

          const items = Array.isArray(section.data[field.key])
            ? (section.data[field.key] as ListItemV3[])
            : [];
          return (
            <ListFieldEditor
              key={field.key}
              field={field}
              items={items}
              doc={doc}
              pageId={pageId}
              section={section}
              role={role}
              schemaRegistry={schemaRegistry}
              appearance={appearance}
              focusedFieldKey={focusedFieldKey}
              focusOnSelect={focusOnSelect}
              onFocusField={onFocusField}
              commit={commit}
              onEndTyping={onEndTyping}
            />
          );
        }

        const resolvedScalar = resolveEffectiveScalarDisplayValue(section, field.key);
        return (
          <ScalarFieldControl
            key={field.key}
            field={field}
            value={section.data[field.key] as ScalarFieldValueV3 | undefined}
            displaySpec={resolvedScalar.spec}
            effectiveFallback={resolvedScalar.value}
            onRestoreDefault={
              resolvedScalar.spec
                ? () =>
                    commit(
                      (currentDoc) =>
                        updateInspectedData(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          field.key,
                          undefined,
                          schemaRegistry,
                        ),
                      null,
                    )
                : undefined
            }
            doc={doc}
            schemaRegistry={schemaRegistry}
            appearance={appearance}
            focused={focusedFieldKey === field.key}
            focusOnSelect={focusOnSelect}
            onFocus={onFocusField ? () => onFocusField(field.key) : undefined}
            onChange={(nextVal, suffix) =>
              commit(
                (currentDoc) =>
                  updateInspectedData(
                    currentDoc,
                    role,
                    pageId,
                    section.id,
                    field.key,
                    nextVal,
                    schemaRegistry,
                  ),
                suffix ? `v3build:${section.id}:${field.key}:${suffix}` : null,
              )
            }
            onEndTyping={onEndTyping}
          />
        );
      })}
    </div>
  );
}

export function SchemaVariantSelector({
  doc,
  pageId,
  section,
  role,
  variant,
  allVariants,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  showTechnicalIds = false,
  commit,
  onLoadSample,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  variant: VariantDefinitionV3;
  allVariants: readonly VariantDefinitionV3[];
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  showTechnicalIds?: boolean;
  commit: SchemaCommitFn;
  onLoadSample?: () => void;
}) {
  const cls = CLASSES[appearance];
  const [pending, setPending] = useState<{ sectionId: string; previous: string; next: string } | null>(null);
  const nextId = pending?.sectionId === section.id && pending.previous === section.variant ? pending.next : null;
  const impact = nextId ? inspectVariantSwitch(doc, role, pageId, section.id, nextId, schemaRegistry) : null;
  const apply = (nextVariantId: string, keepCopy = false) => {
    commit(currentDoc => applyInspectedVariantSwitch(
      currentDoc, role, pageId, section.id, section.variant, nextVariantId, keepCopy, schemaRegistry,
    ), null);
    setPending(null);
  };
  const choose = (nextVariantId: string) => {
    if (nextVariantId === section.variant) { setPending(null); return; }
    const preview = inspectVariantSwitch(doc, role, pageId, section.id, nextVariantId, schemaRegistry);
    // Compatible changes are immediate; operations that alter saved content,
    // customization or Pitch bindings require an explicit choice.
    if (preview && preview.changed.length === 0 && preview.introduced.length === 0) apply(nextVariantId);
    else setPending({ sectionId: section.id, previous: section.variant, next: nextVariantId });
  };
  return (
    <div>
      <label className={cls.label}>Layout variant</label>
      <select
        aria-label="Layout variant"
        value={nextId ?? section.variant}
        onChange={e => choose(e.target.value)}
        className={cls.select}
      >
        {allVariants
          .filter((v) => !v.deprecated || v.id === section.variant)
          .map((v) => (
            <option key={v.id} value={v.id}>
              {showTechnicalIds ? `${v.label} (${v.id})` : v.label}
            </option>
          ))}
      </select>
      {nextId ? (
        <div role="group" aria-label="Review layout change" className={`mt-2 space-y-2 p-3 ${cls.cardBox}`}>
          {impact ? <>
            <p className={`text-xs font-medium ${cls.primaryText}`}>Review layout change</p>
            <p className={`text-xs ${cls.mutedText}`}>{impact.keeps} populated {impact.keeps === 1 ? "field stays" : "fields stay"} unchanged.</p>
            {impact.changed.length > 0 && <p className={`text-xs ${cls.warningText}`}>
              Content or settings may change or be removed: {impact.changed.join(", ")}.
            </p>}
            {impact.introduced.length > 0 && <p className={`text-xs ${cls.mutedText}`}>
              New sample content: {impact.introduced.join(", ")}.
            </p>}
            <p className={`text-xs ${cls.mutedText}`}>Undo restores the previous layout in this editing session.
              {impact.canKeepCopy ? " Keep a copy to retain the original content after saving. The copy is added below this section; remove it when no longer needed." :
                role === "body" ? " The page is full, so a copy cannot be added." : " Global header and footer layouts cannot be duplicated."}
            </p>
            <div className="flex flex-wrap gap-2">
              {impact.canKeepCopy && <button type="button" className={cls.smallBtn} onClick={() => apply(nextId, true)}>Keep copy &amp; switch</button>}
              <button type="button" className={cls.smallBtn} onClick={() => apply(nextId)}>Switch layout</button>
              <button type="button" className={cls.smallBtn} onClick={() => setPending(null)}>Cancel</button>
            </div>
          </> : <>
            <p role="status" className={`text-xs ${cls.warningText}`}>That layout could not be applied without invalid content. Your current layout is unchanged.</p>
            <button type="button" className={cls.smallBtn} onClick={() => setPending(null)}>Cancel</button>
          </>}
        </div>
      ) : null}
      {appearance !== "editor" && variant.description ? (
        <p className={`mt-1.5 text-[11px] leading-relaxed ${cls.mutedText}`}>
          {variant.description}
        </p>
      ) : null}
      {onLoadSample ? (
        <button
          type="button"
          onClick={onLoadSample}
          className="mt-2.5 w-full border border-white/15 bg-[#141413] px-2.5 py-1.5 text-[11px] text-white/80 transition-colors hover:border-[#d9865b] hover:text-white"
        >
          Load variant sample &amp; typography
        </button>
      ) : null}
    </div>
  );
}

export function SchemaPageChromeModeEditor({
  doc,
  pageId,
  role,
  appearance = "editor",
  allowHidden = false,
  commit,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  role: "header" | "footer";
  appearance?: SchemaControlsAppearance;
  allowHidden?: boolean;
  commit: SchemaCommitFn;
}) {
  const cls = CLASSES[appearance];
  const page = doc.pages.find((p) => p.id === pageId);

  return (
    <div>
      <label className={cls.label}>
        {role === "header" ? "Header display on this page" : "Footer display on this page"}
      </label>
      <select
        aria-label={role === "header" ? "Header mode for page" : "Footer mode for page"}
        value={
          role === "header"
            ? page?.chrome?.header ?? "inherit"
            : page?.chrome?.footer ?? "inherit"
        }
        onChange={(e) => {
          const val = e.target.value;
          commit((currentDoc) => {
            const currentPage = currentDoc.pages.find((p) => p.id === pageId);
            const currentOverride = currentPage?.chrome ?? {};
            if (role === "header") {
              return setPageChromeOverride(currentDoc, pageId, {
                ...currentOverride,
                header: val as HeaderModeV3,
              });
            }
            return setPageChromeOverride(currentDoc, pageId, {
              ...currentOverride,
              footer: val as FooterModeV3,
            });
          }, null);
        }}
        className={cls.select}
      >
        {role === "header" ? (
          <>
            <option value="inherit">Standard (default)</option>
            <option value="overlay">Overlay (transparent over hero)</option>
            <option value="minimal">Minimal (compact)</option>
            {allowHidden ? <option value="hidden">Hidden on this page</option> : null}
          </>
        ) : (
          <>
            <option value="inherit">Standard (default)</option>
            <option value="minimal">Minimal (single bar)</option>
            {allowHidden ? <option value="hidden">Hidden on this page</option> : null}
          </>
        )}
      </select>
    </div>
  );
}

export function SchemaLayoutOptionsEditor({
  pageId,
  section,
  role,
  variant,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  commit,
}: {
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  variant: VariantDefinitionV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  commit: SchemaCommitFn;
}) {
  const cls = CLASSES[appearance];
  const isContactRows = isContactRowsVariant(section.type, section.variant);
  const visibleOptions = (variant.options ?? []).filter(opt => (!isContactRows || !LEGACY_CONTACT_ROW_OPTION_KEYS.has(opt.key)) &&
    isContextualOptionVisible(section, opt.key));
  const depth = depthComposition(section);
  const groups = visibleOptions.length >= 5
    ? groupContextualOptions(visibleOptions)
    : [{ label: "", options: visibleOptions }];
  if (visibleOptions.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {isDepthLayer(section) ? (
        <p className={`text-xs ${cls.mutedText}`} role="status">
          {depthPairStatus(section) === "approved"
            ? "Both layers share the background crop. Replacing either custom image resets confirmation."
            : "Single-image fallback. To enable depth, upload both halves from the same uncropped canvas and confirm the custom pair."}
        </p>
      ) : null}
      {depth && (
        <p className={`text-xs ${cls.mutedText}`}>
          {depth === "showcase"
            ? "Showcase takes priority over the framed layout. It uses a fixed atmospheric overlay; framing and wordmark arrival are inactive here. Showcase content is in Content."
            : depth === "framed"
              ? "Framed layout includes statistics and has a fixed overlay and wordmark height. Wordmark scale is used on larger screens. Showcase shortcuts, facts and emblem appear only with Showcase enabled."
              : "Plain depth layout. Enable Framed for statistics or Showcase for the property gallery controls."}
          {" "}Inactive values stay saved.
          {depth !== "showcase" && section.motion ? " The custom Entrance setting in Appearance takes priority over Wordmark arrival." : ""}
        </p>
      )}
      {section.options?.photoHover === "swap" && <p className={`text-xs ${cls.mutedText}`}>Add an alternate photograph to each desired item in Content. Visitors can choose either view.</p>}
      {section.options?.scrollPhoto && section.options.scrollPhoto !== "original" ? <p className={`text-xs ${cls.mutedText}`}>Scroll-linked motion runs in visitor views. Phones and Fit entire image retain their stable composition.</p> : null}
      {resolveCuratedComposition(section.options, variant).active ? (
        <p className={`text-xs ${cls.mutedText}`} role="status">
          Curated composition takes priority over classic sculpted and wave layouts. Reset the composition choices to restore the original treatment. Low-contrast narrative action colors adapt without changing your saved color.
        </p>
      ) : null}
      {groups.map(group => (
        <fieldset key={group.label} className="min-w-0 space-y-2.5">
          {group.label ? <legend className={`mb-1 text-[11px] font-medium ${cls.mutedText}`}>{group.label}</legend> : null}
          {group.options.map((opt) => {
        const currentVal = section.options?.[opt.key] ?? opt.defaultValue;
        if (opt.kind === "boolean") {
          return (
            <label
              key={opt.key}
              className={`flex cursor-pointer items-center justify-between gap-2 px-2.5 py-2 ${cls.itemBox}`}
            >
              <span className={`text-xs ${cls.primaryText}`}>{opt.label}</span>
              <input
                type="checkbox"
                aria-label={opt.label}
                checked={Boolean(currentVal)}
                onChange={(e) => {
                  const checked = e.target.checked;
                  commit(
                    (currentDoc) =>
                      setInspectedOption(
                        currentDoc,
                        role,
                        pageId,
                        section.id,
                        opt.key,
                        checked,
                        schemaRegistry,
                      ),
                    null,
                  );
                }}
                className={`h-3.5 w-3.5 ${cls.accentInput}`}
              />
            </label>
          );
        }
        if (opt.kind === "select") {
          return (
            <div key={opt.key}>
              <label className={cls.label}>{opt.label}</label>
              <select
                aria-label={opt.label}
                value={String(currentVal)}
                onChange={(e) => {
                  const next = e.target.value;
                  commit(
                    (currentDoc) =>
                      setInspectedOption(
                        currentDoc,
                        role,
                        pageId,
                        section.id,
                        opt.key,
                        next,
                        schemaRegistry,
                      ),
                    null,
                  );
                }}
                className={cls.select}
              >
                {opt.choices.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          );
        }
        return (
          <div key={opt.key}>
            <label className={cls.label}>
              {opt.label}{" "}
              <span className={`tabular-nums ${cls.mutedText}`}>({String(currentVal)})</span>
            </label>
            <input
              type="number"
              aria-label={opt.label}
              min={opt.min}
              max={opt.max}
              step={opt.step ?? 1}
              value={Number(currentVal)}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) {
                  commit(
                    (currentDoc) =>
                      setInspectedOption(
                        currentDoc,
                        role,
                        pageId,
                        section.id,
                        opt.key,
                        n,
                        schemaRegistry,
                      ),
                    null,
                  );
                }
              }}
              className={cls.input}
            />
          </div>
        );
          })}
        </fieldset>
      ))}
    </div>
  );
}

export function ButtonSlotEditor({
  slot,
  config,
  doc,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  showHeader = true,
  showVariations = true,
  showDesign = true,
  showLink = true,
  wrapped = true,
  variationColumns = 2,
  sampleLabel,
  onChange,
  onEndTyping,
}: {
  slot: ButtonSlotSpec;
  config: ButtonConfigV3 | undefined;
  doc: WebsiteDocumentV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  showHeader?: boolean;
  showVariations?: boolean;
  showDesign?: boolean;
  showLink?: boolean;
  wrapped?: boolean;
  variationColumns?: 2 | 4;
  sampleLabel?: string;
  onChange: (next: ButtonConfigV3 | null, coalesceSuffix?: string | null) => void;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const current: ButtonConfigV3 = config ?? {};
  const update = (patch: Partial<ButtonConfigV3>, coalesceSuffix: string | null = null) => {
    onChange({ ...current, ...patch }, coalesceSuffix);
  };
  const hasAppearanceOverrides = Boolean(
    current.style ||
      current.shape ||
      current.size ||
      current.width ||
      current.color ||
      current.customColor ||
      current.icon,
  );

  return (
    <div className={wrapped ? cls.cardBox : "space-y-4"}>
      {showHeader ? (
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-medium ${cls.primaryText}`}>{slot.label}</span>
          {hasAppearanceOverrides ? (
            <button
              type="button"
              onClick={() => onChange(resetButtonAppearance(current), null)}
              className={cls.linkBtn}
            >
              Reset appearance
            </button>
          ) : null}
        </div>
      ) : null}

      {showVariations ? (
        <V3ButtonVariations
          slot={slot}
          config={config}
          design={doc.design}
          onInverse={Boolean(slot.onInverse)}
          sampleLabel={sampleLabel}
          columns={variationColumns}
          appearance={appearance}
          onApply={(next) => onChange(next, null)}
        />
      ) : null}

      {showDesign ? (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            {slot.supports.includes("style") ? (
              <div>
                <label className={cls.subLabel}>Style</label>
                <select
                  aria-label={`${slot.label} style`}
                  value={current.style ?? slot.defaults.style}
                  onChange={(e) => update({ style: e.target.value as ButtonStyle })}
                  className={cls.select}
                >
                  {(
                    [
                      ["solid", "Solid"],
                      ["outline", "Outline"],
                      ["soft", "Soft"],
                      ["ghost", "Ghost"],
                      ["link", "Text link"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {slot.supports.includes("shape") ? (
              <div>
                <label className={cls.subLabel}>Shape</label>
                <select
                  aria-label={`${slot.label} shape`}
                  value={current.shape ?? DEFAULT_SHAPE}
                  onChange={(e) => update({ shape: e.target.value as ButtonShape })}
                  className={cls.select}
                >
                  {(
                    [
                      ["square", "Square"],
                      ["rounded", "Rounded"],
                      ["pill", "Pill"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {slot.supports.includes("size") ? (
              <div>
                <label className={cls.subLabel}>Size</label>
                <select
                  aria-label={`${slot.label} size`}
                  value={current.size ?? slot.defaults.size}
                  onChange={(e) => update({ size: e.target.value as ButtonSize })}
                  className={cls.select}
                >
                  {(
                    [
                      ["small", "Small"],
                      ["medium", "Medium"],
                      ["large", "Large"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {slot.supports.includes("width") ? (
              <div>
                <label className={cls.subLabel}>Width</label>
                <select
                  aria-label={`${slot.label} width`}
                  value={current.width ?? "auto"}
                  onChange={(e) => update({ width: e.target.value as ButtonWidth })}
                  className={cls.select}
                >
                  <option value="auto">Fit text</option>
                  <option value="full">Full width</option>
                </select>
              </div>
            ) : null}

            {slot.supports.includes("color") ? (
              <div>
                <label className={cls.subLabel}>Color</label>
                <select
                  aria-label={`${slot.label} color`}
                  value={current.color ?? "brand"}
                  onChange={(e) => {
                    const nextColor = e.target.value as ButtonColor;
                    if (nextColor === "custom") {
                      update({ color: "custom", customColor: current.customColor ?? "#8F4A2B" });
                    } else {
                      const { customColor: _drop, ...rest } = current;
                      onChange({ ...rest, color: nextColor }, null);
                    }
                  }}
                  className={cls.select}
                >
                  {(
                    [
                      ["brand", "Brand"],
                      ["accent", "Accent"],
                      ["neutral", "Neutral"],
                      ["custom", "Custom"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {slot.supports.includes("icon") ? (
              <div>
                <label className={cls.subLabel}>Icon</label>
                <select
                  aria-label={`${slot.label} icon`}
                  value={current.icon?.name ?? ""}
                  onChange={(e) => {
                    const name = e.target.value as ButtonIconId | "";
                    if (!name) {
                      const { icon: _drop, ...rest } = current;
                      onChange(Object.keys(rest).length > 0 ? rest : null, null);
                    } else {
                      update({ icon: { name, position: current.icon?.position ?? "right" } });
                    }
                  }}
                  className={cls.select}
                >
                  <option value="">None</option>
                  {ICON_SUGGESTIONS.map((icon) => (
                    <option key={icon.id} value={icon.id}>
                      {icon.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {slot.supports.includes("icon") && current.icon ? (
              <div>
                <label className={cls.subLabel}>Icon position</label>
                <select
                  aria-label={`${slot.label} icon position`}
                  value={current.icon.position}
                  onChange={(e) =>
                    update({
                      icon: {
                        name: current.icon!.name,
                        position: e.target.value as "left" | "right",
                      },
                    })
                  }
                  className={cls.select}
                >
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>
            ) : null}
          </div>

          {slot.supports.includes("color") && current.color === "custom" ? (
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label={`${slot.label} custom color`}
                value={current.customColor ?? "#8F4A2B"}
                onChange={(e) => update({ color: "custom", customColor: e.target.value }, "color")}
                onBlur={onEndTyping}
                className="h-7 w-9 border border-border-strong bg-transparent p-0.5"
              />
              <input
                type="text"
                aria-label={`${slot.label} custom color hex`}
                value={current.customColor ?? "#8F4A2B"}
                onChange={(e) => update({ color: "custom", customColor: e.target.value }, "color")}
                onBlur={onEndTyping}
                className={cls.input}
              />
            </div>
          ) : null}
        </>
      ) : null}

      {showLink && slot.supports.includes("link") ? (
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className={`${cls.subLabel} mb-0`}>Destination link</label>
            {current.link ? (
              <button
                type="button"
                onClick={() => {
                  const { link: _drop, ...rest } = current;
                  onChange(Object.keys(rest).length > 0 ? rest : null, null);
                }}
                className={cls.linkBtn}
              >
                Reset destination
              </button>
            ) : null}
          </div>
          <LinkEditor
            value={current.link}
            doc={doc}
            schemaRegistry={schemaRegistry}
            appearance={appearance}
            onChange={(nextLink, discrete) =>
              update({ link: nextLink }, discrete ? null : "link")
            }
            onEndTyping={onEndTyping}
          />
        </div>
      ) : null}
    </div>
  );
}

export function SchemaButtonGroupsEditor({
  pageId,
  section,
  role,
  variant,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  commit,
}: {
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  variant: VariantDefinitionV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  commit: SchemaCommitFn;
}) {
  const cls = CLASSES[appearance];
  if (!variant.buttonGroups || variant.buttonGroups.length === 0) return null;

  return (
    <div className="space-y-3">
      {variant.buttonGroups.map((group) => {
        const cfg: ButtonGroupConfig = section.buttonGroups?.[group.id] ?? {};
        const order = orderedSlots(group, cfg);
        return (
          <div key={group.id} className={cls.cardBox}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium ${cls.primaryText}`}>{group.label}</span>
              {section.buttonGroups?.[group.id] ? (
                <button
                  type="button"
                  onClick={() =>
                    commit(
                      (currentDoc) =>
                        setInspectedButtonGroup(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          group.id,
                          null,
                          schemaRegistry,
                        ),
                      null,
                    )
                  }
                  className={cls.linkBtn}
                >
                  Reset
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={cls.subLabel}>Align</label>
                <select
                  aria-label={`${group.label} alignment`}
                  value={cfg.align ?? group.defaultAlign}
                  onChange={(e) => {
                    const align = e.target.value as ButtonAlign;
                    commit(
                      (currentDoc) =>
                        setInspectedButtonGroup(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          group.id,
                          { ...cfg, align },
                          schemaRegistry,
                        ),
                      null,
                    );
                  }}
                  className={cls.select}
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>

              <div>
                <label className={cls.subLabel}>Direction</label>
                <select
                  aria-label={`${group.label} direction`}
                  value={cfg.direction ?? "row"}
                  onChange={(e) => {
                    const direction = e.target.value as ButtonDirection;
                    commit(
                      (currentDoc) =>
                        setInspectedButtonGroup(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          group.id,
                          { ...cfg, direction },
                          schemaRegistry,
                        ),
                      null,
                    );
                  }}
                  className={cls.select}
                >
                  <option value="row">Side by side</option>
                  <option value="column">Stacked</option>
                </select>
              </div>

              <div>
                <label className={cls.subLabel}>Gap</label>
                <select
                  aria-label={`${group.label} gap`}
                  value={cfg.gap ?? "default"}
                  onChange={(e) => {
                    const gap = e.target.value as ButtonGap;
                    commit(
                      (currentDoc) =>
                        setInspectedButtonGroup(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          group.id,
                          { ...cfg, gap },
                          schemaRegistry,
                        ),
                      null,
                    );
                  }}
                  className={cls.select}
                >
                  <option value="tight">Tight</option>
                  <option value="default">Default</option>
                  <option value="roomy">Roomy</option>
                </select>
              </div>
            </div>

            {group.supports.includes("order") && order.length > 1 ? (
              <div className={`flex items-center justify-between pt-2 ${cls.itemBorder}`}>
                <span className={`text-[11px] ${cls.mutedText}`}>
                  Order: <span className={cls.primaryText}>{order.join(" -> ")}</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    commit(
                      (currentDoc) =>
                        setInspectedButtonGroup(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          group.id,
                          { ...cfg, order: [...order].reverse() },
                          schemaRegistry,
                        ),
                      null,
                    )
                  }
                  className={cls.smallBtn}
                >
                  Swap order
                </button>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function SchemaButtonsEditor({
  doc,
  pageId,
  section,
  role,
  variant,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  commit,
  onEndTyping,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  variant: VariantDefinitionV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  if (!variant.buttons || variant.buttons.length === 0) return null;
  const cls = CLASSES[appearance];
  const hasVisibleLabel = (slot: ButtonSlotSpec) => {
    const raw = section.data[slot.labelKey];
    return typeof raw === "string" && raw.trim().length > 0;
  };
  const allActive = variant.buttons.every(hasVisibleLabel);

  return (
    <div className="space-y-3">
      {variant.buttons.map((slot) => {
        const active = hasVisibleLabel(slot);
        if (!active) {
          return (
            <div key={slot.id} className={cls.cardBox}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-medium ${cls.primaryText}`}>{slot.label}</span>
                <button
                  type="button"
                  onClick={() =>
                    commit(
                      (currentDoc) => {
                        const label = starterButtonLabel(
                          currentDoc,
                          { pageId, sectionId: section.id, slotId: slot.id },
                          schemaRegistry,
                        );
                        return updateInspectedData(
                          currentDoc,
                          role,
                          pageId,
                          section.id,
                          slot.labelKey,
                          label,
                          schemaRegistry,
                        );
                      },
                      null,
                    )
                  }
                  className={cls.smallBtn}
                >
                  {section.buttons?.[slot.id] ? "Restore button" : "+ Add button"}
                </button>
              </div>
              {appearance !== "editor" ? (
                <p className={`text-[11px] leading-relaxed ${cls.mutedText}`}>
                  Hidden on page while label is empty. Adding restores the button without changing slot order or link.
                </p>
              ) : null}
            </div>
          );
        }

        return (
          <ButtonSlotEditor
            key={slot.id}
            slot={slot}
            config={section.buttons?.[slot.id]}
            doc={doc}
            schemaRegistry={schemaRegistry}
            appearance={appearance}
            onChange={(nextCfg, coalesceSuffix) =>
              commit(
                (currentDoc) =>
                  setInspectedButton(
                    currentDoc,
                    role,
                    pageId,
                    section.id,
                    slot.id,
                    nextCfg,
                    schemaRegistry,
                  ),
                coalesceSuffix
                  ? `v3build:${section.id}:button:${slot.id}:${coalesceSuffix}`
                  : null,
              )
            }
            onEndTyping={onEndTyping}
          />
        );
      })}
      {appearance !== "editor" ? (
        <p className={`text-[11px] leading-relaxed ${cls.mutedText}`}>
          {allActive
            ? `All ${variant.buttons.length === 1 ? "button slot" : `${variant.buttons.length} declared button slots`} in this layout ${variant.buttons.length === 1 ? "is" : "are"} active.`
            : "Only schema-declared button slots can be added in this layout."}
        </p>
      ) : null}
    </div>
  );
}

export function SchemaSectionStyleEditor({
  pageId,
  section,
  role,
  appearance = "editor",
  showEntrance = false,
  commit,
}: {
  pageId: string;
  section: SectionInstanceV3;
  role: ComponentRoleV3;
  appearance?: SchemaControlsAppearance;
  showEntrance?: boolean;
  commit: SchemaCommitFn;
}) {
  const cls = CLASSES[appearance];
  const hasRecipe = Boolean(normalizeElementMotionV3(section.elementMotion, section.type, section.variant));

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <div>
        <label className={cls.label}>Surface tone</label>
        <select
          aria-label="Section surface tone"
          value={section.style?.tone ?? "default"}
          onChange={(e) => {
            const tone = e.target.value as SectionTone;
            commit(
              (currentDoc) => setInspectedStyle(currentDoc, role, pageId, section.id, { tone }),
              null,
            );
          }}
          className={cls.select}
        >
          <option value="default">Default</option>
          <option value="soft">Soft</option>
          <option value="muted">Muted</option>
          <option value="contrast">Contrast</option>
        </select>
      </div>

      <div>
        <label className={cls.label}>Section spacing</label>
        <select
          aria-label="Section vertical spacing"
          value={section.style?.spacing ?? "default"}
          onChange={(e) => {
            const spacing = e.target.value as SectionSpacing;
            commit(
              (currentDoc) => setInspectedStyle(currentDoc, role, pageId, section.id, { spacing }),
              null,
            );
          }}
          className={cls.select}
        >
          <option value="default">Default</option>
          <option value="roomy">Roomy</option>
          <option value="spacious">Spacious</option>
        </select>
      </div>

      {showEntrance && role === "body" ? (
        <label className="col-span-2">
          <span className={cls.label}>Entrance</span>
          <select
            className={cls.select}
            aria-label="Section entrance"
            value={normalizeSectionMotionV3(section.motion, section.type, section.variant, hasRecipe) ?? (hasRecipe ? "template" : "none")}
            onChange={(e) => {
              const preset = normalizeSectionMotionV3(e.currentTarget.value, section.type, section.variant, hasRecipe);
              commit((currentDoc) => setSectionMotion(currentDoc, pageId, section.id, preset), null);
            }}
          >
            {hasRecipe ? <option value="template">Template default</option> : null}
            <option value="none">None</option>
            <option value="fade-in">Fade in</option>
            <option value="fade-up">Fade up</option>
            {supportsSectionStaggerV3(section.type, section.variant) ? <option value="stagger">Stagger</option> : null}
            {supportsEditorialEntranceV3(section.type, section.variant) ? <>
              <option value="editorial-text-first">Editorial reveal · text first</option>
              <option value="editorial-image-first">Editorial reveal · image first</option>
            </> : null}
          </select>
        </label>
      ) : null}
    </div>
  );
}

const NAV_FIELD_FOCUS_PATTERN = /^nav\.([A-Za-z0-9][A-Za-z0-9_-]{0,79})\.label$/;

function parseNavFieldFocus(focusedFieldKey: string | null | undefined): string | null {
  if (!focusedFieldKey) return null;
  const match = NAV_FIELD_FOCUS_PATTERN.exec(focusedFieldKey);
  return match ? match[1] : null;
}

function DraftRequiredNavLabelInput({
  committedValue,
  ariaLabel,
  appearance,
  focused = false,
  focusOnSelect = true,
  onFocus,
  onCommit,
  onEndTyping,
}: {
  committedValue: string;
  ariaLabel: string;
  appearance: SchemaControlsAppearance;
  focused?: boolean;
  focusOnSelect?: boolean;
  onFocus?: () => void;
  onCommit: (next: string) => void;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState<{ committed: string; value: string }>(() => ({
    committed: committedValue,
    value: committedValue,
  }));
  const displayValue = draft.committed === committedValue ? draft.value : committedValue;
  const invalid = !displayValue.trim();

  useEffect(() => {
    const el = inputRef.current;
    if (focused && el) {
      if (focusOnSelect && document.activeElement !== el) {
        el.focus({ preventScroll: true });
      }
      el.scrollIntoView?.({ block: "center", behavior: preferredScrollBehavior() });
    }
  }, [focused, focusOnSelect]);

  return (
    <div>
      <input
        ref={inputRef}
        type="text"
        maxLength={120}
        aria-label={ariaLabel}
        value={displayValue}
        placeholder="Link label"
        onFocus={onFocus}
        onChange={(e) => {
          const val = e.target.value;
          setDraft({ committed: committedValue, value: val });
          if (val.trim()) {
            onCommit(val);
          }
        }}
        onBlur={() => {
          if (!displayValue.trim()) {
            setDraft({ committed: committedValue, value: committedValue });
          }
          onEndTyping?.();
        }}
        className={`${cls.input}${focused ? ` ${cls.focusRing}` : ""}`}
      />
      {invalid ? (
        <p className={cls.warningText}>Link label cannot be empty (previous label stays active).</p>
      ) : null}
    </div>
  );
}

function defaultNavTargetForDoc(doc: WebsiteDocumentV3): LinkTargetV3 {
  const fallbackPage =
    doc.pages.find((p) => p.id !== doc.homePageId) ?? doc.pages[0];
  return fallbackPage
    ? { type: "page", value: fallbackPage.id }
    : { type: "url", value: "/" };
}

function nextUniqueNavLabel(existing: readonly NavItemV3[], base: string): string {
  const taken = new Set(existing.map((i) => i.label.trim().toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; n < 99; n++) {
    const candidate = `${base} ${n}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return `${base} ${Date.now()}`;
}

export function SchemaNavigationEditor({
  doc,
  schemaRegistry = defaultV3Registry,
  appearance = "editor",
  isMinimal = false,
  note,
  focusedFieldKey = null,
  focusOnSelect = true,
  onFocusField,
  commit,
  onEndTyping,
}: {
  doc: WebsiteDocumentV3;
  schemaRegistry?: V3ComponentRegistry;
  appearance?: SchemaControlsAppearance;
  isMinimal?: boolean;
  note?: string;
  focusedFieldKey?: string | null;
  focusOnSelect?: boolean;
  onFocusField?: (fieldKey: string) => void;
  commit: SchemaCommitFn;
  onEndTyping?: () => void;
}) {
  const cls = CLASSES[appearance];
  const items = doc.chrome.navigation;
  const focusedNavId = parseNavFieldFocus(focusedFieldKey);

  const findOwnerTopId = (navId: string | null): string | null => {
    if (!navId) return null;
    for (const item of items) {
      if (item.id === navId || item.children?.some((c) => c.id === navId)) {
        return item.id;
      }
    }
    return null;
  };

  const [expandedId, setExpandedId] = useState<string | null>(
    () => findOwnerTopId(focusedNavId) ?? items[0]?.id ?? null,
  );
  const [prevFocusedKey, setPrevFocusedKey] = useState<string | null>(focusedFieldKey);
  if (focusedFieldKey !== prevFocusedKey) {
    setPrevFocusedKey(focusedFieldKey);
    const ownerId = findOwnerTopId(focusedNavId);
    if (ownerId && ownerId !== expandedId) {
      setExpandedId(ownerId);
    }
  }

  return (
    <div className={cls.cardBox}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-medium ${cls.primaryText}`}>
          Menu links{" "}
          <span className={`tabular-nums ${cls.mutedText}`}>
            ({items.length}/{MAX_NAV_ITEMS_V3})
          </span>
        </span>
        <button
          type="button"
          disabled={items.length >= MAX_NAV_ITEMS_V3}
          onClick={() => {
            commit((currentDoc) => {
              const prevIds = new Set(currentDoc.chrome.navigation.map((n) => n.id));
              const nextDoc = addNavItem(currentDoc, {
                label: nextUniqueNavLabel(currentDoc.chrome.navigation, "New link"),
                target: defaultNavTargetForDoc(currentDoc),
              });
              const created = nextDoc.chrome.navigation.find((n) => !prevIds.has(n.id));
              if (created) setExpandedId(created.id);
              return nextDoc;
            }, null);
          }}
          className={cls.smallBtn}
        >
          + Add link
        </button>
      </div>

      {note ? <p className={`text-[11px] leading-relaxed ${cls.mutedText}`}>{note}</p> : null}

      {isMinimal && items.length > 4 ? (
        <p className={cls.warningText}>
          Minimal mode shows only the first 4 top-level links ({items.length - 4} hidden).
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className={`py-2 text-center text-[11px] ${cls.mutedText}`}>
          No navigation links yet. Add one above or switch to a minimal bar.
        </p>
      ) : (
        <div className="space-y-1.5">
          {items.map((item, idx) => {
            const children = item.children ?? [];
            const isOpen = expandedId === item.id;
            const itemFocused = focusedNavId === item.id;

            return (
              <div key={item.id} className={cls.itemBox}>
                <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className={`min-w-0 flex-1 truncate text-left text-xs font-medium ${cls.primaryText}`}
                  >
                    <span className={`mr-2 tabular-nums text-[10px] ${cls.mutedText}`}>
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {item.label}
                    {children.length > 0 ? (
                      <span className={`ml-1.5 text-[10px] font-normal ${cls.mutedText}`}>
                        ({children.length} sub)
                      </span>
                    ) : null}
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Move ${item.label} up`}
                      disabled={idx === 0}
                      onClick={() => commit((d) => moveNavItem(d, item.id, -1), null)}
                      className={cls.smallBtn}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item.label} down`}
                      disabled={idx === items.length - 1}
                      onClick={() => commit((d) => moveNavItem(d, item.id, 1), null)}
                      className={cls.smallBtn}
                    >
                      Dn
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.label}`}
                      onClick={() => commit((d) => removeNavItem(d, item.id), null)}
                      className={cls.dangerBtn}
                    >
                      Del
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className={`space-y-2.5 px-2.5 py-2.5 ${cls.itemBorder}`}>
                    <div>
                      <span className={cls.subLabel}>Label</span>
                      <DraftRequiredNavLabelInput
                        committedValue={item.label}
                        ariaLabel={`Navigation link ${item.label} label`}
                        appearance={appearance}
                        focused={itemFocused}
                        focusOnSelect={focusOnSelect}
                        onFocus={onFocusField ? () => onFocusField(`nav.${item.id}.label`) : undefined}
                        onCommit={(val) =>
                          commit(
                            (d) => updateNavItem(d, item.id, { label: val }),
                            `v3build:nav:${item.id}:label`,
                          )
                        }
                        onEndTyping={onEndTyping}
                      />
                    </div>

                    <div>
                      <span className={cls.subLabel}>Destination</span>
                      <LinkEditor
                        value={item.target}
                        doc={doc}
                        schemaRegistry={schemaRegistry}
                        appearance={appearance}
                        onChange={(nextTarget, discrete) =>
                          commit(
                            (d) => updateNavItem(d, item.id, { target: nextTarget }),
                            discrete ? null : `v3build:nav:${item.id}:link`,
                          )
                        }
                        onEndTyping={onEndTyping}
                      />
                    </div>

                    <div className={`space-y-2 pt-2 ${cls.itemBorder}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-medium ${cls.mutedText}`}>
                          Dropdown links ({children.length}/{MAX_NAV_CHILDREN_V3})
                        </span>
                        <button
                          type="button"
                          disabled={children.length >= MAX_NAV_CHILDREN_V3}
                          onClick={() =>
                            commit(
                              (currentDoc) =>
                                addNavChildItem(currentDoc, item.id, {
                                  label: nextUniqueNavLabel(children, "Sub-link"),
                                  target: defaultNavTargetForDoc(currentDoc),
                                }),
                              null,
                            )
                          }
                          className={cls.smallBtn}
                        >
                          + Add sub-link
                        </button>
                      </div>

                      {children.length > 0 ? (
                        <div className="space-y-2">
                          {children.map((child, childIdx) => {
                            const childFocused = focusedNavId === child.id;
                            return (
                              <div
                                key={child.id}
                                className={`space-y-2 p-2 ${cls.cardBox}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`truncate text-[11px] font-medium ${cls.primaryText}`}>
                                    {String(childIdx + 1).padStart(2, "0")} · {child.label}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      aria-label={`Move ${child.label} up`}
                                      disabled={childIdx === 0}
                                      onClick={() =>
                                        commit((d) => moveNavChildItem(d, item.id, child.id, -1), null)
                                      }
                                      className={cls.smallBtn}
                                    >
                                      Up
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Move ${child.label} down`}
                                      disabled={childIdx === children.length - 1}
                                      onClick={() =>
                                        commit((d) => moveNavChildItem(d, item.id, child.id, 1), null)
                                      }
                                      className={cls.smallBtn}
                                    >
                                      Dn
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Remove ${child.label}`}
                                      onClick={() =>
                                        commit((d) => removeNavChildItem(d, item.id, child.id), null)
                                      }
                                      className={cls.dangerBtn}
                                    >
                                      Del
                                    </button>
                                  </div>
                                </div>

                                <DraftRequiredNavLabelInput
                                  committedValue={child.label}
                                  ariaLabel={`Sub-link ${child.label} label`}
                                  appearance={appearance}
                                  focused={childFocused}
                                  focusOnSelect={focusOnSelect}
                                  onFocus={
                                    onFocusField ? () => onFocusField(`nav.${child.id}.label`) : undefined
                                  }
                                  onCommit={(val) =>
                                    commit(
                                      (d) => updateNavItem(d, child.id, { label: val }),
                                      `v3build:nav:${child.id}:label`,
                                    )
                                  }
                                  onEndTyping={onEndTyping}
                                />

                                <LinkEditor
                                  value={child.target}
                                  doc={doc}
                                  schemaRegistry={schemaRegistry}
                                  appearance={appearance}
                                  onChange={(nextTarget, discrete) =>
                                    commit(
                                      (d) => updateNavItem(d, child.id, { target: nextTarget }),
                                      discrete ? null : `v3build:nav:${child.id}:link`,
                                    )
                                  }
                                  onEndTyping={onEndTyping}
                                />
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
