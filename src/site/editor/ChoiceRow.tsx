import React from "react";

/** A row of mutually exclusive choices (tone, spacing, typeface). */
export function ChoiceRow<T extends string>({
  label,
  value,
  choices,
  onPick,
}: {
  label: string;
  value: T;
  choices: { id: T; label: string; description?: string }[];
  onPick: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full flex-col gap-1">
      <span className="text-[12px] leading-4 font-medium text-text-secondary">{label}</span>
      <div className="flex w-full flex-wrap gap-1">
        {choices.map((c) => (
          <button
            key={c.id}
            type="button"
            title={c.description}
            aria-pressed={value === c.id}
            onClick={() => onPick(c.id)}
            className={`rounded-md border border-solid px-2.5 py-1 text-web-small ${
              value === c.id
                ? "border-focus-ring bg-surface-page font-medium text-text-primary"
                : "border-border-subtle bg-surface-page text-text-muted hover:text-text-primary"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

