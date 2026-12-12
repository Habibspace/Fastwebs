import { setChromeSectionOption, setSectionOption } from "../operations";
import type { V3ComponentRegistry } from "../registry";
import { defaultV3Registry } from "../starterSchemas";
import type {
  ComponentRoleV3,
  SectionInstanceV3,
  WebsiteDocumentV3,
} from "../types";

export const DECORATION_OPTION_KEYS = ["showEyebrowRule"] as const;

export type DecorationOptionKey = (typeof DECORATION_OPTION_KEYS)[number];

export const DECORATION_FIELD_PREFIX = "decoration.";

export const DECORATION_ACTIONS = ["hide"] as const;

export type DecorationAction = (typeof DECORATION_ACTIONS)[number];

export interface DecorationTarget {
  pageId: string;
  sectionId: string;
  role: ComponentRoleV3;
  optionKey: DecorationOptionKey;
  label: string;
  visible: boolean;
}

export interface DecorationActionMessage {
  pageId: string;
  sectionId: string;
  optionKey: DecorationOptionKey;
  action: DecorationAction;
}

export function isDecorationOptionKey(key: string): key is DecorationOptionKey {
  return (DECORATION_OPTION_KEYS as readonly string[]).includes(key);
}

export function decorationFieldKey(key: DecorationOptionKey): string {
  return `${DECORATION_FIELD_PREFIX}${key}`;
}

export function parseDecorationFieldKey(
  fieldKey: string | null | undefined,
): DecorationOptionKey | null {
  if (typeof fieldKey !== "string" || !fieldKey.startsWith(DECORATION_FIELD_PREFIX)) {
    return null;
  }
  const key = fieldKey.slice(DECORATION_FIELD_PREFIX.length);
  return isDecorationOptionKey(key) ? key : null;
}

function findSectionWithRole(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
): { role: ComponentRoleV3; section: SectionInstanceV3 } | null {
  const page = doc.pages.find((p) => p.id === pageId);
  if (!page) return null;
  if (doc.chrome.header.id === sectionId) {
    return { role: "header", section: doc.chrome.header };
  }
  if (doc.chrome.footer.id === sectionId) {
    return { role: "footer", section: doc.chrome.footer };
  }
  const body = page.sections.find((s) => s.id === sectionId);
  return body ? { role: "body", section: body } : null;
}

export function resolveDecorationTarget(
  doc: WebsiteDocumentV3,
  address: {
    pageId: string;
    sectionId: string;
    fieldKey: string | null | undefined;
  },
  registry: V3ComponentRegistry = defaultV3Registry,
): DecorationTarget | null {
  const optionKey = parseDecorationFieldKey(address.fieldKey);
  if (!optionKey) return null;
  const located = findSectionWithRole(doc, address.pageId, address.sectionId);
  if (!located) return null;
  const variant = registry.getVariant(located.section.type, located.section.variant);
  const optionDef = variant?.options?.find(
    (opt) => opt.key === optionKey && opt.kind === "boolean",
  );
  if (!optionDef) return null;
  const raw = located.section.options?.[optionKey];
  const visible =
    typeof raw === "boolean" ? raw : optionDef.defaultValue !== false;
  return {
    pageId: address.pageId,
    sectionId: address.sectionId,
    role: located.role,
    optionKey,
    label: optionDef.label,
    visible,
  };
}

export function parseDecorationActionMessage(
  data:
    | {
        type?: string;
        pageId?: unknown;
        sectionId?: unknown;
        optionKey?: unknown;
        action?: unknown;
      }
    | null
    | undefined,
  current: {
    selectable: boolean;
    pageId: string;
    selectedSectionId: string | null;
  },
  doc: WebsiteDocumentV3,
  registry: V3ComponentRegistry = defaultV3Registry,
): DecorationActionMessage | null {
  if (
    !data ||
    data.type !== "v3-preview:decoration-action" ||
    !current.selectable ||
    typeof data.pageId !== "string" ||
    data.pageId !== current.pageId ||
    typeof data.sectionId !== "string" ||
    data.sectionId !== current.selectedSectionId ||
    typeof data.optionKey !== "string" ||
    !isDecorationOptionKey(data.optionKey) ||
    typeof data.action !== "string" ||
    !(DECORATION_ACTIONS as readonly string[]).includes(data.action)
  ) {
    return null;
  }

  const target = resolveDecorationTarget(
    doc,
    {
      pageId: data.pageId,
      sectionId: data.sectionId,
      fieldKey: decorationFieldKey(data.optionKey),
    },
    registry,
  );
  if (!target) return null;

  return {
    pageId: data.pageId,
    sectionId: data.sectionId,
    optionKey: data.optionKey,
    action: data.action as DecorationAction,
  };
}

export function applyDecorationAction(
  doc: WebsiteDocumentV3,
  message: DecorationActionMessage,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  const target = resolveDecorationTarget(
    doc,
    {
      pageId: message.pageId,
      sectionId: message.sectionId,
      fieldKey: decorationFieldKey(message.optionKey),
    },
    registry,
  );
  if (!target) return doc;
  const nextValue = message.action === "hide" ? false : true;
  if (target.role === "header" || target.role === "footer") {
    return setChromeSectionOption(doc, target.role, message.optionKey, nextValue, registry);
  }
  return setSectionOption(
    doc,
    message.pageId,
    message.sectionId,
    message.optionKey,
    nextValue,
    registry,
  );
}
