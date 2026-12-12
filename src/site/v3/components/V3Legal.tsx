// Client-facing v3 Legal Document component:
// - core.legal/standard: Structured privacy, terms, and policy pages with editorial notice & numbered clauses

import { optionalDisplayText } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3 } from "../types";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function readClauses(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

export function V3Legal({ section, context }: V3SectionRenderProps) {
  const { doc, page } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const lastUpdatedLabel = interpolateBrandTokens(
    optionalDisplayText(section.data.lastUpdatedLabel, "Last updated"),
    doc.brand,
  );
  const lastUpdated = interpolateBrandTokens(readText(section.data, "lastUpdated"), doc.brand);
  const reviewNoteRaw = readText(section.data, "reviewNote") || page.notice || "";
  const reviewNote = interpolateBrandTokens(reviewNoteRaw, doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const clauses = readClauses(section.data.clauses);

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div className="max-w-3xl">
          {showEyebrow ? (
            <div className="mb-4 flex items-center gap-3">
              {showEyebrowRule ? (
                <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
              ) : null}
              <p
                data-v3-field="eyebrow"
                className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            </div>
          ) : null}

          <h1
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line text-[clamp(2.1rem,4vw,3.4rem)] font-medium leading-[1.06] tracking-[-0.025em]"
          >
            {heading}
          </h1>

          {lastUpdated.trim() ? (
            <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[var(--v3-text-muted)]">
              {lastUpdatedLabel.trim() ? (
                <>
                  <span data-v3-field="lastUpdatedLabel">{lastUpdatedLabel}</span>
                  {": "}
                </>
              ) : null}
              <span data-v3-field="lastUpdated">{lastUpdated}</span>
            </p>
          ) : null}

          {reviewNote.trim() ? (
            <aside
              role="note"
              data-v3-field={readText(section.data, "reviewNote") ? "reviewNote" : undefined}
              className="mt-6 whitespace-pre-line border border-[var(--v3-border-strong)] bg-[var(--v3-surface)] px-5 py-4 text-sm leading-[1.6] text-[var(--v3-text-muted)]"
            >
              {reviewNote}
            </aside>
          ) : null}

          {intro.trim() ? (
            <p
              data-v3-field="intro"
              className="mt-8 border-t border-[var(--v3-border)] pt-7 text-base leading-[1.72] text-[var(--v3-text)] sm:text-lg whitespace-pre-line"
            >
              {intro}
            </p>
          ) : null}

          <div className="mt-10 divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]">
            {clauses.map((clause, idx) => {
              const clauseHeading =
                typeof clause.heading === "string" ? interpolateBrandTokens(clause.heading, doc.brand) : "";
              const clauseBody =
                typeof clause.body === "string" ? interpolateBrandTokens(clause.body, doc.brand) : "";

              return (
                <article
                  key={clause.id}
                  data-v3-item-id={clause.id}
                  className="py-7 sm:py-8"
                >
                  <h2
                    data-v3-field={`clauses[${idx}].heading`}
                    style={{ fontFamily: "var(--v3-font-display)" }}
                    className="whitespace-pre-line text-xl font-medium leading-snug tracking-[-0.01em] text-[var(--v3-text)]"
                  >
                    {clauseHeading}
                  </h2>
                  <p
                    data-v3-field={`clauses[${idx}].body`}
                    className="mt-3 text-sm leading-[1.75] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
                  >
                    {clauseBody}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
