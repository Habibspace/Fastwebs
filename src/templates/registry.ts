// Marketplace catalogue: built from the registered site templates (see src/templates/index.ts).
// The catalogue reads metadata only (name, category, description, sector label). Content and
// rendering live with each template and the shared site engine:
//   src/templates/<id>/       -> content, pages, pitch bindings, navigation
//   src/site/                 -> rendering, document operations, themes
//   src/site/TemplatePreview.tsx -> viewer / thumbnail previews

import "./index";
import { listSiteTemplates } from "@/site/template";
import type { TemplateMeta } from "@/site/template";
import type { TemplateId } from "@/site/types";

export type TemplateDefinition = TemplateMeta;

export const TEMPLATE_LIST: TemplateDefinition[] = listSiteTemplates().map((t) => t.meta);

export const TEMPLATES = Object.fromEntries(TEMPLATE_LIST.map((t) => [t.id, t])) as Record<TemplateId, TemplateDefinition>;

export function getTemplate(id?: string): TemplateDefinition | undefined {
  if (!id) return undefined;
  return (TEMPLATES as Record<string, TemplateDefinition>)[id.toLowerCase()];
}
