// Build Mode controls for a section's buttons. Everything shown comes from the layout's declared
// button slots and groups, so a layout only offers the settings it supports and no section needs
// its own panel. Changes go through setButton / setButtonGroup / moveButton like every other edit.

import { useState } from "react";
import {
  BUTTON_ALIGNS,
  BUTTON_COLORS,
  BUTTON_DIRECTIONS,
  BUTTON_GAPS,
  BUTTON_ICONS,
  BUTTON_LINK_TYPES,
  BUTTON_SHAPES,
  BUTTON_SIZES,
  BUTTON_STYLES,
  BUTTON_WIDTHS,
  DEFAULT_DIRECTION,
  DEFAULT_GAP,
  HEX_COLOR,
  orderedSlots,
  resolveButton,
  resolveDestination,
} from "../buttons";
import { moveButton, setButton, setButtonGroup } from "../document";
import type { ButtonGroupSpec, ButtonLinkType, ButtonSlotSpec, SectionInstance, SiteDocument, VariantSpec } from "../types";
import { ChoiceRow } from "./ChoiceRow";
import type { Commit } from "./types";

const fieldClass =
  "w-full rounded-lg border border-solid border-border-strong bg-surface-page px-2 py-1.5 text-web-small font-web-small text-text-primary focus:outline-none focus:border-focus-ring";
const selectClass =
  "h-9 w-full rounded-lg border border-solid border-border-strong bg-surface-page px-2 text-web-small font-web-small text-text-primary";
const smallButton =
  "h-7 min-w-7 px-1.5 rounded-md border border-solid border-border-subtle bg-surface-page text-web-small text-text-secondary hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed";
const caption = "text-[12px] leading-4 font-medium text-text-secondary";

interface Props {
  doc: SiteDocument;
  section: SectionInstance;
  variant: VariantSpec;
  labels: Record<string, string>;
  commit: Commit;
  endTyping: () => void;
}

