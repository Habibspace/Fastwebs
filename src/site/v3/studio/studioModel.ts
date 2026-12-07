// Dynamic component & variant discovery model for Internal Section Studio.
// Pure TypeScript (zero React, zero DOM, zero Subframe dependencies).

import type { V3ComponentRegistry } from "../registry";
import {
  LIBRARY_TIERS_V3,
  type ComponentRoleV3,
  type LibraryTierV3,
  type SectionComponentMetaV3,
  type VariantDefinitionV3,
} from "../types";

export interface StudioRendererLookup {
  hasRenderer(type: string, variant: string): boolean;
}

export interface StudioVariantEntry {
  type: string;
  componentLabel: string;
  tier: LibraryTierV3;
  sector?: string;
  role: ComponentRoleV3;
  variantId: string;
  variantLabel: string;
  description: string;
  isRendered: boolean;
  deprecated: boolean;
  variant: VariantDefinitionV3;
}

export interface StudioComponentEntry {
  type: string;
  label: string;
  tier: LibraryTierV3;
  sector?: string;
  role: ComponentRoleV3;
  variants: readonly StudioVariantEntry[];
  variantCount: number;
  renderedCount: number;
  schemaOnlyCount: number;
}

export interface StudioTierGroup {
  tier: LibraryTierV3;
  label: string;
  components: readonly StudioComponentEntry[];
  componentCount: number;
  variantCount: number;
  renderedCount: number;
}

export interface StudioCatalog {
  tiers: readonly StudioTierGroup[];
  components: readonly StudioComponentEntry[];
  totalComponents: number;
  totalVariants: number;
  renderedVariants: number;
  schemaOnlyVariants: number;
}

const TIER_LABELS: Record<LibraryTierV3, string> = {
  core: "Core",
  industry: "Industry",
  signature: "Signature",
};

/**
 * Discover all registered schema components and variants dynamically, classifying each
 * variant as rendered or schema-only against the active renderer registry.
 */
export function discoverStudioCatalog(
  schemaRegistry: V3ComponentRegistry,
  rendererRegistry: StudioRendererLookup,
): StudioCatalog {
  const registeredComponents = schemaRegistry.listComponents();

  const componentEntries: StudioComponentEntry[] = registeredComponents.map(
    (component: SectionComponentMetaV3) => {
      const variants: StudioVariantEntry[] = component.variants.map((variant) => ({
        type: component.type,
        componentLabel: component.label,
        tier: component.tier,
        ...(component.sector ? { sector: component.sector } : {}),
        role: component.role,
        variantId: variant.id,
        variantLabel: variant.label,
        description: variant.description,
        isRendered: rendererRegistry.hasRenderer(component.type, variant.id),
        deprecated: Boolean(variant.deprecated),
        variant,
      }));
      const renderedCount = variants.filter((v) => v.isRendered).length;
      return {
        type: component.type,
        label: component.label,
        tier: component.tier,
        ...(component.sector ? { sector: component.sector } : {}),
        role: component.role,
        variants,
        variantCount: variants.length,
        renderedCount,
        schemaOnlyCount: variants.length - renderedCount,
      };
    },
  );

  const tiers: StudioTierGroup[] = LIBRARY_TIERS_V3.map((tier) => {
    const groupComponents = componentEntries.filter((c) => c.tier === tier);
    const variantCount = groupComponents.reduce((sum, c) => sum + c.variantCount, 0);
    const renderedCount = groupComponents.reduce((sum, c) => sum + c.renderedCount, 0);
    return {
      tier,
      label: TIER_LABELS[tier],
      components: groupComponents,
      componentCount: groupComponents.length,
      variantCount,
      renderedCount,
    };
  }).filter((group) => group.componentCount > 0);

  const totalVariants = componentEntries.reduce((sum, c) => sum + c.variantCount, 0);
  const renderedVariants = componentEntries.reduce((sum, c) => sum + c.renderedCount, 0);

  return {
    tiers,
    components: componentEntries,
    totalComponents: componentEntries.length,
    totalVariants,
    renderedVariants,
    schemaOnlyVariants: totalVariants - renderedVariants,
  };
}

export function findStudioVariant(
  catalog: StudioCatalog,
  type: string,
  variantId: string,
): StudioVariantEntry | undefined {
  const component = catalog.components.find((c) => c.type === type);
  return component?.variants.find((v) => v.variantId === variantId) ?? component?.variants[0];
}
