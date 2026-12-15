import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { FeatherX } from "@subframe/core";
import { Primitives_Button } from "@/ui";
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

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-solid border-border-strong bg-surface-page px-2.5 text-[13px] leading-5 text-text-primary transition-colors hover:border-text-muted focus:border-focus-ring focus:outline-none";

const quietActionClass =
  "rounded-md px-2 py-1 text-[12px] font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary";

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
  const effectiveLabel = draftLabel.trim() || starterButtonLabel(doc, address);

  const previewSection = {
    ...target.section,
    data: {
      ...target.section.data,
      [target.slot.labelKey]: effectiveLabel,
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
      style={{ fontFamily: '"General Sans", sans-serif' }}
      className="fixed inset-0 m-auto w-[min(560px,94vw)] max-h-[88dvh] overflow-hidden rounded-2xl border border-solid border-border-subtle bg-surface-page p-0 text-text-primary shadow-overlay backdrop:bg-black/30 backdrop:backdrop-blur-[2px]"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[88dvh] flex-col">
        {/* Sticky Header & Segmented Tabs */}
        <div className="shrink-0 space-y-3.5 border-b border-solid border-border-subtle bg-surface-page px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="v3-button-dialog-title"
                style={{ fontFamily: '"General Sans", sans-serif' }}
                className="text-[16px] leading-5 font-semibold tracking-[-0.01em] text-text-primary"
              >
                {target.slot.label}
              </h2>
              <p className="mt-1 truncate text-[12px] leading-4 text-text-muted">
                {target.variant.label}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close button dialog"
              onClick={onClose}
              className="-mr-1.5 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <FeatherX className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Button properties"
            className={`grid gap-1 rounded-lg bg-surface-muted p-1 ${
              availableTabs.length === 3 ? "grid-cols-3" : "grid-cols-2"
            }`}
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
                  className={`rounded-md py-1.5 text-[12px] leading-4 whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    active
                      ? "bg-surface-page font-medium text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {TAB_LABELS[tab]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          role="tabpanel"
          id={`v3-btn-panel-${activeTab}`}
          aria-labelledby={`v3-btn-tab-${activeTab}`}
          className="scroll-slim min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {activeTab === "content" ? (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="v3-button-label-input"
                    className="text-[12px] leading-4 font-medium text-text-secondary"
                  >
                    {target.labelField.label}
                  </label>
                  <span className="text-[11px] leading-4 text-text-muted tabular-nums">
                    {draftLabel.length}/{maxLen}
                  </span>
                </div>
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
                  className="h-10 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-3.5 text-[14px] text-text-primary placeholder:text-text-disabled transition-colors hover:border-text-muted focus:border-focus-ring focus:outline-none"
                />
              </div>

              {removable ? (
                <div className="rounded-xl border border-solid border-border-subtle bg-surface-subtle/60 p-4">
                  {willBeRemoved ? (
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-[12px] leading-5 text-text-secondary">
                        This button will be hidden when you click Apply. Its styling and destination link stay saved if you restore it later.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setDraftLabel(target.label.trim() || starterButtonLabel(doc, address));
                        }}
                        className="h-8 shrink-0 rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-[12px] font-medium text-text-primary transition-colors hover:border-border-strong hover:bg-surface-subtle"
                      >
                        Restore text
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[12px] leading-4 font-medium text-text-primary">
                          Optional button
                        </p>
                        <p className="mt-1 text-[12px] leading-4 text-text-muted">
                          Hides this button from the section while keeping its style and link.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setDraftLabel("");
                        }}
                        className="h-8 shrink-0 rounded-lg border border-solid border-error-200 bg-surface-page px-3 text-[12px] font-medium text-error-700 transition-colors hover:border-error-300 hover:bg-error-50 dark:border-error-700/60 dark:text-error-300 dark:hover:border-error-600 dark:hover:bg-error-900/30"
                      >
                        Remove button
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[12px] leading-5 text-text-muted">
                  This primary action is required by the section layout and cannot be removed.
                </p>
              )}
            </div>
          ) : null}

          {activeTab === "link" && canLink ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] leading-4 font-medium text-text-secondary">
                  Destination
                </span>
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
                    className={quietActionClass}
                  >
                    Reset destination
                  </button>
                ) : null}
              </div>

              <div className="rounded-xl border border-solid border-border-subtle bg-surface-subtle/50 p-4">
                <LinkEditor
                  value={draftConfig.link}
                  doc={doc}
                  appearance="editor"
                  onChange={(nextLink) => {
                    setError(null);
                    setDraftConfig((prev) => ({ ...prev, link: nextLink }));
                  }}
                />
              </div>

              {!draftConfig.link ? (
                <p className="text-[12px] leading-5 text-text-muted">
                  {target.fallbackLink
                    ? `Currently using template default (${describeLinkTarget(target.fallbackLink, doc)}). Selecting a destination above saves a custom link override.`
                    : "No custom destination saved yet. Choose a destination above to link this button."}
                </p>
              ) : null}
            </div>
          ) : null}

          {activeTab === "design" ? (
            <div className="space-y-5">
              {/* Live Real V3Button Stage */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[12px] leading-4 font-medium text-text-secondary">
                    Live preview
                  </span>
                  {hasAppearanceOverrides ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setDraftConfig((prev) => resetButtonAppearance(prev) ?? {});
                      }}
                      className={quietActionClass}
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
                  className={`flex min-h-[108px] w-full items-center justify-center overflow-hidden rounded-xl border border-solid border-border-subtle px-6 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${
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
                showDesign={false}
                showLink={false}
                wrapped={false}
                variationColumns={4}
                sampleLabel={effectiveLabel}
                onChange={(next) => {
                  setError(null);
                  setDraftConfig(next ?? {});
                }}
              />

              <div className="space-y-3 border-t border-solid border-border-subtle pt-4">
                <span className="block text-[12px] leading-4 font-medium text-text-secondary">
                  Customize
                </span>
                <ButtonSlotEditor
                  slot={target.slot}
                  config={draftConfig}
                  doc={doc}
                  appearance="editor"
                  showHeader={false}
                  showVariations={false}
                  showDesign={true}
                  showLink={false}
                  wrapped={false}
                  onChange={(next) => {
                    setError(null);
                    setDraftConfig(next ?? {});
                  }}
                />
              </div>

              {target.groupSpecs.length > 0 ? (
                <div className="space-y-3 border-t border-solid border-border-subtle pt-4">
                  {target.groupSpecs.map((group) => {
                    const cfg = draftGroups[group.id] ?? {};
                    const order = orderedSlots(group, cfg);
                    const hasGroupOverrides = Boolean(
                      cfg.align || cfg.direction || cfg.gap || cfg.order,
                    );
                    return (
                      <div
                        key={group.id}
                        className="space-y-3 rounded-xl border border-solid border-border-subtle bg-surface-subtle/60 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[12px] leading-4 font-medium text-text-primary">
                              {group.label} layout
                            </p>
                            <p className="mt-0.5 text-[11px] leading-4 text-text-muted">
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
                              className={quietActionClass}
                            >
                              Reset group
                            </button>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="mb-1 block text-[11px] leading-4 font-medium text-text-muted">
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
                              className={selectClass}
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                              <option value="right">Right</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] leading-4 font-medium text-text-muted">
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
                              className={selectClass}
                            >
                              <option value="row">Side by side</option>
                              <option value="column">Stacked</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] leading-4 font-medium text-text-muted">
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
                              className={selectClass}
                            >
                              <option value="tight">Tight</option>
                              <option value="default">Default</option>
                              <option value="roomy">Roomy</option>
                            </select>
                          </div>
                        </div>

                        {group.supports.includes("order") && order.length > 1 ? (
                          <div className="flex items-center justify-between border-t border-solid border-border-subtle pt-3">
                            <span className="text-[11px] text-text-muted">
                              Order:{" "}
                              <span className="font-medium text-text-primary">
                                {order.join(" → ")}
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
                              className="h-7 rounded-md border border-solid border-border-subtle bg-surface-page px-2.5 text-[12px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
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
              className="rounded-lg border border-solid border-error-200 bg-error-50 px-3.5 py-2.5 text-[12px] leading-4 text-error-800 dark:border-error-700/60 dark:bg-error-900/30 dark:text-error-200"
            >
              {error}
            </p>
          ) : null}
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-solid border-border-subtle bg-surface-page px-6 py-3.5">
          <Primitives_Button
            type="button"
            variant="secondary"
            size="small"
            className="px-4"
            onClick={onClose}
          >
            Cancel
          </Primitives_Button>
          <Primitives_Button
            type="submit"
            variant="primary"
            size="small"
            className="px-4"
          >
            Apply
          </Primitives_Button>
        </div>
      </form>
    </dialog>
  );
}
