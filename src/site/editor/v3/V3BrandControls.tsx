import React, { useEffect, useRef, useState } from "react";
import { Primitives_FormField } from "@/ui";
import {
  LOGO_MODES_V3,
  updateV3BrandField,
  updateV3BrandIdentity,
  type LogoModeV3,
  type V3EditableBrandField,
  type WebsiteDocumentV3,
} from "../../v3";
import { ImageDropZone } from "../ImageDropZone";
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

const LOGO_MODE_LABELS: Record<LogoModeV3, string> = {
  text: "Text",
  image: "Logo",
  both: "Both",
};

export function BrandIdentityControl({
  doc,
  commit,
  endTyping,
  highlighted = false,
}: {
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
  highlighted?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const storedUrl = doc.brand.logo?.url ?? "";
  const storedAlt = doc.brand.logo?.alt ?? "";
  const hasLogo = Boolean(storedUrl.trim());
  const currentMode: LogoModeV3 = doc.brand.logoMode ?? (hasLogo ? "both" : "text");

  const [urlDraft, setUrlDraft] = useState(storedUrl);
  const [seenUrl, setSeenUrl] = useState(storedUrl);
  const [urlError, setUrlError] = useState("");

  const [altDraft, setAltDraft] = useState(storedAlt);
  const [seenAlt, setSeenAlt] = useState(storedAlt);
  const [altError, setAltError] = useState("");

  if (storedUrl !== seenUrl) {
    setSeenUrl(storedUrl);
    setUrlDraft(storedUrl);
    setUrlError("");
  }

  if (storedAlt !== seenAlt) {
    setSeenAlt(storedAlt);
    setAltDraft(storedAlt);
    setAltError("");
  }

  useEffect(() => {
    if (!highlighted) return;
    containerRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlighted]);

  const handleSelectUploadedLogo = (mediaUrl: string, suggestedAlt: string) => {
    setUrlError("");
    setAltError("");
    commit((current) => {
      const nextAlt = current.brand.logo?.alt?.trim() || suggestedAlt || `${current.brand.name} logo`;
      const nextMode: LogoModeV3 =
        current.brand.logoMode && current.brand.logoMode !== "text"
          ? current.brand.logoMode
          : "both";
      const applied = updateV3BrandIdentity(current, {
        logo: { url: mediaUrl, alt: nextAlt },
        logoMode: nextMode,
      });
      return applied.ok ? applied.doc : current;
    }, null);
  };

  const handleClearLogo = () => {
    setUrlError("");
    setAltError("");
    commit((current) => {
      const applied = updateV3BrandIdentity(current, {
        logo: undefined,
        logoMode: "text",
      });
      return applied.ok ? applied.doc : current;
    }, null);
  };

  const handleUrlChange = (nextUrl: string) => {
    setUrlDraft(nextUrl);
    const trimmed = nextUrl.trim();
    if (!trimmed) {
      setUrlError("");
      commit((current) => {
        const applied = updateV3BrandIdentity(current, {
          logo: undefined,
          logoMode: "text",
        });
        return applied.ok ? applied.doc : current;
      }, "v3brand:logo:url");
      return;
    }

    const nextAlt = altDraft || `${doc.brand.name} logo`;
    const nextMode: LogoModeV3 = currentMode === "text" ? "both" : currentMode;
    const check = updateV3BrandIdentity(doc, {
      logo: { url: trimmed, alt: nextAlt },
      logoMode: nextMode,
    });
    if (!check.ok) {
      setUrlError(check.reason);
      return;
    }
    setUrlError("");
    commit((current) => {
      const alt = current.brand.logo?.alt ?? nextAlt;
      const mode: LogoModeV3 =
        current.brand.logoMode && current.brand.logoMode !== "text"
          ? current.brand.logoMode
          : "both";
      const applied = updateV3BrandIdentity(current, {
        logo: { url: trimmed, alt },
        logoMode: mode,
      });
      return applied.ok ? applied.doc : current;
    }, "v3brand:logo:url");
  };

  const handleAltChange = (nextAlt: string) => {
    setAltDraft(nextAlt);
    if (!hasLogo) return;
    const check = updateV3BrandIdentity(doc, {
      logo: { url: storedUrl, alt: nextAlt },
    });
    if (!check.ok) {
      setAltError(check.reason);
      return;
    }
    setAltError("");
    commit((current) => {
      if (!current.brand.logo?.url) return current;
      const applied = updateV3BrandIdentity(current, {
        logo: { ...current.brand.logo, alt: nextAlt },
      });
      return applied.ok ? applied.doc : current;
    }, "v3brand:logo:alt");
  };

  const handleModePick = (mode: LogoModeV3) => {
    if (!hasLogo && mode !== "text") return;
    commit((current) => {
      const applied = updateV3BrandIdentity(current, { logoMode: mode });
      return applied.ok ? applied.doc : current;
    }, null);
  };

  return (
    <div
      ref={containerRef}
      className={`flex w-full flex-col gap-2.5 rounded-lg transition-shadow ${
        highlighted ? "ring-2 ring-focus-ring/50 ring-offset-2 ring-offset-surface-page" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-web-small font-web-small text-text-primary">Business Logo</span>
        {hasLogo ? (
          <button
            type="button"
            onClick={handleClearLogo}
            className="text-[11px] font-medium text-text-muted transition-colors hover:text-text-primary"
          >
            Remove logo
          </button>
        ) : null}
      </div>

      <ImageDropZone
        websiteId={doc.websiteId}
        currentUrl={storedUrl}
        fieldLabel="Business logo"
        appearance="editor"
        allowClear={hasLogo}
        onSelectImage={handleSelectUploadedLogo}
        onClear={handleClearLogo}
      />

      {!storedUrl.startsWith("storage://") && !storedUrl.startsWith("data:") ? (
        <Primitives_FormField
          label="Logo image URL"
          error={Boolean(urlError)}
          helpText={urlError || ""}
        >
          <Primitives_FormField.Input
            type="url"
            placeholder="https://example.com/logo.png or /assets/..."
            value={urlDraft}
            onChange={(e) => handleUrlChange(e.target.value)}
            onBlur={endTyping}
          />
        </Primitives_FormField>
      ) : null}

      {hasLogo ? (
        <Primitives_FormField
          label="Logo alt text"
          error={Boolean(altError)}
          helpText={altError || ""}
        >
          <Primitives_FormField.Input
            type="text"
            placeholder={`${doc.brand.name} logo`}
            value={altDraft}
            onChange={(e) => handleAltChange(e.target.value)}
            onBlur={endTyping}
          />
        </Primitives_FormField>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-text-muted">Logo display</span>
        <div
          role="group"
          aria-label="Logo display mode"
          className="grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1"
        >
          {LOGO_MODES_V3.map((mode) => {
            const active = currentMode === mode;
            const disabled = !hasLogo && mode !== "text";
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => handleModePick(mode)}
                className={`rounded-md py-1.5 text-[12px] leading-4 transition-all whitespace-nowrap ${
                  active
                    ? "bg-surface-page font-medium text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "font-normal text-text-muted hover:text-text-primary"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {LOGO_MODE_LABELS[mode]}
              </button>
            );
          })}
        </div>
        {!hasLogo ? (
          <span className="text-[11px] leading-4 text-text-muted">
            Upload a logo to show an emblem alongside or instead of your business name.
          </span>
        ) : null}
      </div>
    </div>
  );
}
