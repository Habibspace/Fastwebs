import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { orderedSlots } from "../../buttons";
import type { ButtonAlign, ButtonDirection, ButtonGap } from "../../sharedTypes";
import {
  MAX_TEXT_LENGTH_V3,
  type ButtonConfigV3,
  type ButtonGroupConfig,
  type LinkTargetV3,
  type WebsiteDocumentV3,
} from "../../v3";
import { V3Button, type V3ButtonEnv } from "../../v3/components/V3Button";
import {
  applyButtonAppearance,
  isButtonRemovable,
  resetButtonAppearance,
  resolveButtonTarget,
  starterButtonLabel,
  type ButtonAddress,
  type ButtonOpenTab,
} from "../../v3/preview/buttonVariations";
import { ButtonSlotEditor, LinkEditor } from "../../v3/studio/SchemaSectionControls";
import { resolveV3DesignVars, resolveV3SectionVars } from "../../v3/theme";

export interface V3ContextualButtonDialogProps {
  doc: WebsiteDocumentV3;
  address: ButtonAddress;
  initialTab: ButtonOpenTab;
  previousSnapshot: string;
  onClose: () => void;
  onApply: (outcome: {
    doc: WebsiteDocumentV3;
    changed: boolean;
    removed: boolean;
  }) => void;
}

const TAB_LABELS: Record<ButtonOpenTab, string> = {
  content: "Content",
  link: "Link",
  design: "Design",
};

function describeLinkTarget(link: LinkTargetV3, doc: WebsiteDocumentV3): string {
  switch (link.type) {
    case "page": {
      const page = doc.pages.find((p) => p.id === link.value);
      return page ? `Page: ${page.title}` : `Page (${link.value})`;
    }
    case "section": {
      const page = doc.pages.find((p) => p.id === (link.pageId ?? doc.homePageId));
      const sec = page?.sections.find((s) => s.id === link.value);
      return sec ? `Section on ${page?.title ?? "page"}` : `Section (${link.value})`;
    }
    case "phone":
      return `Phone: ${link.value}`;
    case "email":
      return `Email: ${link.value}`;
    case "url":
      return `URL: ${link.value}`;
  }
}

