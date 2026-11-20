// The niche chips under the business-name field. They sit on one line; when the line is full, a chevron
// shows the rest, and a second chevron folds them back. Widths are measured from a hidden copy of the
// chips, so the fit is exact and nothing flickers on first paint.

import React, { useLayoutEffect, useRef, useState } from "react";
import { FeatherChevronDown, FeatherChevronUp } from "@subframe/core";

const GAP = 8; // gap-2
const MORE_BUTTON = 36; // h-9 w-9

function chipClass(selected: boolean) {
  return `h-9 flex-none whitespace-nowrap rounded-full border border-solid px-4 text-web-small font-web-small transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
    selected
      ? "border-surface-brand bg-surface-brand text-text-on-brand"
      : "border-border-subtle bg-surface-page text-text-secondary hover:border-border-strong hover:text-text-primary"
  }`;
}

export function NicheFilter({
  options,
  active,
  onSelect,
}: {
  /** Every niche, the first being "All". */
  options: readonly string[];
  /** The niche currently chosen ("All" for none). */
  active: string;
  onSelect: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [width, setWidth] = useState(0);
  const [widths, setWidths] = useState<number[]>([]);
  const row = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);

  // Track the row's width so the fit follows the window.
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Each chip's natural width, measured from the hidden copy. The copy is observed too, so a font that
  // loads after first paint (and so changes the chip widths) is measured again.
  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const update = () => setWidths(Array.from(el.children, (child) => (child as HTMLElement).offsetWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [options]);

  const count = options.length;
  const fullWidth = widths.reduce((sum, w) => sum + w, 0) + GAP * Math.max(0, count - 1);
  const overflow = width > 0 && widths.length === count && fullWidth > width;

  // How many chips fit on one line beside the chevron.
  let fit = count;
  if (overflow) {
    fit = 0;
    let used = 0;
    for (let i = 0; i < count; i++) {
      const next = used + (i === 0 ? 0 : GAP) + widths[i];
      if (next + GAP + MORE_BUTTON > width) break;
      used = next;
      fit = i + 1;
    }
  }
  const visible = overflow && !expanded ? fit : count;

  return (
    <div className="relative flex w-full flex-col items-center">
      <div ref={row} className="flex w-full flex-wrap items-center justify-center gap-2">
        {options.slice(0, visible).map((name) => {
          const selected = name === active;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(name)}
              className={chipClass(selected)}
            >
              {name}
            </button>
          );
        })}
        {overflow ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={expanded ? "Show fewer niches" : "Show more niches"}
            onClick={() => setExpanded((open) => !open)}
            className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-solid border-border-subtle bg-surface-page text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {expanded ? <FeatherChevronUp /> : <FeatherChevronDown />}
          </button>
        ) : null}
      </div>
      {/* Hidden copy of every chip, only for measuring. Not read or focused. */}
      <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0 h-0 w-full overflow-hidden">
        <div ref={measure} className="flex w-max gap-2">
          {options.map((name) => (
            <span key={name} className={chipClass(false)}>
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
