import type { SiteDocument } from "../types";

/** Apply a document change. A shared coalesceKey merges rapid edits into one undo step. */
export type Commit = (change: (d: SiteDocument) => SiteDocument, coalesceKey?: string | null) => void;
