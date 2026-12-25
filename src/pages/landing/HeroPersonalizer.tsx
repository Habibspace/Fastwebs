// The landing page's business-name field. It personalizes the template previews below, so it is a form
// field, not a search box. Optional: leaving it empty changes nothing. The industry is chosen from the chips.
// A plus button at the right of the field opens the same box downward, to reveal five optional contact details
// (phone, email and three social profiles), one per row. They stay hidden until asked for, so the hero looks the
// same unless someone wants them. Its heading is set by the section that holds it (see LandingPage).

import React, { useId, useState } from "react";
import { FeatherBuilding2, FeatherMinus, FeatherPlus } from "@subframe/core";
import { BRAND_NAME_MAX, DETAIL_KEYS, DETAIL_MAX, type BrandDetails } from "@/site/personalize";

const PHONE = /^\+?[0-9][0-9\s().-]{2,28}$/;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

const FIELDS: { key: (typeof DETAIL_KEYS)[number]; label: string; placeholder: string; type: string }[] = [
  { key: "phone", label: "Phone", placeholder: "+1 555 123 4567", type: "tel" },
  { key: "facebook", label: "Facebook", placeholder: "facebook.com/yourbusiness", type: "text" },
  { key: "instagram", label: "Instagram", placeholder: "@yourbusiness", type: "text" },
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/yourname", type: "text" },
  { key: "email", label: "Email", placeholder: "hello@yourbusiness.com", type: "email" },
];

/** A problem with a value the person typed, or null. Only phone and email are checked; social fields take any handle or address. */
function detailProblem(key: (typeof DETAIL_KEYS)[number], value: string | undefined): string | null {
  const text = (value ?? "").trim();
  if (!text) return null;
  if (key === "phone" && !PHONE.test(text)) return "That doesn't look like a phone number.";
  if (key === "email" && !EMAIL.test(text)) return "That doesn't look like an email address.";
  return null;
}

export function HeroPersonalizer({
  name,
  onNameChange,
  details,
  onDetailChange,
}: {
  name: string;
  onNameChange: (name: string) => void;
  details: BrandDetails;
  onDetailChange: (key: (typeof DETAIL_KEYS)[number], value: string) => void;
}) {
  // Opened on its own when the address already carries a detail, so a shared link never hides what it shows.
  const [open, setOpen] = useState(() => DETAIL_KEYS.some((k) => (details[k] ?? "") !== ""));
  const detailsId = useId();
  return (
    <div className="flex w-full max-w-[480px] flex-col items-stretch gap-2">
    <div className="group flex w-full flex-col items-stretch overflow-hidden rounded-lg border border-solid border-border-strong bg-surface-page shadow-sm transition-colors hover:border-text-muted has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-focus-ring">
      <div className="flex h-12 w-full items-center gap-3 px-4">
        <FeatherBuilding2 className="h-4 w-4 flex-none text-text-muted" aria-hidden />
        <span className="sr-only">Business name</span>
        <input
          type="text"
          value={name}
          maxLength={BRAND_NAME_MAX}
          autoComplete="off"
          placeholder="Enter your business name"
          onChange={(e) => onNameChange(e.target.value)}
          className="min-w-0 flex-1 border-none bg-transparent p-0 text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted"
        />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          aria-label={open ? "Hide contact details" : "Add contact details"}
          title={open ? "Hide contact details" : "Add contact details"}
          onClick={() => setOpen((v) => !v)}
          className="flex h-8 w-8 flex-none items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {open ? <FeatherMinus className="h-4 w-4" aria-hidden /> : <FeatherPlus className="h-4 w-4" aria-hidden />}
        </button>
      </div>

      <div
        id={detailsId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-col border-t border-solid border-border-subtle">
            {FIELDS.map((f) => {
              const problem = detailProblem(f.key, details[f.key]);
              return (
                <div key={f.key} className="flex flex-col border-t border-solid border-border-subtle first:border-t-0">
                  <label className="flex h-11 w-full items-center gap-3 px-4">
                    <span className="w-20 flex-none text-web-small font-web-small text-text-secondary">{f.label}</span>
                    <input
                      type={f.type}
                      value={details[f.key] ?? ""}
                      maxLength={DETAIL_MAX}
                      autoComplete="off"
                      placeholder={f.placeholder}
                      aria-invalid={problem ? true : undefined}
                      onChange={(e) => onDetailChange(f.key, e.target.value)}
                      className="min-w-0 flex-1 border-none bg-transparent p-0 text-web-small font-web-small font-normal text-text-primary outline-none placeholder:font-normal placeholder:text-text-disabled dark:placeholder:text-text-muted/65"
                    />
                  </label>
                  {problem ? (
                    <span className="px-4 pb-2 pl-[calc(1rem+5rem+0.75rem)] text-web-small font-web-small text-error-700">{problem}</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
    <p className="px-2 text-center text-web-small font-web-small text-text-muted">
      Enter your brand name or any details you have to make all websites yours.
    </p>
    </div>
  );
}
