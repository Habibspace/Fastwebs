// The niche filter row under the business-name field: a compact Filters button + menu immediately
// before "All" and the available niche chips. Chips stay on one line where they fit, with a chevron
// revealing the rest. Widths are measured from a hidden copy so nothing flickers on first paint.

import React, { useId, useLayoutEffect, useRef, useState } from "react";
import * as SubframeCore from "@subframe/core";
import {
  FeatherCheck,
  FeatherChevronDown,
  FeatherSearch,
  FeatherSlidersHorizontal,
  FeatherX,
} from "@subframe/core";
import { searchIndustries } from "@/site/catalogue";

const GAP = 8; // gap-2
const MORE_BUTTON = 36; // h-9 w-9

function chipClass(selected: boolean) {
  return `h-9 flex-none whitespace-nowrap rounded-full border border-solid px-4 text-web-small font-web-small transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
    selected
      ? "border-surface-brand bg-surface-brand text-text-on-brand"
      : "border-border-subtle bg-surface-page text-text-secondary hover:border-border-strong hover:text-text-primary"
  }`;
}

const filtersButtonClass =
  "inline-flex h-9 flex-none cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-solid border-border-subtle bg-surface-page px-3.5 text-web-small font-web-small text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

const menuItemClass =
  "flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 text-left text-web-small font-web-small text-text-primary transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:bg-surface-subtle";

