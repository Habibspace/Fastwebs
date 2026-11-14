// Pitch Mode: the fields a freelancer personalizes before sending a proposal.
// Every field is a Pitch tag from the registry or a brand field.

import React from "react";
import { Primitives_FormField } from "@/ui";
import { getPitch, setPitch } from "../document";
import type { PitchField, SiteDocument } from "../types";
import type { Commit } from "./types";

interface PitchPanelProps {
  doc: SiteDocument;
  commit: Commit;
}

export function PitchPanel({ doc, commit }: PitchPanelProps) {
  const field = (f: PitchField) => getPitch(doc, f);
  const set = (f: PitchField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    commit((d) => setPitch(d, f, e.target.value), `pitch:${f}`);

  return (
    <>
      <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
        Sector-Specific Form
      </span>

      <Primitives_FormField label="Business / Practice Name" helpText="">
        <Primitives_FormField.Input
          placeholder="e.g. Smith Dental"
          value={field("businessName")}
          onChange={set("businessName")}
        />
      </Primitives_FormField>

      {/* HERO HEADLINE - live editable, updates the preview immediately */}
      <Primitives_FormField
        label="Headline"
        helpText="Changes appear immediately in the live preview on the right"
      >
        <Primitives_FormField.Input
          placeholder="e.g. Gentle Care for Your Family"
          value={field("headline")}
          onChange={set("headline")}
        />
      </Primitives_FormField>

      <Primitives_FormField label="Eyebrow / Sub-tagline" helpText="">
        <Primitives_FormField.Input
          placeholder="e.g. Accepting new patients"
          value={field("eyebrow")}
          onChange={set("eyebrow")}
        />
      </Primitives_FormField>

      <div className="flex w-full flex-col items-start gap-2">
        <span className="text-web-small font-web-small text-text-primary">Hero Description</span>
        <div className="flex h-24 w-full flex-none items-start rounded-lg border border-solid border-border-strong bg-surface-page px-3 py-3 focus-within:border-2 focus-within:border-solid focus-within:border-focus-ring">
          <textarea
            className="grow shrink-0 basis-0 self-stretch text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted resize-none bg-transparent"
            placeholder="Brief summary of services..."
            value={field("heroDescription")}
            onChange={set("heroDescription")}
          />
        </div>
      </div>

      <span className="text-web-small font-web-small font-medium text-text-primary pt-2">
        Featured Services
      </span>
      <Primitives_FormField label="Service 1" helpText="">
        <Primitives_FormField.Input
          placeholder="Service 1 (e.g. Cleaning)"
          value={field("service1")}
          onChange={set("service1")}
        />
      </Primitives_FormField>
      <Primitives_FormField label="Service 2" helpText="">
        <Primitives_FormField.Input
          placeholder="Service 2 (e.g. Whitening)"
          value={field("service2")}
          onChange={set("service2")}
        />
      </Primitives_FormField>
      <Primitives_FormField label="Service 3" helpText="">
        <Primitives_FormField.Input
          placeholder="Service 3 (e.g. Implants)"
          value={field("service3")}
          onChange={set("service3")}
        />
      </Primitives_FormField>

      <Primitives_FormField label="Contact Phone" helpText="">
        <Primitives_FormField.Input
          type="tel"
          placeholder="555-0123"
          value={field("phone")}
          onChange={set("phone")}
        />
      </Primitives_FormField>
    </>
  );
}
