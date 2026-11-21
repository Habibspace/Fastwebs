// Edit a template page's text (privacy, terms, ...) from the editor. Shown in place of the home-page panels while the
// preview shows that page. Every change goes through the same commit as the rest of the editor, so it saves and undoes
// like any other edit. The template's review note is shown but cannot be changed here.

import { Primitives_Button, Primitives_FormField } from "@/ui";
import { resetPage, setPageField, setPageSection, websitePage } from "../document";
import type { SiteDocument } from "../types";
import type { Commit } from "./types";

const fieldClass =
  "w-full rounded-lg border border-solid border-border-subtle bg-surface-page px-3 py-2 text-web-body font-web-body text-text-primary outline-none transition-colors hover:border-border-strong focus:border-border-brand focus-visible:ring-2 focus-visible:ring-focus-ring";

export function PagePanel({
  doc,
  page,
  commit,
  onClose,
}: {
  doc: SiteDocument;
  /** The template page's name, e.g. "privacy". */
  page: string;
  commit: Commit;
  /** Return the preview to the home page. */
  onClose: () => void;
}) {
  const current = websitePage(doc, page);
  if (!current) return null;
  const edited = Boolean(doc.pageCopy?.[page]);

  const text = (key: "eyebrow" | "title" | "lastUpdated", label: string) => (
    <Primitives_FormField label={label} helpText="">
      <Primitives_FormField.Input
        value={current[key]}
        onChange={(e) => commit((d) => setPageField(d, page, key, e.target.value), `page:${page}:${key}`)}
      />
    </Primitives_FormField>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <button type="button" onClick={onClose} className="w-fit text-web-small font-web-small text-text-link underline-offset-2 hover:underline">
          ← Back to home page
        </button>
        <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Edit this page</span>
        <span className="text-web-small font-web-small text-text-secondary">
          Change the text of this page. Its layout comes from the template.
        </span>
      </div>

      {current.reviewNote ? (
        <div role="note" className="rounded-lg border border-solid border-border-subtle bg-surface-subtle px-4 py-3">
          <span className="text-web-small font-web-small text-text-secondary">{current.reviewNote}</span>
        </div>
      ) : null}

      {text("title", "Page heading")}
      {text("eyebrow", "Label above the heading")}
      {text("lastUpdated", "Last updated")}

      <Primitives_FormField label="Introduction" helpText="">
        <textarea
          rows={4}
          className={`${fieldClass} resize-y`}
          value={current.intro}
          onChange={(e) => commit((d) => setPageField(d, page, "intro", e.target.value), `page:${page}:intro`)}
        />
      </Primitives_FormField>

      {current.sections.map((section, index) => (
        <div key={index} className="flex flex-col gap-3 border-t border-solid border-border-subtle pt-5">
          <Primitives_FormField label={`Section ${index + 1} heading`} helpText="">
            <Primitives_FormField.Input
              value={section.heading}
              onChange={(e) => commit((d) => setPageSection(d, page, index, "heading", e.target.value), `page:${page}:h${index}`)}
            />
          </Primitives_FormField>
          <Primitives_FormField label={`Section ${index + 1} text`} helpText="">
            <textarea
              rows={5}
              className={`${fieldClass} resize-y`}
              value={section.body}
              onChange={(e) => commit((d) => setPageSection(d, page, index, "body", e.target.value), `page:${page}:b${index}`)}
            />
          </Primitives_FormField>
        </div>
      ))}

      {edited ? (
        <div className="flex flex-col items-start gap-2 border-t border-solid border-border-subtle pt-5">
          <span className="text-web-small font-web-small text-text-secondary">This page has your own text.</span>
          <Primitives_Button variant="outline" size="medium" onClick={() => commit((d) => resetPage(d, page))}>
            Reset page to template text
          </Primitives_Button>
        </div>
      ) : null}
    </div>
  );
}
