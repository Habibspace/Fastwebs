// Schema- and pitchBindings-driven Pitch Mode panel for v3 websites.
// Styled to match the standard clean PitchPanel motive: flat form flow starting with
// Business Name + home-page headlines/highlights, followed by contact details and any
// additional page pitch bindings, without hardcoding template-specific content.

import React, { useMemo, useState } from "react";
import { Primitives_FormField } from "@/ui";
import {
  inspectV3PitchBindings,
  updateV3PitchBinding,
  type V3PitchFieldState,
  type WebsiteDocumentV3,
} from "../../v3";
import {
  BrandIdentityControl,
  BrandInputControl,
  BrandSocialControls,
  MultilineInputField,
} from "./V3BrandControls";
import type { V3Commit } from "./useV3Document";

interface V3PitchPanelProps {
  doc: WebsiteDocumentV3;
  commit: V3Commit;
  endTyping: () => void;
  activePageId: string;
  onSelectPage: (pageId: string) => void;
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
  const [preserveLineBreaks] = useState(() => field.value.includes("\n"));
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

  if (field.kind === "multiline" || preserveLineBreaks || field.value.includes("\n")) {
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

  // Authored Pitch order still determines the highlights. Keep the first
  // six visible so business/contact details never sit below a very long catalogue.
  const primaryFields = primaryGroup?.fields.slice(0, 6) ?? [];
  const additionalPrimary = primaryGroup?.fields.slice(6) ?? [];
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

      <BrandIdentityControl doc={doc} commit={commit} endTyping={endTyping} />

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
          {primaryFields.map((field) => (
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

      <BrandSocialControls doc={doc} commit={commit} endTyping={endTyping} />

      {primaryGroup && additionalPrimary.length > 0 ? (
        <details className="w-full rounded-lg border border-solid border-border-subtle p-2.5">
          <summary className="cursor-pointer text-web-small font-web-small font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            More {primaryGroup.pageTitle} fields ({additionalPrimary.length})
          </summary>
          <div className="mt-3 space-y-3">
            {additionalPrimary.map(field => (
              <BoundPitchControl key={field.key} field={field} doc={doc} commit={commit} endTyping={endTyping} />
            ))}
          </div>
        </details>
      ) : null}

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
