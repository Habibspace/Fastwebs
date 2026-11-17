// User-initiated recovery for websites that can't be opened safely. Every action keeps the
// damaged data in place and writes only new records. Nothing is deleted or overwritten.

import { salvageSiteDocument, type SalvageReport } from "../salvage";
import { createWebsiteId } from "../websiteId";
import type { TemplateId } from "../types";
import { backupRaw, createWebsite, recordLegacyResolution, saveWebsite, type KeyValueStore } from "./websiteStorage";

export type RecoverySource =
  | { kind: "website"; websiteId: string; raw: string }
  | { kind: "legacy"; templateId: TemplateId; raw: string; recoveryKey: string };

export type RecoverOutcome =
  | { ok: true; websiteId: string; report: SalvageReport }
  | { ok: false; message: string };

export type StartFreshOutcome = { ok: true; websiteId: string } | { ok: false; message: string };

/** Rebuild what can be read into a new website. The damaged data stays where it was. */
export function recoverSource(store: KeyValueStore, source: RecoverySource, now: Date = new Date()): RecoverOutcome {
  if (source.kind === "website") {
    const backup = backupRaw(store, source.websiteId, source.raw, now);
    if (!backup.ok) return { ok: false, message: `Nothing was changed. ${backup.message}` };
  }

  const websiteId = createWebsiteId();
  const salvaged = salvageSiteDocument(source.raw, websiteId);
  if (!salvaged.ok) {
    return { ok: false, message: `Nothing could be rebuilt from this save. ${salvaged.reason} Your saved data is still preserved.` };
  }
  const saved = saveWebsite(store, websiteId, salvaged.doc, now);
  if (!saved.ok) return { ok: false, message: `Nothing was changed. ${saved.message}` };

  if (source.kind === "legacy") {
    const recorded = recordLegacyResolution(store, source.templateId, websiteId, source.recoveryKey, now);
    if (!recorded.ok) {
      return { ok: false, message: `The recovered website was saved as ${websiteId}, but Fastwebs could not record that. ${recorded.message}` };
    }
  }
  return { ok: true, websiteId, report: salvaged.report };
}

/** Create a template copy as a new website. The damaged data is kept as a recovery copy first. */
export function startFreshWebsite(
  store: KeyValueStore,
  templateId: TemplateId,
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
      return { ok: false, message: `The new website was saved as ${created.websiteId}, but Fastwebs could not record that. ${recorded.message}` };
    }
  }
  return { ok: true, websiteId: created.websiteId };
}

/** One-line summary shown in the editor after a recovery, so nothing is presented as fully restored. */
export function describeRecovery(report: SalvageReport): string {
  const parts = [`${report.sectionsKept} section${report.sectionsKept === 1 ? "" : "s"} kept`];
  if (report.sectionsDropped) parts.push(`${report.sectionsDropped} skipped`);
  if (report.fieldsRefilled) parts.push(`${report.fieldsRefilled} field${report.fieldsRefilled === 1 ? "" : "s"} reset to template copy`);
  if (report.sectionsAdded) parts.push(`${report.sectionsAdded} missing section${report.sectionsAdded === 1 ? "" : "s"} added from template`);
  return `Recovered from a damaged save: ${parts.join(", ")}. Check the content before you share it.`;
}
