// Draft persistence for autosave. localStorage for now; swap for an API later
// without touching the editor, since the document is already JSON.

import { parseSiteDocument } from "../document";
import type { SiteDocument, TemplateId } from "../types";

const key = (templateId: TemplateId) => `fastwebs.site-draft.${templateId}`;

export function loadDraft(templateId: TemplateId): SiteDocument | null {
  try {
    const raw = window.localStorage.getItem(key(templateId));
    if (!raw) return null;
    const doc = parseSiteDocument(JSON.parse(raw));
    return doc && doc.templateId === templateId ? doc : null;
  } catch {
    return null;
  }
}

/** Throws if storage is unavailable or full; the caller shows the error state. */
export function saveDraft(doc: SiteDocument): void {
  window.localStorage.setItem(key(doc.templateId), JSON.stringify(doc));
}
