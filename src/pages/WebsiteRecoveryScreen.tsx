// Page-level wiring for RecoveryPanel: picks the recovery source and runs the actions.
// Every action keeps the damaged data in place. On success it opens the new website.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecoveryPanel, type RecoveryVariant } from "@/site/editor/RecoveryPanel";
import { describeRecovery, recoverSource, startFreshWebsite, type RecoverySource } from "@/site/editor/recovery";
import { browserStore } from "@/site/editor/websiteStorage";
import { getTemplate } from "@/templates/registry";
import { isTemplateId } from "@/site/defaults";
import type { TemplateId } from "@/site/types";

export interface LegacySource {
  templateId: TemplateId;
  legacyRaw: string;
  recoveryKey: string;
}

interface WebsiteRecoveryScreenProps {
  variant: RecoveryVariant;
  websiteId?: string;
  /** Raw text of the damaged website record. Used for recovery and for a backup copy. */
  raw?: string;
  /** Set for the compatibility route when the earlier draft can't be read. */
  legacy?: LegacySource;
}

/** The template named inside a damaged record, if it can still be read. */
function templateIdFromRaw(raw: string | undefined): TemplateId | undefined {
  if (!raw) return undefined;
  try {
    const json = JSON.parse(raw) as { templateId?: unknown; document?: { templateId?: unknown } };
    const id = json.templateId ?? json.document?.templateId;
    return typeof id === "string" && isTemplateId(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

export function WebsiteRecoveryScreen({ variant, websiteId, raw, legacy }: WebsiteRecoveryScreenProps) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | undefined>(undefined);

  const templateId: TemplateId = legacy?.templateId ?? templateIdFromRaw(raw) ?? "smithdental";
  const templateName = getTemplate(templateId)?.name ?? "template";

  const source: RecoverySource | undefined = legacy
    ? { kind: "legacy", templateId: legacy.templateId, raw: legacy.legacyRaw, recoveryKey: legacy.recoveryKey }
    : websiteId && raw !== undefined
      ? { kind: "website", websiteId, raw }
      : undefined;

  const onRecover =
    source && (variant === "invalid" || variant === "legacy-unreadable")
      ? () => {
        const outcome = recoverSource(browserStore(), source);
        if (outcome.ok) {
          navigate(`/editor/${outcome.websiteId}`, { replace: true, state: { notice: describeRecovery(outcome.report) } });
        } else {
          setError(outcome.message);
        }
      }
    : undefined;

  const onStartFresh =
    variant === "unavailable"
      ? undefined
      : () => {
          const outcome = startFreshWebsite(browserStore(), templateId, source);
          if (outcome.ok) navigate(`/editor/${outcome.websiteId}`, { replace: true });
          else setError(outcome.message);
        };

  return (
    <RecoveryPanel
      variant={variant}
      websiteId={websiteId}
      templateName={templateName}
      error={error}
      onRecover={onRecover}
      onStartFresh={onStartFresh}
      onReload={() => window.location.reload()}
    />
  );
}
