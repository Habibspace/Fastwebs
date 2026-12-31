// Typed v3 React section rendering registry keyed by `${type}/${variant}`.
// Associates component schema definitions with React renderers without binding
// document validation/mutation modules to React.

import type React from "react";
import type { PublishedEnquiryTransport } from "../forms/published";
import type { ResolvedV3Destination } from "./blueprint";
import type { V3ComponentRegistry } from "./registry";
import type {
  EditorialEntranceV3,
  ElementMotionRecipeV3,
  FooterModeV3,
  HeaderModeV3,
  PageDocumentV3,
  SectionInstanceV3,
  VariantDefinitionV3,
  WebsiteDocumentV3,
} from "./types";

export interface V3SectionRenderContext {
  doc: WebsiteDocumentV3;
  page: PageDocumentV3;
  headerMode: HeaderModeV3;
  footerMode: FooterModeV3;
  interactive: boolean;
  /** Continuous visitor motion needs a real, locally scrolling viewport (not an auto-height iframe). */
  visitorMotion?: boolean;
  /** Decorative visitor motion only; interactive controls remain functional with motion off. */
  decorativeMotion?: boolean;
  shareUrl?: string;
  publishedEnquiries?: PublishedEnquiryTransport;
  onNavigate?: (destination: ResolvedV3Destination) => void;
}

export interface V3SectionRenderProps {
  section: SectionInstanceV3;
  variant: VariantDefinitionV3;
  context: V3SectionRenderContext;
  /** Only the effective recipe for an interactive visitor view. */
  elementMotion?: ElementMotionRecipeV3;
  elementChoreography?: EditorialEntranceV3;
}

export type V3SectionRenderer = React.ComponentType<V3SectionRenderProps>;

export interface V3RendererRegistry {
  getRenderer(type: string, variant: string): V3SectionRenderer | undefined;
  hasRenderer(type: string, variant: string): boolean;
  getRegisteredKeys(): readonly string[];
}

export function getV3RendererKey(type: string, variant: string): string {
  return `${type}/${variant}`;
}

export function createV3RendererRegistry(
  renderers: Record<string, V3SectionRenderer>,
): V3RendererRegistry {
  const entries = new Map<string, V3SectionRenderer>();
  for (const [key, renderer] of Object.entries(renderers)) {
    if (typeof renderer !== "function") {
      throw new Error(`Invalid renderer registered for "${key}"`);
    }
    entries.set(key, renderer);
  }

  return {
    getRenderer(type, variant) {
      return entries.get(getV3RendererKey(type, variant));
    },
    hasRenderer(type, variant) {
      return entries.has(getV3RendererKey(type, variant));
    },
    getRegisteredKeys() {
      return Array.from(entries.keys());
    },
  };
}

/**
 * Inspect schema variants against a renderer registry and report missing `${type}/${variant}` keys.
 * Pass `types` to audit specific component types (for example core components).
 */
export function findMissingV3Renderers(
  schemaRegistry: V3ComponentRegistry,
  rendererRegistry: V3RendererRegistry,
  types?: readonly string[],
): string[] {
  const filterSet = types ? new Set(types) : null;
  const missing: string[] = [];
  for (const component of schemaRegistry.listComponents()) {
    if (filterSet && !filterSet.has(component.type)) continue;
    for (const variant of component.variants) {
      if (!rendererRegistry.hasRenderer(component.type, variant.id)) {
        missing.push(getV3RendererKey(component.type, variant.id));
      }
    }
  }
  return missing;
}
