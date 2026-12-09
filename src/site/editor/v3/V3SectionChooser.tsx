import { useEffect, useMemo, useRef, useState } from "react";
import { discoverBuildAddableSections, defaultV3Registry } from "../../v3";
import { defaultV3RendererRegistry } from "../../v3/starterRenderers";

export function V3SectionChooser({
  onClose,
  onChoose,
}: {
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
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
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
      className="fixed inset-0 m-auto w-[min(880px,94vw)] max-h-[85dvh] overflow-hidden rounded-2xl border border-solid border-neutral-200 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-black/35"
    >
      <div className="flex flex-col max-h-[85dvh]">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <div>
            <h2 id="v3-section-chooser-title" className="text-xl font-semibold">
              Add a section
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Choose a layout for your website.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg px-3 py-2 hover:bg-neutral-100"
            aria-label="Close section library"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-4">
          <input
            autoFocus
            aria-label="Search sections"
            placeholder="Search sections and layouts…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm focus:border-neutral-400 focus:outline-none"
          />
        </div>

        <div className="flex max-h-[55dvh] min-h-0 flex-col overflow-auto sm:flex-row">
          <nav
            aria-label="Section categories"
            className="flex shrink-0 gap-1 overflow-auto border-b border-neutral-200 p-3 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r"
          >
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-left text-sm ${
                !category ? "bg-neutral-900 text-white" : "hover:bg-neutral-100"
              }`}
              onClick={() => setCategory("")}
            >
              All sections
            </button>
            {groups.map((g) => (
              <button
                key={g.type}
                type="button"
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${
                  category === g.type ? "bg-neutral-900 text-white" : "hover:bg-neutral-100"
                }`}
                onClick={() => setCategory(g.type)}
              >
                {g.label}
              </button>
            ))}
          </nav>

          <div className="min-w-0 flex-1 space-y-5 overflow-auto p-4">
            {visible.map((g) => {
              const variants = g.variants.filter((v) =>
                matchesVariant(g.label, g.type, v),
              );
              return variants.length > 0 ? (
                <section key={g.type}>
                  <h3 className="mb-2 text-sm font-semibold">{g.label}</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {variants.map((v) => (
                      <button
                        key={v.variantId}
                        type="button"
                        className="group rounded-xl border border-neutral-200 p-4 text-left hover:border-neutral-900 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
                        onClick={() => onChoose(g.type, v.variantId)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{v.label}</span>
                          <span aria-hidden="true" className="text-lg text-neutral-500">
                            +
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-neutral-500">
                          {v.description ?? "Add this layout to your page."}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>
              ) : null;
            })}
            {!hasMatches ? (
              <p className="p-5 text-sm text-neutral-500">No matching sections.</p>
            ) : null}
          </div>
        </div>
      </div>
    </dialog>
  );
}
