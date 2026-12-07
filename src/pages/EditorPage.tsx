// /editor/:websiteId. Loads one saved V3 website (or safely upgrades a convertible legacy V2 record)
// before mounting the unified V3 editor. Nothing is modified until explicitly saved.

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  browserStore,
  loadWebsite,
  upgradeStoredWebsiteV2ToV3,
  type LegacyUpgradeResult,
  type LoadResult,
} from "@/site/editor/websiteStorage";
import { canAccountAccessLocalWebsite } from "@/site/editor/localAccountScope";
import { useAuth } from "@/auth/useAuth";
import { WebsiteRecoveryScreen } from "./WebsiteRecoveryScreen";

const LazyV3WebsiteEditor = lazy(() =>
  import("@/site/editor/v3/V3WebsiteEditor").then((m) => ({ default: m.V3WebsiteEditor })),
);

function LoadingEditor() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-surface-page text-web-small text-text-muted">
      Loading editor…
    </div>
  );
}

export default function EditorPage() {
  const { websiteId = "" } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const userId = user?.id ?? null;

  const loaded = useMemo<LoadResult>(() => {
    const store = browserStore();
    if (!canAccountAccessLocalWebsite(store, websiteId, userId)) {
      return { kind: "missing" };
    }
    return loadWebsite(store, websiteId);
  }, [websiteId, userId]);
  const needsLegacyUpgrade = loaded.kind === "legacy-v2";
  const [upgradedState, setUpgradedState] = useState<{ forId: string; result: LegacyUpgradeResult } | null>(null);

  useEffect(() => {
    if (!needsLegacyUpgrade) return;
    const result = upgradeStoredWebsiteV2ToV3(browserStore(), websiteId);
    setUpgradedState((prev) => {
      if (prev && prev.forId === websiteId && prev.result.status === "upgraded" && result.status === "already-v3") {
        return prev;
      }
      return { forId: websiteId, result };
    });
  }, [needsLegacyUpgrade, websiteId]);

  switch (loaded.kind) {
    case "ok": {
      const v3Doc = loaded.doc;
      const savedAt = new Date(loaded.updatedAt);
      return (
        <Suspense fallback={<LoadingEditor />}>
          <LazyV3WebsiteEditor
            key={websiteId}
            createInitialDoc={() => v3Doc}
            persistence={{ websiteId, savedAt }}
            notice={notice}
          />
        </Suspense>
      );
    }
    case "legacy-v2": {
      const activeUpgrade = upgradedState && upgradedState.forId === websiteId ? upgradedState.result : null;
      if (!activeUpgrade) return <LoadingEditor />;

      if (activeUpgrade.status === "upgraded" || activeUpgrade.status === "already-v3") {
        const v3Doc = activeUpgrade.doc;
        const savedAt = new Date(activeUpgrade.updatedAt);
        const resolvedNotice =
          notice ??
          (activeUpgrade.status === "upgraded"
            ? "Upgraded to the unified editor. A backup of your previous version is saved in browser recovery."
            : undefined);
        return (
          <Suspense fallback={<LoadingEditor />}>
            <LazyV3WebsiteEditor
              key={websiteId}
              createInitialDoc={() => v3Doc}
              persistence={{ websiteId, savedAt }}
              notice={resolvedNotice}
            />
          </Suspense>
        );
      }

      const details =
        activeUpgrade.status === "unsupported"
          ? activeUpgrade.limitations
          : [activeUpgrade.message];

      return (
        <WebsiteRecoveryScreen
          variant="legacy-unsupported"
          websiteId={websiteId}
          raw={loaded.raw}
          details={details}
        />
      );
    }
    case "missing":
      return <WebsiteRecoveryScreen variant="not-found" websiteId={websiteId} />;
    case "unavailable":
      return <WebsiteRecoveryScreen variant="unavailable" />;
    case "unsupported-version":
      return <WebsiteRecoveryScreen variant="unsupported" websiteId={websiteId} raw={loaded.raw} />;
    case "invalid":
      return <WebsiteRecoveryScreen variant="invalid" websiteId={websiteId} raw={loaded.raw} />;
  }
}
