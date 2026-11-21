// Template contract for the website engine.
//
// A template is a reusable starting point: metadata for the marketplace, default content,
// theme defaults, navigation targets, pitch bindings and static pages. The engine only
// talks to templates through this interface, so generic code never contains industry copy.
//
// Templates register themselves through src/templates/index.ts, which the app imports
// before rendering anything.

import type { PitchField, SectionInstance, SiteDocument, SiteTheme, TemplateId } from "./types";

/** Marketplace metadata. Shown on cards and in the editor header. */
export interface TemplateMeta {
  id: TemplateId;
  name: string;
  /** The industry. The primary label on cards, and what the industry filter matches. */
  category: string;
  sectorLabel: string;
  description: string;
  /** One word that tells apart templates of the same industry on cards (e.g. "Modern"). Optional. */
  styleLabel?: string;
  /** What the business is called in a message to its owner (e.g. "practice"). Optional; "business" is used without it. */
  businessNoun?: string;
}

/** A static page owned by the template (e.g. privacy). Tokens such as {{name}} are resolved at render time. */
export interface PageContent {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  intro: string;
  sections: { heading: string; body: string }[];
  /** Shown on the page. Set on template copy that has not been reviewed for accuracy. */
  reviewNote?: string;
}

export interface SiteTemplate {
  meta: TemplateMeta;
  /** Theme a new website starts in. A website can change its own theme later. */
  defaultTheme: SiteTheme;
  /** Class that sets the template's typography inside the site. */
  fontClass: string;
  /**
   * Colour palette, as CSS classes defined in src/index.css. Templates without one use the platform's
   * neutral theme. The palette classes re-map the same semantic tokens every section already uses, so
   * the shared components pick up the palette with no per-template code.
   */
  palette?: { light: string; dark: string };
  /** Pitch Mode labels for the fields this template binds, where the generic wording does not fit. */
  pitchLabels?: Partial<Record<PitchField, string>>;
  /** Starting document for a new website. Must pass parseSiteDocument. */
  createDocument(websiteId: string): SiteDocument;
  /**
   * Pitch field -> canonical section id (the id the template gives that section).
   * Pitch Mode reads and writes only through these bindings, never by searching content.
   */
  pitchBindings: Partial<Record<PitchField, string>>;
  /**
   * Starter copy for layouts the starting document does not use, keyed "<section type>/<variant id>".
   * Fills fields that have nothing to carry over when a section switches to, or is added with, that layout.
   */
  variantDefaults?: Partial<Record<string, Record<string, string>>>;
  /** Section ids that header links 1-4 jump to, in order. */
  headerSectionIds: string[];
  /**
   * Optional: for header link 1-4 (by position), the template page it opens instead of its section, e.g. "contact".
   * Empty or missing means the link jumps to its section on the home page.
   */
  headerPages?: (string | null | undefined)[];
  /** Static pages, keyed by page name (e.g. "privacy"). */
  pages: Partial<Record<string, PageContent>>;
  /**
   * Layout pages, keyed by page name (e.g. "residences"): each is a list of sections drawn with the shared renderers,
   * under the website's own header and footer. Optional; a template without them is unchanged.
   */
  layoutPages?: Partial<Record<string, LayoutPage>>;
}

/** A page built from sections. Its title names it in the page switcher and in header links. */
export interface LayoutPage {
  title: string;
  /** The page's sections in order. Section ids must be unique within the page. */
  sections: SectionInstance[];
}

const registry = new Map<TemplateId, SiteTemplate>();

export function registerSiteTemplate(template: SiteTemplate): void {
  registry.set(template.meta.id, template);
}

export function getSiteTemplate(id: TemplateId): SiteTemplate {
  const template = registry.get(id);
  if (!template) throw new Error(`Site template "${id}" is not registered. Import src/templates/index.ts first.`);
  return template;
}

export function listSiteTemplates(): SiteTemplate[] {
  return [...registry.values()];
}

export function isSiteTemplateRegistered(id: string): boolean {
  return registry.has(id as TemplateId);
}