function SlotControls({
  doc,
  section,
  slot,
  group,
  position,
  labels,
  commit,
  endTyping,
}: {
  doc: SiteDocument;
  section: SectionInstance;
  slot: ButtonSlotSpec;
  group?: ButtonGroupSpec;
  position: { index: number; count: number };
  labels: Record<string, string>;
  commit: Commit;
  endTyping: () => void;
}) {
  const [open, setOpen] = useState(true);
  const config = section.buttons?.[slot.id];
  const r = resolveButton(slot, config);
  const has = (o: ButtonSlotSpec["supports"][number]) => slot.supports.includes(o);
  const set = (change: Parameters<typeof setButton>[3], key?: string) =>
    commit((d) => setButton(d, section.id, slot.id, change), key ? `button:${section.id}:${slot.id}:${key}` : null);
  const label = section.props[slot.labelKey] ?? "";
  const sectionIds = doc.sections.map((s) => s.id);
  const dest = resolveDestination(r.link, sectionIds);
  const canOrder = Boolean(group?.supports.includes("order")) && position.count > 1;
  const move = (dir: -1 | 1) => group && commit((d) => moveButton(d, section.id, group.id, slot.id, dir));

  return (
    <div role="group" aria-label={`${slot.label} settings`} className="flex w-full flex-col gap-3 rounded-lg border border-solid border-border-subtle p-3">
      <div className="flex w-full items-center justify-between gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-web-small font-medium text-text-primary">{slot.label}</span>
          <span className="block truncate text-[12px] leading-4 text-text-muted">{label ? `“${label}”` : "Hidden (no text)"}</span>
        </button>
        {canOrder && (
          <div className="flex gap-1">
            <button type="button" aria-label={`Move ${slot.label} earlier`} className={smallButton} disabled={position.index === 0} onClick={() => move(-1)}>
              ↑
            </button>
            <button
              type="button"
              aria-label={`Move ${slot.label} later`}
              className={smallButton}
              disabled={position.index === position.count - 1}
              onClick={() => move(1)}
            >
              ↓
            </button>
          </div>
        )}
      </div>

      {open && (
        <>
          {has("style") && <ChoiceRow label="Style" value={r.style} choices={BUTTON_STYLES} onPick={(style) => set({ style })} />}
          {has("shape") && <ChoiceRow label="Shape" value={r.shape} choices={BUTTON_SHAPES} onPick={(shape) => set({ shape })} />}
          {has("size") && <ChoiceRow label="Size" value={r.size} choices={BUTTON_SIZES} onPick={(size) => set({ size })} />}
          {has("width") && <ChoiceRow label="Width" value={r.width} choices={BUTTON_WIDTHS} onPick={(width) => set({ width })} />}

          {has("icon") && (
            <div className="flex w-full flex-col gap-2">
              <ChoiceRow
                label="Icon"
                value={r.icon?.position ?? "none"}
                choices={[
                  { id: "none", label: "None" },
                  { id: "left", label: "Left" },
                  { id: "right", label: "Right" },
                ]}
                onPick={(position) =>
                  set({ icon: position === "none" ? undefined : { name: r.icon?.name ?? "arrow-right", position } })
                }
              />
              {r.icon && (
                <select
                  aria-label={`${slot.label} icon`}
                  className={selectClass}
                  value={r.icon.name}
                  onChange={(e) => set({ icon: { name: e.target.value, position: r.icon!.position } })}
                >
                  {BUTTON_ICONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {has("color") && (
            <div className="flex w-full flex-col gap-2">
              <ChoiceRow
                label="Color"
                value={r.color ?? ("default" as never)}
                choices={[{ id: "default" as never, label: "Template" }, ...BUTTON_COLORS]}
                onPick={(color) => {
                  const id = color as string;
                  if (id === "default") set({ color: undefined, customColor: undefined });
                  else if (id === "custom") set({ color: "custom", customColor: r.customColor ?? "#2563eb" });
                  else set({ color: id, customColor: undefined });
                }}
              />
              {r.color === "custom" && (
                <label className="flex w-full items-center gap-2">
                  <input
                    type="color"
                    aria-label={`${slot.label} custom color`}
                    value={r.customColor && HEX_COLOR.test(r.customColor) ? r.customColor : "#2563eb"}
                    onChange={(e) => set({ color: "custom", customColor: e.target.value }, "color")}
                    onBlur={endTyping}
                    className="h-9 w-12 cursor-pointer rounded-md border border-solid border-border-strong bg-surface-page p-0.5"
                  />
                  <span className="text-[12px] leading-4 text-text-muted">{r.customColor}. Text color is chosen to stay readable.</span>
                </label>
              )}
            </div>
          )}

          {has("link") && (
            <div className="flex w-full flex-col gap-2">
              <span className={caption}>Goes to</span>
              <select
                aria-label={`${slot.label} destination type`}
                className={selectClass}
                value={r.link?.type ?? "none"}
                onChange={(e) => {
                  const type = e.target.value;
                  if (type === "none") set({ link: undefined });
                  else set({ link: { type: type as ButtonLinkType, value: type === "section" ? (doc.sections.find((s) => s.id !== section.id)?.id ?? "") : "" } });
                }}
              >
                <option value="none">Nowhere (just a button)</option>
                {BUTTON_LINK_TYPES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              {r.link?.type === "section" ? (
                <select
                  aria-label={`${slot.label} destination section`}
                  className={selectClass}
                  value={sectionIds.includes(r.link.value) ? r.link.value : ""}
                  onChange={(e) => set({ link: { type: "section", value: e.target.value } })}
                >
                  {!sectionIds.includes(r.link.value) && <option value="">Choose a section…</option>}
                  {doc.sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {labels[s.id]}
                    </option>
                  ))}
                </select>
              ) : r.link ? (
                <input
                  aria-label={`${slot.label} destination`}
                  className={fieldClass}
                  value={r.link.value}
                  placeholder={r.link.type === "url" ? "https://…" : r.link.type === "phone" ? "+1 555 123 4567" : "name@example.com"}
                  onChange={(e) => set({ link: { type: r.link!.type, value: e.target.value } }, "link")}
                  onBlur={endTyping}
                />
              ) : null}
              {r.link && !dest && (r.link.value.trim() !== "" || r.link.type === "section") && (
                <span role="alert" className="text-[12px] leading-4 text-text-muted">
                  {r.link.type === "url"
                    ? "This address can't be used. Use a link that starts with https://."
                    : r.link.type === "section"
                      ? "That section is no longer on the page, so the button does nothing."
                      : r.link.type === "phone"
                        ? "That doesn't look like a phone number."
                        : "That doesn't look like an email address."}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function ButtonControls({ doc, section, variant, labels, commit, endTyping }: Props) {
  const slots = variant.buttons ?? [];
  const groups = variant.buttonGroups ?? [];
  const grouped = new Set(groups.flatMap((g) => g.slots));
  const loose = slots.filter((s) => !grouped.has(s.id));

  return (
    <fieldset className="flex w-full flex-col gap-3">
      <legend className="text-web-small font-web-small font-medium text-text-primary">Buttons</legend>
      {groups.map((group) => {
        const cfg = section.buttonGroups?.[group.id];
        const order = orderedSlots(group, cfg);
        const setGroup = (change: Parameters<typeof setButtonGroup>[3]) => commit((d) => setButtonGroup(d, section.id, group.id, change));
        return (
          <div key={group.id} role="group" aria-label={group.label} className="flex w-full flex-col gap-3">
            {order.map((id, index) => {
              const slot = slots.find((s) => s.id === id);
              return slot ? (
                <SlotControls
                  key={id}
                  doc={doc}
                  section={section}
                  slot={slot}
                  group={group}
                  position={{ index, count: order.length }}
                  labels={labels}
                  commit={commit}
                  endTyping={endTyping}
                />
              ) : null;
            })}
            {order.length > 1 && (group.supports.includes("gap") || group.supports.includes("direction") || group.supports.includes("align")) && (
              <div className="flex w-full flex-col gap-3 rounded-lg border border-dashed border-border-subtle p-3">
                <span className={caption}>Arrangement</span>
                {group.supports.includes("direction") && (
                  <ChoiceRow label="Layout" value={cfg?.direction ?? DEFAULT_DIRECTION} choices={BUTTON_DIRECTIONS} onPick={(direction) => setGroup({ direction })} />
                )}
                {group.supports.includes("gap") && (
                  <ChoiceRow label="Spacing" value={cfg?.gap ?? DEFAULT_GAP} choices={BUTTON_GAPS} onPick={(gap) => setGroup({ gap })} />
                )}
                {group.supports.includes("align") && (
                  <ChoiceRow label="Alignment" value={cfg?.align ?? group.defaultAlign} choices={BUTTON_ALIGNS} onPick={(align) => setGroup({ align })} />
                )}
                <span className="text-[12px] leading-4 text-text-muted">On phones, buttons always stack at full width.</span>
              </div>
            )}
          </div>
        );
      })}
      {loose.map((slot) => (
        <SlotControls key={slot.id} doc={doc} section={section} slot={slot} position={{ index: 0, count: 1 }} labels={labels} commit={commit} endTyping={endTyping} />
      ))}
    </fieldset>
  );
}
