import { useEffect, useMemo, useRef, useState } from "react";
import {
  discoverBuildAddableSections,
  defaultV3Registry,
  type WebsiteDocumentV3,
} from "../../v3";
import { defaultV3RendererRegistry } from "../../v3/starterRenderers";
import { V3SectionThumbnail } from "./V3SectionThumbnail";

export function V3SectionChooser({
  doc,
  onClose,
  onChoose,
}: {
  doc: WebsiteDocumentV3;
  onClose: () => void;
  onChoose: (type: string, variant: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const groups = useMemo(
    () => discoverBuildAddableSections(defaultV3Registry, defaultV3RendererRegistry),
    [],
  );
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const visible = groups.filter((g) => !category || g.type === category);
  const q = query.trim().toLowerCase();
  const matchesVariant = (
    groupLabel: string,
    groupType: string,
    v: { label: string; variantId: string; description?: string },
  ) =>
    `${groupLabel} ${groupType} ${v.label} ${v.variantId} ${v.description ?? ""}`
      .toLowerCase()
      .includes(q);

  const hasMatches = visible.some((g) =>
    g.variants.some((v) => matchesVariant(g.label, g.type, v)),
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="v3-section-chooser-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="fixed inset-0 m-auto w-[min(1080px,94vw)] max-h-[88dvh] overflow-hidden rounded-2xl border border-solid border-border-subtle bg-surface-page p-0 text-text-primary shadow-2xl backdrop:bg-black/45"
    >
      <div className="flex h-[88dvh] max-h-[88dvh] flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-6 py-4">
          <div>
            <h2 id="v3-section-chooser-title" className="text-xl font-semibold text-text-primary">
              Add a section
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Choose a layout for your website.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg px-3 py-2 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
            aria-label="Close section library"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="shrink-0 border-b border-border-subtle px-6 py-3">
          <input
            autoFocus
            aria-label="Search sections"
            placeholder="Search sections and layouts…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-surface-page px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden sm:flex-row">
          <nav
            aria-label="Section categories"
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-border-subtle p-3 sm:w-[208px] sm:flex-col sm:overflow-y-auto sm:overflow-x-hidden sm:border-b-0 sm:border-r"
          >
            <button
              type="button"
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm sm:whitespace-normal ${
                !category ? "bg-action-primary font-medium text-text-on-brand" : "text-text-secondary hover:bg-surface-muted hover:text-text-primary"
              }`}
              onClick={() => setCategory("")}
            >
              All sections
            </button>
            {groups.map((g) => (
              <button
                key={g.type}
                type="button"
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm sm:whitespace-normal ${
                  category === g.type ? "bg-action-primary font-medium text-text-on-brand" : "text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                }`}
                onClick={() => setCategory(g.type)}
              >
                {g.label}
              </button>
            ))}
          </nav>

          <div className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden p-4 sm:p-5">
            {visible.map((g) => {
              const variants = g.variants.filter((v) =>
                matchesVariant(g.label, g.type, v),
              );
              return variants.length > 0 ? (
                <section key={g.type}>
                  <h3 className="mb-3 text-sm font-semibold text-text-primary">{g.label}</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {variants.map((v) => (
                      <div
                        key={v.variantId}
                        className="group relative flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-page transition-colors hover:border-border-brand hover:bg-surface-subtle focus-within:ring-2 focus-within:ring-focus-ring"
                      >
                        <V3SectionThumbnail doc={doc} type={g.type} variant={v.variantId} />
                        <div className="flex flex-1 flex-col p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              className="text-left text-sm font-semibold text-text-primary focus:outline-none after:absolute after:inset-0"
                              onClick={() => onChoose(g.type, v.variantId)}
                            >
                              {v.label}
                            </button>
                            <span
                              aria-hidden="true"
                              className="text-lg leading-none text-text-muted transition-colors group-hover:text-text-primary"
                            >
                              +
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-text-muted">
                            {v.description ?? "Add this layout to your page."}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null;
            })}
            {!hasMatches ? (
              <p className="p-5 text-sm text-text-muted">No matching sections.</p>
            ) : null}
          </div>
        </div>
      </div>
    </dialog>
  );
}