export function NicheFilter({
  options,
  active,
  onSelect,
}: {
  /** Every available niche, the first being "All". */
  options: readonly string[];
  /** The niche currently chosen ("All" for none). */
  active: string;
  onSelect: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const moreNichesId = useId();
  const [width, setWidth] = useState(0);
  const [widths, setWidths] = useState<number[]>([]);
  const row = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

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

  // Natural widths of Filters + every chip, measured from the hidden copy.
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
  const hasMeasurements = widths.length === count + 1;
  const filtersWidth = hasMeasurements ? widths[0] : 0;
  const chipWidths = hasMeasurements ? widths.slice(1) : [];
  const fullWidth = hasMeasurements
    ? filtersWidth + (count > 0 ? GAP : 0) + chipWidths.reduce((sum, w) => sum + w, 0) + GAP * Math.max(0, count - 1)
    : 0;
  const overflow = width > 0 && hasMeasurements && fullWidth > width;

  // How many chips fit on one line after the Filters button and before the chevron.
  let fit = count;
  if (overflow) {
    fit = 0;
    let used = filtersWidth;
    for (let i = 0; i < count; i++) {
      const next = used + GAP + chipWidths[i];
      if (next + GAP + MORE_BUTTON > width) break;
      used = next;
      fit = i + 1;
    }
  }
  const nicheItems = options.slice(1);
  const trimmedQuery = query.trim();
  const filteredNiches = searchIndustries(nicheItems, trimmedQuery);
  const showAllOption =
    !trimmedQuery || "all templates".includes(trimmedQuery.toLowerCase());

  const handleOpenChange = (open: boolean) => {
    setMenuOpen(open);
    if (!open) setQuery("");
  };

  const handleChoose = (name: string) => {
    onSelect(name);
    setMenuOpen(false);
    setQuery("");
  };

  return (
    <div className="relative flex w-full flex-col items-center">
      <div ref={row} className="flex w-full flex-wrap items-center justify-center gap-2">
        <SubframeCore.Popover.Root open={menuOpen} onOpenChange={handleOpenChange}>
          <SubframeCore.Popover.Trigger asChild={true}>
            <button
              type="button"
              aria-label="Filter niches"
              aria-expanded={menuOpen}
              className={filtersButtonClass}
            >
              <FeatherSlidersHorizontal className="h-3.5 w-3.5 flex-none" aria-hidden />
              <span>Filters</span>
            </button>
          </SubframeCore.Popover.Trigger>
          <SubframeCore.Popover.Portal>
            <SubframeCore.Popover.Content
              side="bottom"
              align="start"
              sideOffset={8}
              collisionPadding={12}
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                searchRef.current?.focus();
              }}
              className="z-50 flex w-64 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-solid border-border-subtle bg-surface-page p-1.5 shadow-lg outline-none"
            >
              <div className="flex items-center gap-2 border-b border-solid border-border-subtle px-2 pb-1.5 pt-1">
                <FeatherSearch className="h-3.5 w-3.5 flex-none text-text-muted" aria-hidden />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && filteredNiches.length === 1 && !showAllOption) {
                      e.preventDefault();
                      handleChoose(filteredNiches[0]);
                    }
                  }}
                  placeholder="Search niches..."
                  aria-label="Search niches"
                  autoComplete="off"
                  className="h-7 min-w-0 flex-1 border-none bg-transparent p-0 text-web-small font-web-small text-text-primary outline-none placeholder:text-text-muted"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchRef.current?.focus();
                    }}
                    aria-label="Clear niche search"
                    className="inline-flex h-5 w-5 flex-none items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary"
                  >
                    <FeatherX className="h-3 w-3" aria-hidden />
                  </button>
                ) : null}
              </div>

              <div
                role="listbox"
                aria-label="Available niches"
                className="scroll-slim mt-1 flex max-h-[min(52vh,320px)] flex-col overflow-y-auto"
              >
                {showAllOption ? (
                  <>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active === "All"}
                      onClick={() => handleChoose("All")}
                      className={menuItemClass}
                    >
                      {active === "All" ? (
                        <FeatherCheck className="h-3.5 w-3.5 flex-none text-text-primary" aria-hidden />
                      ) : (
                        <span className="inline-block h-3.5 w-3.5 flex-none" aria-hidden />
                      )}
                      <span className="truncate">All templates</span>
                    </button>
                    {filteredNiches.length > 0 ? (
                      <div className="my-1 h-px w-full bg-border-subtle" aria-hidden />
                    ) : null}
                  </>
                ) : null}

                {filteredNiches.length > 0 ? (
                  filteredNiches.map((name) => {
                    const selected = active === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleChoose(name)}
                        className={menuItemClass}
                      >
                        {selected ? (
                          <FeatherCheck className="h-3.5 w-3.5 flex-none text-text-primary" aria-hidden />
                        ) : (
                          <span className="inline-block h-3.5 w-3.5 flex-none" aria-hidden />
                        )}
                        <span className="truncate">{name}</span>
                      </button>
                    );
                  })
                ) : !showAllOption ? (
                  <span className="px-2.5 py-2 text-web-small font-web-small text-text-muted">
                    No matching niches
                  </span>
                ) : null}
              </div>
            </SubframeCore.Popover.Content>
          </SubframeCore.Popover.Portal>
        </SubframeCore.Popover.Root>

        {options.slice(0, fit).map((name) => {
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
            aria-controls={moreNichesId}
            aria-label={expanded ? "Show fewer niches" : "Show more niches"}
            onClick={() => setExpanded((open) => !open)}
            className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-solid border-border-subtle bg-surface-page text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <FeatherChevronDown
              className={`transition-transform duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                expanded ? "rotate-180" : ""
              }`}
              aria-hidden
            />
          </button>
        ) : null}
      </div>
      {overflow ? (
        <div
          id={moreNichesId}
          inert={!expanded}
          className={`grid w-full transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
            expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex w-full flex-wrap items-center justify-center gap-2 px-1 pb-1 pt-2">
              {options.slice(fit).map((name) => {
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
            </div>
          </div>
        </div>
      ) : null}
      {/* Hidden copy of Filters + every chip, only for measuring. Not read or focused. */}
      <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0 h-0 w-full overflow-hidden">
        <div ref={measure} className="flex w-max gap-2">
          <span className={filtersButtonClass}>
            <FeatherSlidersHorizontal className="h-3.5 w-3.5 flex-none" aria-hidden />
            <span>Filters</span>
          </span>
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
