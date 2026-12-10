// Pure TypeScript v3 Component Definition Registry.
// Supports isolated registry instances for testing as well as a shared default registry.
// Enforces schema integrity at registration time (unique variant IDs, valid option defaults,
// no nested lists inside lists, no prototype-key collisions).

import {
  COMPONENT_ROLES_V3,
  LIBRARY_TIERS_V3,
  MAX_LIST_ITEMS_CAP_V3,
  type ComponentRoleV3,
  type FieldDefV3,
  type LayoutOptionDefV3,
  type LibraryTierV3,
  type ScalarFieldDefV3,
  type SectionComponentMetaV3,
  type VariantDefinitionV3,
} from "./types";

export interface V3ComponentRegistry {
  register(component: SectionComponentMetaV3): void;
  getComponent(type: string): SectionComponentMetaV3 | undefined;
  getVariant(type: string, variantId: string): VariantDefinitionV3 | undefined;
  hasComponent(type: string): boolean;
  hasVariant(type: string, variantId: string): boolean;
  listComponents(filter?: { tier?: LibraryTierV3; role?: ComponentRoleV3; sector?: string }): SectionComponentMetaV3[];
}

const COMPONENT_TYPE_PATTERN = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/;
const FIELD_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;

function assertScalarFieldValid(componentType: string, variantId: string, field: ScalarFieldDefV3): void {
  if (!FIELD_KEY_PATTERN.test(field.key) || field.key === "id") {
    throw new Error(`Invalid scalar field key "${field.key}" on ${componentType}/${variantId}`);
  }
  if ((field.kind === "text" || field.kind === "multiline") && field.maxLength !== undefined) {
    if (!Number.isInteger(field.maxLength) || field.maxLength < 1) {
      throw new Error(`Invalid maxLength on "${field.key}" of ${componentType}/${variantId}`);
    }
  }
  if ((field.kind === "text" || field.kind === "multiline") && field.prose !== undefined && typeof field.prose !== "boolean") {
    throw new Error(`Invalid prose flag on "${field.key}" of ${componentType}/${variantId}`);
  }
  if (field.kind === "select") {
    if (!Array.isArray(field.choices) || field.choices.length === 0) {
      throw new Error(`Select field "${field.key}" on ${componentType}/${variantId} must define choices`);
    }
    if (field.defaultValue !== undefined && !field.choices.some((c) => c.value === field.defaultValue)) {
      throw new Error(`Select field "${field.key}" defaultValue is not in choices on ${componentType}/${variantId}`);
    }
  }
  if (field.kind === "icon" && field.choices !== undefined) {
    if (
      !Array.isArray(field.choices) ||
      field.choices.length === 0 ||
      (field.required !== false && !field.choices.some((c) => typeof c === "string" && c.length > 0 && c.length <= 100))
    ) {
      throw new Error(`Icon field "${field.key}" on ${componentType}/${variantId} cannot declare empty or invalid choices`);
    }
  }
  if (field.kind === "link" && field.allowedTypes !== undefined) {
    if (!Array.isArray(field.allowedTypes) || field.allowedTypes.length === 0) {
      throw new Error(`Link field "${field.key}" on ${componentType}/${variantId} cannot declare empty allowedTypes`);
    }
  }
}

function assertFieldValid(componentType: string, variantId: string, field: FieldDefV3): void {
  if (field.kind === "list") {
    if (!FIELD_KEY_PATTERN.test(field.key) || field.key === "id") {
      throw new Error(`Invalid list field key "${field.key}" on ${componentType}/${variantId}`);
    }
    if (!Array.isArray(field.itemFields) || field.itemFields.length === 0) {
      throw new Error(`List field "${field.key}" on ${componentType}/${variantId} must define itemFields`);
    }
    const min = field.minItems ?? 0;
    const max = field.maxItems ?? MAX_LIST_ITEMS_CAP_V3;
    if (!Number.isInteger(min) || min < 0 || !Number.isInteger(max) || max < min || max > MAX_LIST_ITEMS_CAP_V3) {
      throw new Error(`Invalid list bounds [${min}, ${max}] on ${componentType}/${variantId}.${field.key}`);
    }
    const itemKeys = new Set<string>();
    for (const itemField of field.itemFields) {
      if ((itemField as { kind?: string }).kind === "list") {
        throw new Error(`Nested lists are disallowed on ${componentType}/${variantId}.${field.key}`);
      }
      if (itemKeys.has(itemField.key)) {
        throw new Error(`Duplicate list item field key "${itemField.key}" on ${componentType}/${variantId}.${field.key}`);
      }
      itemKeys.add(itemField.key);
      assertScalarFieldValid(componentType, variantId, itemField);
    }
    return;
  }
  assertScalarFieldValid(componentType, variantId, field);
}

