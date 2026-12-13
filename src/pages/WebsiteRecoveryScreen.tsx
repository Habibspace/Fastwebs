// Page-level wiring for RecoveryPanel: handles missing/invalid cloud websites cleanly.
// Recovery or starting fresh creates a new cloud website in Supabase for the signed-in user.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecoveryPanel, type RecoveryVariant } from "@/site/editor/RecoveryPanel";
import { describeRecovery } from "@/site/editor/recovery";
import { createCloudWebsite } from "@/site/editor/cloudWebsites";
import { getCatalogTemplate, isCatalogTemplateId } from "@/templates/registry";
import { loadTemplateBlueprint } from "@/templates/loadBlueprint";
import { getV3BlueprintEntry, salvageWebsiteDocumentV3 } from "@/site/v3";
import { createWebsiteId } from "@/site/websiteId";
import { useAuth } from "@/auth/useAuth";
import { supabaseWebsiteAdapter } from "@/auth/supabaseWebsites";

export interface LegacySource {
  templateId: string;
  legacyRaw: string;
  recoveryKey: string;
}

interface WebsiteRecoveryScreenProps {
  variant: RecoveryVariant;
  websiteId?: string;
  raw?: string;
  details?: string[];
  legacy?: LegacySource;
}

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
  const [busy, setBusy] = useState(false);

  const templateId = legacy?.templateId ?? templateIdFromRaw(raw) ?? "smithdental";
  const templateName = getCatalogTemplate(templateId)?.name ?? "template";

  const onRecover =
    raw && variant === "invalid"
      ? async () => {
          if (busy) return;
          if (!user?.id) {
            setError("Sign in to recover this website.");
            return;
          }
          setBusy(true);
          setError(undefined);
          const nextId = createWebsiteId();
          const entry =
            getV3BlueprintEntry(templateId) ??
            (await loadTemplateBlueprint(templateId).catch(() => null));
          const fallbackBlueprint = entry?.valid ? entry.blueprint : undefined;
          const salvaged = salvageWebsiteDocumentV3(raw, { websiteId: nextId, fallbackBlueprint });
          if (!salvaged.ok) {
            setBusy(false);
            setError(`Nothing could be rebuilt from this save. ${salvaged.reason}`);
            return;
          }
          const inserted = await supabaseWebsiteAdapter.insertRow({
            id: nextId,
            owner_id: user.id,
            document: salvaged.doc,
            creation_fingerprint: null,
            origin: "import",
          });
          setBusy(false);
          if (!inserted.ok) {
            setError(inserted.error.message);
            return;
          }
          navigate(`/editor/${nextId}`, {
            replace: true,
            state: { notice: describeRecovery(salvaged.report) },
          });
        }
      : undefined;

  const onStartFresh =
    variant === "unavailable"
      ? undefined
      : async () => {
          if (busy) return;
          if (!user?.id) {
            setError("Sign in to create a new website.");
            return;
          }
          setBusy(true);
          setError(undefined);
          const outcome = await createCloudWebsite(supabaseWebsiteAdapter, user.id, templateId);
          setBusy(false);
          if (outcome.ok) {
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
      onRecover={onRecover ? () => void onRecover() : undefined}
      onStartFresh={onStartFresh ? () => void onStartFresh() : undefined}
      onReload={() => window.location.reload()}
    />
  );
}
