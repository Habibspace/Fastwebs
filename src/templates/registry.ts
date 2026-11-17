import type { TemplateId } from "@/site/types";

// Marketplace catalogue: METADATA ONLY (name, category, description, sector label).
//
// Website content and composition live in the shared site documents:
//   src/site/defaults.ts  (buildDocument)  -> sections, copy, variants
//   src/site/render.tsx   (SiteRenderer)   -> rendering
//   src/site/themes.ts                     -> tone scope classes
//   src/site/TemplatePreview.tsx           -> viewer / thumbnail previews
//
export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  category: string;
  sectorLabel: string;
  description: string;
}

export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  smithdental: {
    id: "smithdental",
    name: "Smith Dental",
    category: "Healthcare",
    sectorLabel: "DENTAL",
    description: "A dark, editorial dental practice site with services, team, patient stories and visit details.",
  },
};

export function getTemplate(id?: string): TemplateDefinition | undefined {
  if (!id) return undefined;
  return (TEMPLATES as Record<string, TemplateDefinition>)[id.toLowerCase()];
}

export const TEMPLATE_LIST = Object.values(TEMPLATES);