export function V3ContextualButtonDialog({
  doc,
  address,
  initialTab,
  previousSnapshot,
  onClose,
  onApply,
}: V3ContextualButtonDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  const target = useMemo(() => resolveButtonTarget(doc, address), [doc, address]);
  const removable = useMemo(() => isButtonRemovable(doc, address), [doc, address]);
  const canLink = Boolean(target?.slot.supports.includes("link"));

  const availableTabs = useMemo<ButtonOpenTab[]>(
    () => (canLink ? ["content", "link", "design"] : ["content", "design"]),
    [canLink],
  );

  const [activeTab, setActiveTab] = useState<ButtonOpenTab>(() =>
    availableTabs.includes(initialTab) ? initialTab : "content",
  );
  const [draftLabel, setDraftLabel] = useState<string>(() => target?.label ?? "");
  const [draftConfig, setDraftConfig] = useState<ButtonConfigV3>(() => target?.config ?? {});
  const [draftGroups, setDraftGroups] = useState<Record<string, ButtonGroupConfig>>(() => {
    const out: Record<string, ButtonGroupConfig> = {};
    for (const g of target?.groupSpecs ?? []) {
      const existing = target?.section.buttonGroups?.[g.id];
      if (existing) out[g.id] = { ...existing, ...(existing.order ? { order: [...existing.order] } : {}) };
    }
    return out;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  if (!target) return null;

  const maxLen = Math.min(target.labelField.maxLength ?? MAX_TEXT_LENGTH_V3, MAX_TEXT_LENGTH_V3);
  const hasAppearanceOverrides = Boolean(
    draftConfig.style ||
      draftConfig.shape ||
      draftConfig.size ||
      draftConfig.width ||
      draftConfig.color ||
      draftConfig.customColor ||
      draftConfig.icon,
  );
  const willBeRemoved = removable && draftLabel.trim().length === 0;

  const { scheme, bodyFont, vars } = resolveV3DesignVars(doc.design);
  const sectionVars = resolveV3SectionVars(doc.design, target.section.style);
  const onDarkBackdrop =
    Boolean(target.slot.onInverse) || target.section.style?.tone === "contrast";

  const previewSection = {
    ...target.section,
    data: {
      ...target.section.data,
      [target.slot.labelKey]: draftLabel.trim() || starterButtonLabel(doc, address),
    },
    buttons: {
      ...(target.section.buttons ?? {}),
      [target.slot.id]: draftConfig,
    },
  };

  const previewEnv: V3ButtonEnv = {
    section: previewSection,
    variant: target.variant,
    doc,
    currentPageId: address.pageId,
    interactive: false,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const groupsPayload: Record<string, ButtonGroupConfig | null> = {};
    for (const spec of target.groupSpecs) {
      groupsPayload[spec.id] = draftGroups[spec.id] ?? null;
    }

    const res = applyButtonAppearance(doc, {
      address,
      previousSnapshot,
      label: draftLabel,
      config: Object.keys(draftConfig).length > 0 ? draftConfig : null,
      groups: target.groupSpecs.length > 0 ? groupsPayload : undefined,
      allowRemove: removable,
    });

    if (!res.ok) {
      setError(res.error);
      return;
    }
    onApply({
      doc: res.doc,
      changed: res.changed,
      removed: draftLabel.trim().length === 0,
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="v3-button-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-auto w-[min(540px,94vw)] max-h-[90dvh] overflow-hidden rounded-2xl border border-solid border-neutral-200 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[90dvh] flex-col">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-3.5">
          <div className="min-w-0">
            <h2 id="v3-button-dialog-title" className="text-base font-semibold text-neutral-900">
              {target.slot.label}
            </h2>
            <p className="truncate text-xs text-neutral-500">
              {target.variant.label}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close button dialog"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div
          role="tablist"
          aria-label="Button properties"
          className="flex shrink-0 gap-1 border-b border-neutral-200 bg-neutral-50 px-5 py-2"
        >
          {availableTabs.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`v3-btn-tab-${tab}`}
                aria-selected={active}
                aria-controls={`v3-btn-panel-${tab}`}
                onClick={() => {
                  setError(null);
                  setActiveTab(tab);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-white text-neutral-950 shadow-sm ring-1 ring-neutral-200"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {TAB_LABELS[tab]}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div
          role="tabpanel"
          id={`v3-btn-panel-${activeTab}`}
          aria-labelledby={`v3-btn-tab-${activeTab}`}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {activeTab === "content" ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="v3-button-label-input"
                  className="mb-1.5 block text-xs font-medium text-neutral-700"
                >
                  {target.labelField.label}
                </label>
                <input
                  ref={labelInputRef}
                  id="v3-button-label-input"
                  type="text"
                  autoFocus
                  maxLength={maxLen}
                  value={draftLabel}
                  onChange={(e) => {
                    setError(null);
                    setDraftLabel(e.target.value.replace(/[\r\n]+/g, " "));
                  }}
                  placeholder={target.labelField.placeholder ?? "Button text"}
                  className="h-9 w-full rounded-lg border border-solid border-neutral-300 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-blue-600 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-neutral-500">
                  Plain text only ({draftLabel.length}/{maxLen}).
                </p>
              </div>

              {removable ? (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5">
                  {willBeRemoved ? (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-neutral-700">
                        This button will be hidden when you click Apply. Style and destination link are kept if you restore it later.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setDraftLabel(target.label.trim() || starterButtonLabel(doc, address));
                        }}
                        className="shrink-0 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                      >
                        Restore text
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-neutral-800">Optional button</p>
                        <p className="text-xs text-neutral-500">
                          Removing clears the button label while preserving its design and link.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setDraftLabel("");
                        }}
                        className="shrink-0 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Remove button
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-neutral-500">
                  This primary action is required by the section layout and cannot be removed.
                </p>
              )}
            </div>
          ) : null}

          {activeTab === "link" && canLink ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-neutral-700">Destination</span>
                {draftConfig.link ? (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setDraftConfig((prev) => {
                        const { link: _drop, ...rest } = prev;
                        return rest;
                      });
                    }}
                    className="text-xs font-medium text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
                  >
                    Reset destination
                  </button>
                ) : null}
              </div>

              <LinkEditor
                value={draftConfig.link}
                doc={doc}
                appearance="editor"
                onChange={(nextLink) => {
                  setError(null);
                  setDraftConfig((prev) => ({ ...prev, link: nextLink }));
                }}
              />

              {!draftConfig.link ? (
                <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs text-neutral-600">
                  {target.fallbackLink
                    ? `Currently using template default destination (${describeLinkTarget(target.fallbackLink, doc)}). Picking a destination above saves a custom link override.`
                    : "No custom destination saved yet. Pick a destination above to link this button."}
                </p>
              ) : null}
            </div>
          ) : null}

          {activeTab === "design" ? (
            <div className="space-y-4">
              {/* Live Real V3Button Preview */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-700">Live preview</span>
                  {hasAppearanceOverrides ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setDraftConfig((prev) => resetButtonAppearance(prev) ?? {});
                      }}
                      className="text-xs font-medium text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
                    >
                      Reset appearance
                    </button>
                  ) : null}
                </div>
                <div
                  data-v3-theme={scheme}
                  style={
                    {
                      ...(vars as CSSProperties),
                      ...(sectionVars as CSSProperties | undefined),
                      fontFamily: bodyFont,
                    } as CSSProperties
                  }
                  className={`flex min-h-[84px] items-center justify-center rounded-xl border border-neutral-200 px-6 py-4 ${
                    onDarkBackdrop
                      ? "bg-[#141311] text-white"
                      : "bg-[var(--v3-bg)] text-[var(--v3-text)]"
                  }`}
                >
                  <V3Button
                    slot={target.slot}
                    env={previewEnv}
                    fallbackLink={target.fallbackLink}
                  />
                </div>
              </div>

              <ButtonSlotEditor
                slot={target.slot}
                config={draftConfig}
                doc={doc}
                appearance="editor"
                showHeader={false}
                showVariations={true}
                showDesign={true}
                showLink={false}
                wrapped={false}
                onChange={(next) => {
                  setError(null);
                  setDraftConfig(next ?? {});
                }}
              />

              {target.groupSpecs.length > 0 ? (
                <div className="space-y-3 border-t border-neutral-200 pt-3">
                  {target.groupSpecs.map((group) => {
                    const cfg = draftGroups[group.id] ?? {};
                    const order = orderedSlots(group, cfg);
                    const hasGroupOverrides = Boolean(
                      cfg.align || cfg.direction || cfg.gap || cfg.order,
                    );
                    return (
                      <div
                        key={group.id}
                        className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-neutral-900">
                              {group.label} layout
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              Applies to all buttons in this group
                            </p>
                          </div>
                          {hasGroupOverrides ? (
                            <button
                              type="button"
                              onClick={() => {
                                setError(null);
                                setDraftGroups((prev) => {
                                  const next = { ...prev };
                                  delete next[group.id];
                                  return next;
                                });
                              }}
                              className="text-xs font-medium text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
                            >
                              Reset group
                            </button>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                              Align
                            </label>
                            <select
                              aria-label={`${group.label} alignment`}
                              value={cfg.align ?? group.defaultAlign}
                              onChange={(e) => {
                                setError(null);
                                const align = e.target.value as ButtonAlign;
                                setDraftGroups((prev) => ({
                                  ...prev,
                                  [group.id]: { ...prev[group.id], align },
                                }));
                              }}
                              className="h-9 w-full rounded-lg border border-solid border-neutral-300 bg-white px-2.5 text-[13px] text-neutral-900"
                            >
                              <option value="left">left</option>
                              <option value="center">center</option>
                              <option value="right">right</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                              Direction
                            </label>
                            <select
                              aria-label={`${group.label} direction`}
                              value={cfg.direction ?? "row"}
                              onChange={(e) => {
                                setError(null);
                                const direction = e.target.value as ButtonDirection;
                                setDraftGroups((prev) => ({
                                  ...prev,
                                  [group.id]: { ...prev[group.id], direction },
                                }));
                              }}
                              className="h-9 w-full rounded-lg border border-solid border-neutral-300 bg-white px-2.5 text-[13px] text-neutral-900"
                            >
                              <option value="row">row</option>
                              <option value="column">column</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                              Gap
                            </label>
                            <select
                              aria-label={`${group.label} gap`}
                              value={cfg.gap ?? "default"}
                              onChange={(e) => {
                                setError(null);
                                const gap = e.target.value as ButtonGap;
                                setDraftGroups((prev) => ({
                                  ...prev,
                                  [group.id]: { ...prev[group.id], gap },
                                }));
                              }}
                              className="h-9 w-full rounded-lg border border-solid border-neutral-300 bg-white px-2.5 text-[13px] text-neutral-900"
                            >
                              <option value="tight">tight</option>
                              <option value="default">default</option>
                              <option value="roomy">roomy</option>
                            </select>
                          </div>
                        </div>

                        {group.supports.includes("order") && order.length > 1 ? (
                          <div className="flex items-center justify-between border-t border-neutral-200 pt-2">
                            <span className="text-[11px] text-neutral-600">
                              Order:{" "}
                              <span className="font-medium text-neutral-900">
                                {order.join(" -> ")}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setError(null);
                                setDraftGroups((prev) => ({
                                  ...prev,
                                  [group.id]: {
                                    ...prev[group.id],
                                    order: [...order].reverse(),
                                  },
                                }));
                              }}
                              className="h-7 rounded-md border border-solid border-neutral-300 bg-white px-2.5 text-[12px] font-medium text-neutral-700 hover:text-neutral-950"
                            >
                              Swap order
                            </button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {error}
            </p>
          ) : null}
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-neutral-200 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-solid border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-neutral-900 px-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
          >
            Apply
          </button>
        </div>
      </form>
    </dialog>
  );
}
