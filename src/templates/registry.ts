import { createElement } from "react";
import type React from "react";
import {
  Template_CarePulse,
  Template_Apex,
  Template_BuildCraft,
} from "@/ui";
import { SiteRenderer } from "@/site/render";
import { buildDocument } from "@/site/defaults";

// Industry template catalogue for the template viewer and editor pills.
// Copy and editable content for these templates live in src/site/defaults.ts.
export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  sectorLabel: string;
  description: string;
  component: React.ComponentType<{ className?: string }>;
  /** Tone scope classes the editor preview applies (see .theme-dark in index.css). */
  themeClass?: string;
}

const smithDentalDocument = buildDocument("smithdental");
const SmithDentalPreview = ({ className }: { className?: string }) => (
  createElement(SiteRenderer, { doc: smithDentalDocument, className })
);

export const TEMPLATES: Record<string, TemplateDefinition> = {
  carepulse: {
    id: "carepulse",
    name: "CarePulse",
    category: "Healthcare",
    sectorLabel: "MEDICAL",
    description: "A calm, modern clinic & healthcare practice site built around appointment requests.",
    component: Template_CarePulse,
  },
  apex: {
    id: "apex",
    name: "Apex",
    category: "Law & Professional",
    sectorLabel: "LEGAL",
    description: "An authoritative legal firm site with practice areas, case results, and consultation booking.",
    component: Template_Apex,
  },
  buildcraft: {
    id: "buildcraft",
    name: "BuildCraft",
    category: "Trades & Home Services",
    sectorLabel: "TRADES",
    description: "A high-contrast construction & trades site with fast quote forms and service highlights.",
    component: Template_BuildCraft,
  },
  smithdental: {
    id: "smithdental",
    name: "Smith Dental",
    category: "Healthcare",
    sectorLabel: "DENTAL",
    description: "A dark, editorial dental practice site with services, team, patient stories and visit details.",
    component: SmithDentalPreview,
    themeClass: "theme-dark font-display-serif",
  },
};

export function getTemplate(id?: string): TemplateDefinition | undefined {
  if (!id) return undefined;
  return TEMPLATES[id.toLowerCase()];
}

export const TEMPLATE_LIST = Object.values(TEMPLATES);
