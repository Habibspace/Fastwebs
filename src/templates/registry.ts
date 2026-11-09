import React from "react";
import {
  Template_CarePulse,
  Template_Apex,
  Template_BuildCraft,
} from "@/ui";

export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  component: React.ComponentType<{ className?: string }>;
}

export const TEMPLATES: Record<string, TemplateDefinition> = {
  carepulse: {
    id: "carepulse",
    name: "CarePulse",
    category: "Healthcare",
    description: "A calm, modern clinic & healthcare practice site built around appointment requests.",
    component: Template_CarePulse,
  },
  apex: {
    id: "apex",
    name: "Apex",
    category: "Law & Professional",
    description: "An authoritative legal firm site with practice areas, case results, and consultation booking.",
    component: Template_Apex,
  },
  buildcraft: {
    id: "buildcraft",
    name: "BuildCraft",
    category: "Trades & Home Services",
    description: "A high-contrast construction & trades site with fast quote forms and service highlights.",
    component: Template_BuildCraft,
  },
};

export function getTemplate(id?: string): TemplateDefinition | undefined {
  if (!id) return undefined;
  return TEMPLATES[id.toLowerCase()];
}

export const TEMPLATE_LIST = Object.values(TEMPLATES);
