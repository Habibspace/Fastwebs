// User-initiated recovery for websites that can't be opened safely. Every action keeps the
// damaged data in place and writes only new V3 records. Nothing is deleted or overwritten.

import { convertV2ToV3Document } from "../legacyToV3";
import {
  getV3BlueprintEntry,
  parseWebsiteDocumentV3,
  salvageWebsiteDocumentV3,
  type SalvageV3Report,
} from "../v3";
import { createWebsiteId } from "../websiteId";
import { backupRaw, createWebsite, recordLegacyResolution, saveWebsite, type KeyValueStore } from "./websiteStorage";

export type RecoverySource =
  | { kind: "website"; websiteId: string; raw: string }
  | { kind: "legacy"; templateId: string; raw: string; recoveryKey: string };

export type AnySalvageReport = SalvageV3Report;

export type RecoverOutcome =
  | { ok: true; websiteId: string; report: SalvageV3Report }
  | { ok: false; message: string };

export type StartFreshOutcome = { ok: true; websiteId: string } | { ok: false; message: string };

function extractDocumentObject(raw: string): {
  docObj: Record<string, unknown> | null;
  updatedAt?: string;
  isV2Shape: boolean;
  blueprintId?: string;
} {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { docObj: null, isV2Shape: false };
    }
    const env = parsed as Record<string, unknown>;
    const updatedAt = typeof env.updatedAt === "string" ? env.updatedAt : undefined;
    const doc =
      env.document && typeof env.document === "object" && !Array.isArray(env.document)
        ? (env.document as Record<string, unknown>)
        : env;
    const isV2Shape = typeof doc.templateId === "string" && !("pages" in doc) && !("provenance" in doc);
    const prov = doc.provenance && typeof doc.provenance === "object" ? (doc.provenance as Record<string, unknown>) : undefined;
    const blueprintId =
      typeof prov?.blueprintId === "string"
        ? prov.blueprintId
        : typeof doc.templateId === "string"
          ? doc.templateId
          : undefined;
    return { docObj: doc, updatedAt, isV2Shape, blueprintId };
  } catch {
    return { docObj: null, isV2Shape: false };
  }
}

/** Rebuild what can be read into a new V3 website. The damaged or legacy data stays where it was. */
export function recoverSource(store: KeyValueStore, source: RecoverySource, now: Date = new Date()): RecoverOutcome {
  if (source.kind === "website") {
    const backup = backupRaw(store, source.websiteId, source.raw, now);
    if (!backup.ok) return { ok: false, message: `Nothing was changed. ${backup.message}` };
  }

  const websiteId = createWebsiteId();
  const inspected = extractDocumentObject(source.raw);

  // Try standalone legacy V2->V3 conversion when recovering an un-salvaged legacy payload.
  if (inspected.docObj && inspected.isV2Shape) {
    const candidateV2 = {
      ...inspected.docObj,
      schemaVersion: typeof inspected.docObj.schemaVersion === "number" ? inspected.docObj.schemaVersion : 2,
      websiteId,
    };
    const converted = convertV2ToV3Document(candidateV2, { createdAt: inspected.updatedAt ?? now.toISOString() });
    if (converted.ok) {
      const validated = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(converted.doc)));
      if (validated.ok) {
        const saved = saveWebsite(store, websiteId, validated.doc, now);
        if (!saved.ok) return { ok: false, message: `Nothing was changed. ${saved.message}` };
        if (source.kind === "legacy") {
          const recorded = recordLegacyResolution(store, source.templateId, websiteId, source.recoveryKey, now);
          if (!recorded.ok) {
            return {
              ok: false,
              message: `The recovered website was saved as ${websiteId}, but Fastwebs could not record that. ${recorded.message}`,
            };
          }
        }
        const sectionsKept = validated.doc.pages.reduce((sum, p) => sum + p.sections.length, 0);
        return {
          ok: true,
          websiteId,
          report: {
            pagesKept: validated.doc.pages.length,
            pagesDropped: 0,
            sectionsKept,
            sectionsDropped: 0,
            listItemsDropped: 0,
            fieldsRefilled: 0,
            chromeRebuilt: false,
          },
        };
      }
    }
  }

  const fallbackId =
    inspected.blueprintId ?? (source.kind === "legacy" ? source.templateId : undefined);
  const fallbackBlueprint = fallbackId ? getV3BlueprintEntry(fallbackId)?.blueprint : undefined;
  const salvagedV3 = salvageWebsiteDocumentV3(source.raw, { websiteId, fallbackBlueprint });
  if (!salvagedV3.ok) {
    return {
      ok: false,
      message: `Nothing could be rebuilt from this save. ${salvagedV3.reason} Your saved data is still preserved.`,
    };
  }
  const savedV3 = saveWebsite(store, websiteId, salvagedV3.doc, now);
  if (!savedV3.ok) return { ok: false, message: `Nothing was changed. ${savedV3.message}` };

  if (source.kind === "legacy") {
    const recorded = recordLegacyResolution(store, source.templateId, websiteId, source.recoveryKey, now);
    if (!recorded.ok) {
      return {
        ok: false,
        message: `The recovered website was saved as ${websiteId}, but Fastwebs could not record that. ${recorded.message}`,
      };
    }
  }
  return { ok: true, websiteId, report: salvagedV3.report };
}

/** Create a template copy as a new V3 website. The damaged data is kept as a recovery copy first. */
export function startFreshWebsite(
  store: KeyValueStore,
  templateId: string,
  source: RecoverySource | undefined,
  now: Date = new Date(),
): StartFreshOutcome {
  if (source?.kind === "website") {
    const backup = backupRaw(store, source.websiteId, source.raw, now);
    if (!backup.ok) return { ok: false, message: `Nothing was changed. ${backup.message}` };
  }

  const created = createWebsite(store, templateId, now);
  if (!created.ok) return { ok: false, message: `Nothing was changed. ${created.message}` };

  if (source?.kind === "legacy") {
    const recorded = recordLegacyResolution(store, source.templateId, created.websiteId, source.recoveryKey, now);
    if (!recorded.ok) {
      return {
        ok: false,
        message: `The new website was saved as ${created.websiteId}, but Fastwebs could not record that. ${recorded.message}`,
      };
    }
  }
  return { ok: true, websiteId: created.websiteId };
}

/** One-line summary shown in the editor after a recovery, so nothing is presented as fully restored. */
export function describeRecovery(report: SalvageV3Report): string {
  const parts = [
    `${report.pagesKept} page${report.pagesKept === 1 ? "" : "s"} kept`,
    `${report.sectionsKept} section${report.sectionsKept === 1 ? "" : "s"} kept`,
  ];
  if (report.sectionsDropped) parts.push(`${report.sectionsDropped} skipped`);
  if (report.fieldsRefilled) parts.push(`${report.fieldsRefilled} field${report.fieldsRefilled === 1 ? "" : "s"} reset`);
  return `Recovered from a damaged save: ${parts.join(", ")}. Check the content before you share it.`;
}
