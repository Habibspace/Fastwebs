// Pitch Mode: the fields a freelancer personalizes before sending a proposal.
// Each field is bound by the template to a canonical section (or is a brand field). When a
// binding cannot be resolved on this website, the field is shown disabled with the reason,
// instead of silently accepting input it cannot store.

import React from "react";
import { Primitives_FormField } from "@/ui";
import { getPitchState, setBrandDetail, setPitch } from "../document";
import type { PitchField, SiteDocument, SocialKey } from "../types";
import type { Commit } from "./types";
import { getSiteTemplate } from "../template";

const SOCIAL_FIELDS: { key: SocialKey; label: string; placeholder: string }[] = [
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/yourname" },
  { key: "instagram", label: "Instagram", placeholder: "@yourbusiness" },
  { key: "facebook", label: "Facebook", placeholder: "facebook.com/yourbusiness" },
];

interface PitchPanelProps {
  doc: SiteDocument;
  commit: Commit;
}

type Change = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

export function PitchPanel({ doc, commit }: PitchPanelProps) {
  const state = (f: PitchField) => getPitchState(doc, f);
  const value = (f: PitchField) => {
    const s = state(f);
    return s.bound ? s.value : "";
  };
  const reasonFor = (f: PitchField) => {
    const s = state(f);
    return s.bound ? "" : s.reason;
  };
  const set = (f: PitchField) => (e: Change) => commit((d) => setPitch(d, f, e.target.value), `pitch:${f}`);
  // A template can name its service fields (e.g. "Signature dish 1"); otherwise the generic wording stays.
  const named = getSiteTemplate(doc.templateId).pitchLabels ?? {};
  return (
    <>
      <Primitives_FormField label="Business / Practice Name" helpText="">
        <Primitives_FormField.Input
          placeholder="e.g. Your business name"
          value={value("businessName")}
          onChange={set("businessName")}
        />
      </Primitives_FormField>

      {/* HERO HEADLINE - live editable, updates the preview immediately */}
      <Primitives_FormField
        label="Headline"
        helpText={reasonFor("headline") || "Changes appear immediately in the live preview on the right"}
      >
        <Primitives_FormField.Input
          placeholder="e.g. Your main headline"
          value={value("headline")}
          onChange={set("headline")}
          disabled={!state("headline").bound}
        />
      </Primitives_FormField>

      <Primitives_FormField label="Eyebrow / Sub-tagline" helpText={reasonFor("eyebrow")}>
        <Primitives_FormField.Input
          placeholder="e.g. A short tagline"
          value={value("eyebrow")}
          onChange={set("eyebrow")}
          disabled={!state("eyebrow").bound}
        />
      </Primitives_FormField>

      <div className="flex w-full flex-col items-start gap-2">
        <span className="text-web-small font-web-small text-text-primary">Hero Description</span>
        <div className="flex h-24 w-full flex-none items-start rounded-lg border border-solid border-border-strong bg-surface-page px-3 py-3 focus-within:border-2 focus-within:border-solid focus-within:border-focus-ring">
          <textarea
            aria-label="Hero Description"
            className="grow shrink-0 basis-0 self-stretch text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted resize-none bg-transparent disabled:text-text-muted"
            placeholder="Brief summary of your business..."
            value={value("heroDescription")}
            onChange={set("heroDescription")}
            disabled={!state("heroDescription").bound}
          />
        </div>
        {reasonFor("heroDescription") ? (
          <span className="text-web-caption font-web-caption text-text-muted">{reasonFor("heroDescription")}</span>
        ) : null}
      </div>

      <span className="text-web-small font-web-small font-medium text-text-primary pt-2">
        Featured Services
      </span>
      <Primitives_FormField label={named.service1 ?? "Service 1"} helpText={reasonFor("service1")}>
        <Primitives_FormField.Input
          placeholder="Service 1 (e.g. first service)"
          value={value("service1")}
          onChange={set("service1")}
          disabled={!state("service1").bound}
        />
      </Primitives_FormField>
      <Primitives_FormField label={named.service2 ?? "Service 2"} helpText={reasonFor("service2")}>
        <Primitives_FormField.Input
          placeholder="Service 2 (e.g. second service)"
          value={value("service2")}
          onChange={set("service2")}
          disabled={!state("service2").bound}
        />
      </Primitives_FormField>
      <Primitives_FormField label={named.service3 ?? "Service 3"} helpText={reasonFor("service3")}>
        <Primitives_FormField.Input
          placeholder="Service 3 (e.g. third service)"
          value={value("service3")}
          onChange={set("service3")}
          disabled={!state("service3").bound}
        />
      </Primitives_FormField>

      <Primitives_FormField label="Contact Phone" helpText="">
        <Primitives_FormField.Input
          type="tel"
          placeholder="555-0123"
          value={value("phone")}
          onChange={set("phone")}
        />
      </Primitives_FormField>

      <Primitives_FormField label="Contact Email" helpText="">
        <Primitives_FormField.Input
          type="email"
          placeholder="hello@yourbusiness.com"
          value={doc.brand.email}
          onChange={(e: Change) => commit((d) => setBrandDetail(d, "email", e.target.value), "brand:email")}
        />
      </Primitives_FormField>

      {SOCIAL_FIELDS.map((f) => (
        <Primitives_FormField key={f.key} label={f.label} helpText="">
          <Primitives_FormField.Input
            placeholder={f.placeholder}
            value={doc.brand[f.key] ?? ""}
            onChange={(e: Change) => commit((d) => setBrandDetail(d, f.key, e.target.value), `brand:${f.key}`)}
          />
        </Primitives_FormField>
      ))}
    </>
  );
}