function assertOptionValid(componentType: string, variantId: string, option: LayoutOptionDefV3): void {
  if (!FIELD_KEY_PATTERN.test(option.key)) {
    throw new Error(`Invalid option key "${option.key}" on ${componentType}/${variantId}`);
  }
  if (option.kind === "select") {
    if (option.choices.length === 0 || !option.choices.some((c) => c.value === option.defaultValue)) {
      throw new Error(`Invalid select option "${option.key}" defaultValue on ${componentType}/${variantId}`);
    }
  } else if (option.kind === "number") {
    if (
      !Number.isFinite(option.min) ||
      !Number.isFinite(option.max) ||
      option.min > option.max ||
      option.defaultValue < option.min ||
      option.defaultValue > option.max
    ) {
      throw new Error(`Invalid number option "${option.key}" range on ${componentType}/${variantId}`);
    }
  }
}

/** Validate a component schema definition before registering it. */
export function validateComponentMeta(component: SectionComponentMetaV3): void {
  if (!COMPONENT_TYPE_PATTERN.test(component.type)) {
    throw new Error(`Component type "${component.type}" must match "<namespace>.<name>" lowercase format`);
  }
  if (!LIBRARY_TIERS_V3.includes(component.tier)) {
    throw new Error(`Unknown library tier "${String(component.tier)}" on ${component.type}`);
  }
  if (!COMPONENT_ROLES_V3.includes(component.role)) {
    throw new Error(`Unknown component role "${String(component.role)}" on ${component.type}`);
  }
  if (!Array.isArray(component.variants) || component.variants.length === 0) {
    throw new Error(`Component "${component.type}" must declare at least one variant`);
  }

  const seenVariants = new Set<string>();
  for (const variant of component.variants) {
    if (!variant.id || seenVariants.has(variant.id)) {
      throw new Error(`Duplicate or empty variant id "${variant.id}" on ${component.type}`);
    }
    seenVariants.add(variant.id);

    const fieldKeys = new Set<string>();
    for (const field of variant.fields) {
      if (fieldKeys.has(field.key)) {
        throw new Error(`Duplicate field key "${field.key}" on ${component.type}/${variant.id}`);
      }
      fieldKeys.add(field.key);
      assertFieldValid(component.type, variant.id, field);
    }

    const optionKeys = new Set<string>();
    for (const option of variant.options ?? []) {
      if (optionKeys.has(option.key)) {
        throw new Error(`Duplicate option key "${option.key}" on ${component.type}/${variant.id}`);
      }
      optionKeys.add(option.key);
      assertOptionValid(component.type, variant.id, option);
    }
  }
}

export function createV3Registry(initialComponents: readonly SectionComponentMetaV3[] = []): V3ComponentRegistry {
  const components = new Map<string, SectionComponentMetaV3>();

  const register = (component: SectionComponentMetaV3): void => {
    validateComponentMeta(component);
    if (components.has(component.type)) {
      throw new Error(`Component "${component.type}" is already registered`);
    }
    components.set(component.type, component);
  };

  for (const component of initialComponents) {
    register(component);
  }

  return {
    register,
    getComponent(type: string): SectionComponentMetaV3 | undefined {
      return typeof type === "string" ? components.get(type) : undefined;
    },
    getVariant(type: string, variantId: string): VariantDefinitionV3 | undefined {
      if (typeof type !== "string" || typeof variantId !== "string") return undefined;
      return components.get(type)?.variants.find((v) => v.id === variantId);
    },
    hasComponent(type: string): boolean {
      return typeof type === "string" && components.has(type);
    },
    hasVariant(type: string, variantId: string): boolean {
      return this.getVariant(type, variantId) !== undefined;
    },
    listComponents(filter): SectionComponentMetaV3[] {
      const all = Array.from(components.values());
      if (!filter) return all;
      return all.filter((c) => {
        if (filter.tier && c.tier !== filter.tier) return false;
        if (filter.role && c.role !== filter.role) return false;
        if (filter.sector && c.sector !== filter.sector) return false;
        return true;
      });
    },
  };
}
