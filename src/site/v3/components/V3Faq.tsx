// Client-facing v3 FAQ Accordion component (core.faq/accordion).
// Clean editorial hairline disclosures with accessible aria-expanded state and keyboard focus.

import { useState } from "react";
import { optionalDisplayText, serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3 } from "../types";

function readFaqItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry) && typeof (entry as { id?: unknown }).id === "string",
  );
}

export function V3Faq({ section, context }: V3SectionRenderProps) {
  const { doc } = context;
  const eyebrow = interpolateBrandTokens(
    optionalDisplayText(section.data.eyebrow, "Information"),
    doc.brand,
  );
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showItemNumbers = section.options?.showItemNumbers !== false;
  const rawHeading = typeof section.data.heading === "string" ? section.data.heading : "";
  const heading = interpolateBrandTokens(rawHeading, doc.brand);
  const items = readFaqItems(section.data.items);
  const [openId, setOpenId] = useState<string | null>(() => items[0]?.id ?? null);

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
      <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12">
        <div className="lg:col-span-4">
          {showEyebrow ? (
            <div className="mb-3 flex items-center gap-3">
              {showEyebrowRule ? (
                <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-6 bg-[var(--v3-accent)]" aria-hidden="true" />
              ) : null}
              <span
                data-v3-field="eyebrow"
                className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </span>
            </div>
          ) : null}
          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.12] tracking-[-0.02em]"
          >
            {heading}
          </h2>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]">
            {items.map((item, idx) => {
              const isOpen = openId === item.id;
              const panelId = `${section.id}-${item.id}-panel`;
              const indexText = interpolateBrandTokens(
                serviceIndexLabel(item.indexLabel, idx),
                doc.brand,
              );
              const question =
                typeof item.question === "string" ? interpolateBrandTokens(item.question, doc.brand) : "";
              const answer =
                typeof item.answer === "string" ? interpolateBrandTokens(item.answer, doc.brand) : "";

              return (
                <div key={item.id} data-v3-item-id={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="flex min-h-[60px] w-full items-center justify-between gap-6 py-5 text-left transition-colors hover:text-[var(--v3-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]"
                  >
                    <span className="flex items-baseline gap-4 pr-4">
                      {showItemNumbers && indexText.trim() ? (
                        <span
                          data-v3-field={`items[${idx}].indexLabel`}
                          className="tabular-nums text-xs font-medium tracking-[0.12em] text-[var(--v3-text-muted)]"
                        >
                          {indexText}
                        </span>
                      ) : null}
                      <span
                        data-v3-field={`items[${idx}].question`}
                        style={{ fontFamily: "var(--v3-font-display)" }}
                        className="text-lg font-medium leading-snug text-[var(--v3-text)] sm:text-xl"
                      >
                        {question}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 shrink-0 items-center justify-center text-[var(--v3-text-muted)]"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <path d="M5 12h14" />
                        {!isOpen ? <path d="M12 5v14" /> : null}
                      </svg>
                    </span>
                  </button>

                  {isOpen ? (
                    <div
                      id={panelId}
                      data-v3-field={`items[${idx}].answer`}
                      className="pb-6 pl-8 whitespace-pre-line text-sm leading-[1.72] text-[var(--v3-text-muted)] sm:text-base"
                    >
                      {answer}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
