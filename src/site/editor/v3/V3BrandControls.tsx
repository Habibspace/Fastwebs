import React, { useEffect, useRef, useState } from "react";
import { Primitives_FormField } from "@/ui";
import {
  updateV3BrandField,
  type V3EditableBrandField,
  type WebsiteDocumentV3,
} from "../../v3";
import type { V3Commit } from "./useV3Document";

const BRAND_LIMITS: Record<V3EditableBrandField, number> = {
  name: 2000,
  phone: 200,
  email: 320,
  address: 2000,
  hours: 2000,
  instagram: 2000,
  linkedin: 2000,
  facebook: 2000,
};

const SOCIAL_FIELDS: { key: V3EditableBrandField; label: string; placeholder: string }[] = [
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/yourname" },
  { key: "instagram", label: "Instagram", placeholder: "@yourbusiness" },
  { key: "facebook", label: "Facebook", placeholder: "facebook.com/yourbusiness" },
];

export function MultilineInputField({
  label,
  value,
  placeholder,
  disabled,
  helpText,
  errorText,
  rows = 3,
  highlighted = false,
  inputRef,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  helpText?: string;
  errorText?: string;
  rows?: number;
  highlighted?: boolean;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  onChange: (next: string) => void;
  onBlur: () => void;
}) {
  const heightClass = rows <= 2 ? "h-20" : "h-24";
  const note = errorText || helpText;
  return (
    <div
      className={`flex w-full flex-col items-start gap-2 rounded-lg transition-shadow ${
        highlighted ? "ring-2 ring-focus-ring/50 ring-offset-2 ring-offset-surface-page" : ""
      }`}
    >
      <span className={`text-web-small font-web-small ${disabled ? "text-text-disabled" : "text-text-primary"}`}>
        {label}
      </span>
      <div
        className={`flex ${heightClass} w-full flex-none items-start rounded-lg border border-solid px-3 py-3 focus-within:border-2 focus-within:border-solid focus-within:border-focus-ring ${
          errorText
            ? "border-error-600 bg-surface-page"
            : disabled
              ? "border-border-subtle bg-action-disabled"
              : "border-border-strong bg-surface-page"
        }`}
      >
        <textarea
          ref={inputRef}
          aria-label={label}
          className="grow shrink-0 basis-0 self-stretch resize-none bg-transparent text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted disabled:text-text-disabled"
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
      </div>
      {note ? (
        <span
          role={errorText ? "alert" : undefined}
          className={`text-web-caption font-web-caption ${errorText ? "text-error-700" : "text-text-muted"}`}
        >
          {note}
        </span>
      ) : null}
    </div>
  );
}

export function BrandInputControl({
  fieldKey,
  label,
  placeholder,
  type = "text",
  multiline = false,
  highlighted = false,
  focusWhenHighlighted = false,
  helpText,
  doc,
  commit,
  endTyping,
}: {
  fieldKey: V3EditableBrandField;
  label: string;
  placeholder: string;
  type?: "text" | "tel" | "email";
  multiline?: boolean;
  highlighted?: boolean;
  focusWhenHighlighted?: boolean;
  helpText?: string;
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
}) {
  const storedValue = doc.brand[fieldKey] ?? "";
  const [draft, setDraft] = useState(storedValue);
  const [seen, setSeen] = useState(storedValue);
  const [errorText, setErrorText] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (storedValue !== seen) {
    setSeen(storedValue);
    setDraft(storedValue);
    setErrorText("");
  }

  useEffect(() => {
    if (!highlighted) return;
    const el = multiline ? textareaRef.current : inputRef.current;
    if (!el) return;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (focusWhenHighlighted) {
      el.focus({ preventScroll: true });
    }
  }, [highlighted, focusWhenHighlighted, multiline]);

  const handleChange = (nextValue: string) => {
    setDraft(nextValue);
    if (!multiline && /[\r\n]/.test(nextValue)) {
      setErrorText("This field must stay on a single line.");
      return;
    }
    if (nextValue.length > BRAND_LIMITS[fieldKey]) {
      setErrorText(`Keep within ${BRAND_LIMITS[fieldKey].toLocaleString()} characters.`);
      return;
    }
    const normalized = multiline ? nextValue.replace(/\r\n?/g, "\n") : nextValue;
    const result = updateV3BrandField(doc, fieldKey, normalized);
    if (!result.ok) {
      setErrorText(result.reason);
      return;
    }
    setErrorText("");
    commit((currentDoc) => {
      const applied = updateV3BrandField(currentDoc, fieldKey, normalized);
      return applied.ok ? applied.doc : currentDoc;
    }, `v3brand:${fieldKey}`);
  };

  if (multiline) {
    return (
      <MultilineInputField
        label={label}
        value={draft}
        placeholder={placeholder}
        helpText={helpText}
        errorText={errorText}
        rows={2}
        highlighted={highlighted}
        inputRef={textareaRef}
        onChange={handleChange}
        onBlur={endTyping}
      />
    );
  }

  return (
    <div
      className={`w-full rounded-lg transition-shadow ${
        highlighted ? "ring-2 ring-focus-ring/50 ring-offset-2 ring-offset-surface-page" : ""
      }`}
    >
      <Primitives_FormField
        label={label}
        error={Boolean(errorText)}
        helpText={errorText || helpText || ""}
      >
        <Primitives_FormField.Input
          ref={inputRef}
          type={type}
          placeholder={placeholder}
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={endTyping}
        />
      </Primitives_FormField>
    </div>
  );
}

export function BrandSocialControls({
  doc,
  commit,
  endTyping,
}: {
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
}) {
  return (
    <>
      {SOCIAL_FIELDS.map((f) => (
        <BrandInputControl
          key={f.key}
          fieldKey={f.key}
          label={f.label}
          placeholder={f.placeholder}
          doc={doc}
          commit={commit}
          endTyping={endTyping}
        />
      ))}
    </>
  );
}
