// Schema- and pitchBindings-driven Pitch Mode panel for v3 websites.
// Styled to match the standard clean PitchPanel motive: flat form flow starting with
// Business Name + home-page headlines/highlights, followed by contact details and any
// additional page pitch bindings, without hardcoding template-specific content.

import React, { useMemo, useState } from "react";
import { Primitives_FormField } from "@/ui";
import {
  inspectV3PitchBindings,
  updateV3BrandField,
  updateV3PitchBinding,
  type V3EditableBrandField,
  type V3PitchFieldState,
  type WebsiteDocumentV3,
} from "../../v3";
import type { V3Commit } from "./useV3Document";

interface V3PitchPanelProps {
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
  activePageId: string;
  onSelectPage: (pageId: string) => void;
}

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

function MultilineInputField({
  label,
  value,
  placeholder,
  disabled,
  helpText,
  errorText,
  rows = 3,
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
  onChange: (next: string) => void;
  onBlur: () => void;
}) {
  const heightClass = rows <= 2 ? "h-20" : "h-24";
  const note = errorText || helpText;
  return (
    <div className="flex w-full flex-col items-start gap-2">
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
          aria-label={label}
          className="grow shrink-0 basis-0 self-stretch text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted resize-none bg-transparent disabled:text-text-disabled"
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

function BoundPitchControl({
  field,
  doc,
  commit,
  endTyping,
}: {
  field: V3PitchFieldState;
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
}) {
  const [draft, setDraft] = useState(field.value);
  const [seen, setSeen] = useState(field.value);
  const [errorText, setErrorText] = useState<string>("");

  if (field.value !== seen) {
    setSeen(field.value);
    setDraft(field.value);
    setErrorText("");
  }

  const handleChange = (nextValue: string) => {
    setDraft(nextValue);
    if (field.status !== "bound") return;

    const result = updateV3PitchBinding(doc, field.key, nextValue);
    if (!result.ok) {
      setErrorText(result.reason);
      return;
    }
    setErrorText("");
    commit((currentDoc) => {
      const applied = updateV3PitchBinding(currentDoc, field.key, nextValue);
      return applied.ok ? applied.doc : currentDoc;
    }, `v3pitch:${field.key}`);
  };

  if (field.status === "invalid") {
    if (field.kind === "multiline") {
      return (
        <MultilineInputField
          label={field.label}
          value=""
          disabled
          helpText={field.reason}
          onChange={() => {}}
          onBlur={endTyping}
        />
      );
    }
    return (
      <Primitives_FormField label={field.label} disabled helpText={field.reason}>
        <Primitives_FormField.Input value="" disabled onChange={() => {}} />
      </Primitives_FormField>
    );
  }

  if (field.kind === "multiline") {
    return (
      <MultilineInputField
        label={field.label}
        value={draft}
        errorText={errorText}
        placeholder={`Enter ${field.label.toLowerCase()}...`}
        onChange={handleChange}
        onBlur={endTyping}
      />
    );
  }

  return (
    <Primitives_FormField
      label={field.label}
      error={Boolean(errorText)}
      helpText={errorText}
    >
      <Primitives_FormField.Input
        placeholder={`Enter ${field.label.toLowerCase()}...`}
        value={draft}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={endTyping}
      />
    </Primitives_FormField>
  );
}

function BrandInputControl({
  fieldKey,
  label,
  placeholder,
  type = "text",
  multiline = false,
  doc,
  commit,
  endTyping,
}: {
  fieldKey: V3EditableBrandField;
  label: string;
  placeholder: string;
  type?: "text" | "tel" | "email";
  multiline?: boolean;
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
}) {
  const storedValue = doc.brand[fieldKey] ?? "";
  const [draft, setDraft] = useState(storedValue);
  const [seen, setSeen] = useState(storedValue);
  const [errorText, setErrorText] = useState("");

  if (storedValue !== seen) {
    setSeen(storedValue);
    setDraft(storedValue);
    setErrorText("");
  }

  const handleChange = (nextValue: string) => {
    setDraft(nextValue);
    if (nextValue.length > BRAND_LIMITS[fieldKey]) {
      setErrorText(`Keep within ${BRAND_LIMITS[fieldKey].toLocaleString()} characters.`);
      return;
    }
    const result = updateV3BrandField(doc, fieldKey, nextValue);
    if (!result.ok) {
      setErrorText(result.reason);
      return;
    }
    setErrorText("");
    commit((currentDoc) => {
      const applied = updateV3BrandField(currentDoc, fieldKey, nextValue);
      return applied.ok ? applied.doc : currentDoc;
    }, `v3brand:${fieldKey}`);
  };

  if (multiline) {
    return (
      <MultilineInputField
        label={label}
        value={draft}
        placeholder={placeholder}
        errorText={errorText}
        rows={2}
        onChange={handleChange}
        onBlur={endTyping}
      />
    );
  }

  return (
    <Primitives_FormField
      label={label}
      error={Boolean(errorText)}
      helpText={errorText || ""}
    >
      <Primitives_FormField.Input
        type={type}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={endTyping}
      />
    </Primitives_FormField>
  );
}

export function V3PitchPanel({
  doc,
  commit,
  endTyping,
  activePageId,
  onSelectPage,
}: V3PitchPanelProps) {
  const boundFields = useMemo(() => inspectV3PitchBindings(doc), [doc]);

  const { primaryGroup, extraGroups } = useMemo(() => {
    const groups: {
      pageId: string;
      pageTitle: string;
      fields: V3PitchFieldState[];
    }[] = [];

    for (const field of boundFields) {
      const existing = groups.find((g) => g.pageId === field.pageId);
      if (existing) {
        existing.fields.push(field);
      } else {
        groups.push({
          pageId: field.pageId,
          pageTitle: field.pageTitle,
          fields: [field],
        });
      }
    }

    const homeIdx = groups.findIndex((g) => g.pageId === doc.homePageId);
    const primary = homeIdx >= 0 ? groups[homeIdx] : groups[0] ?? null;
    const extras = groups.filter((g) => g !== primary);
    return { primaryGroup: primary, extraGroups: extras };
  }, [boundFields, doc.homePageId]);

  const canShowPrimaryPage =
    primaryGroup !== null &&
    primaryGroup.pageId !== activePageId &&
    doc.pages.some((p) => p.id === primaryGroup.pageId);

  return (
    <>
      <BrandInputControl
        fieldKey="name"
        label="Business / Practice Name"
        placeholder="e.g. Your business name"
        doc={doc}
        commit={commit}
        endTyping={endTyping}
      />

      {primaryGroup ? (
        <>
          {canShowPrimaryPage ? (
            <div className="flex w-full items-center justify-between gap-2 pt-1">
              <span className="text-web-small font-web-small font-medium text-text-primary">
                {primaryGroup.pageTitle}
              </span>
              <button
                type="button"
                onClick={() => onSelectPage(primaryGroup.pageId)}
                className="text-web-caption font-web-caption font-medium text-brand-600 hover:underline"
              >
                Show page
              </button>
            </div>
          ) : null}
          {primaryGroup.fields.map((field) => (
            <BoundPitchControl
              key={field.key}
              field={field}
              doc={doc}
              commit={commit}
              endTyping={endTyping}
            />
          ))}
        </>
      ) : null}

      <span className="text-web-small font-web-small font-medium text-text-primary pt-2">
        Contact &amp; Social
      </span>

      <BrandInputControl
        fieldKey="phone"
        label="Contact Phone"
        placeholder="555-0123"
        type="tel"
        doc={doc}
        commit={commit}
        endTyping={endTyping}
      />
      <BrandInputControl
        fieldKey="email"
        label="Contact Email"
        placeholder="hello@yourbusiness.com"
        type="email"
        doc={doc}
        commit={commit}
        endTyping={endTyping}
      />
      <BrandInputControl
        fieldKey="address"
        label="Address"
        placeholder="Street address, city, postal code"
        multiline
        doc={doc}
        commit={commit}
        endTyping={endTyping}
      />
      <BrandInputControl
        fieldKey="hours"
        label="Hours"
        placeholder="Monday – Friday · 9:00 AM – 6:00 PM"
        multiline
        doc={doc}
        commit={commit}
        endTyping={endTyping}
      />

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

      {extraGroups.map((group) => {
        const isCurrentPage = group.pageId === activePageId;
        const canNavigate = doc.pages.some((p) => p.id === group.pageId);
        return (
          <React.Fragment key={group.pageId}>
            <div className="flex w-full items-center justify-between gap-2 pt-2">
              <span className="text-web-small font-web-small font-medium text-text-primary">
                {group.pageTitle}
              </span>
              {canNavigate && !isCurrentPage ? (
                <button
                  type="button"
                  onClick={() => onSelectPage(group.pageId)}
                  className="text-web-caption font-web-caption font-medium text-brand-600 hover:underline"
                >
                  Show page
                </button>
              ) : null}
            </div>

            {group.fields.map((field) => (
              <BoundPitchControl
                key={field.key}
                field={field}
                doc={doc}
                commit={commit}
                endTyping={endTyping}
              />
            ))}
          </React.Fragment>
        );
      })}
    </>
  );
}
