// Page-level wiring for RecoveryPanel: picks the recovery source and runs the actions.
// Every action keeps the damaged data in place. On success it opens the new website.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecoveryPanel, type RecoveryVariant } from "@/site/editor/RecoveryPanel";
import { describeRecovery, recoverSource, startFreshWebsite, type RecoverySource } from "@/site/editor/recovery";
import { browserStore } from "@/site/editor/websiteStorage";
import { claimLocalWebsiteOwner } from "@/site/editor/localAccountScope";
import { getCatalogTemplate, isCatalogTemplateId } from "@/templates/registry";
import { useAuth } from "@/auth/useAuth";

export interface LegacySource {
  templateId: string;
  legacyRaw: string;
  recoveryKey: string;
}

interface WebsiteRecoveryScreenProps {
  variant: RecoveryVariant;
  websiteId?: string;
  /** Raw text of the damaged or legacy website record. Used for recovery and backup export. */
  raw?: string;
  /** Optional itemized explanation (e.g. conversion limitations on legacy-unsupported saves). */
  details?: string[];
  /** Set for the compatibility route when the earlier draft can't be read. */
  legacy?: LegacySource;
}

/** The template named inside a record, if it can still be read and is available. */
function templateIdFromRaw(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const json = JSON.parse(raw) as {
      templateId?: unknown;
      provenance?: { blueprintId?: unknown };
      document?: { templateId?: unknown; provenance?: { blueprintId?: unknown } };
    };
    const id =
      json.templateId ??
      json.document?.templateId ??
      json.provenance?.blueprintId ??
      json.document?.provenance?.blueprintId;
    return typeof id === "string" && isCatalogTemplateId(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

export function WebsiteRecoveryScreen({ variant, websiteId, raw, details, legacy }: WebsiteRecoveryScreenProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [error, setError] = useState<string | undefined>(undefined);

  const templateId = legacy?.templateId ?? templateIdFromRaw(raw) ?? "smithdental";
  const templateName = getCatalogTemplate(templateId)?.name ?? "template";

  const source: RecoverySource | undefined = legacy
    ? { kind: "legacy", templateId: legacy.templateId, raw: legacy.legacyRaw, recoveryKey: legacy.recoveryKey }
    : websiteId && raw !== undefined
      ? { kind: "website", websiteId, raw }
      : undefined;

  const onRecover =
    source && (variant === "invalid" || variant === "legacy-unreadable")
      ? () => {
          const store = browserStore();
          const outcome = recoverSource(store, source);
          if (outcome.ok) {
            claimLocalWebsiteOwner(store, outcome.websiteId, user?.id);
            navigate(`/editor/${outcome.websiteId}`, {
              replace: true,
              state: { notice: describeRecovery(outcome.report) },
            });
          } else {
            setError(outcome.message);
          }
        }
      : undefined;

  const onStartFresh =
    variant === "unavailable"
      ? undefined
      : () => {
          const store = browserStore();
          const outcome = startFreshWebsite(store, templateId, source);
          if (outcome.ok) {
            claimLocalWebsiteOwner(store, outcome.websiteId, user?.id);
            navigate(`/editor/${outcome.websiteId}`, { replace: true });
          } else {
            setError(outcome.message);
          }
        };

  const rawBackup =
    raw && (variant === "legacy-unsupported" || variant === "unsupported" || variant === "invalid")
      ? raw
      : undefined;

  return (
    <RecoveryPanel
      variant={variant}
      websiteId={websiteId}
      templateName={templateName}
      error={error}
      details={details}
      rawBackup={rawBackup}
      onRecover={onRecover}
      onStartFresh={onStartFresh}
      onReload={() => window.location.reload()}
    />
  );
}
