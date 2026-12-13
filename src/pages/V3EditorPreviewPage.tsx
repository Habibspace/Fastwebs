// Controlled development entry point for the v3 Customer Editor foundation.
// Materializes an independent WebsiteDocumentV3 instance (Maison by default; ?blueprint=alder optional)
// without writing to storage or altering existing v2 editor routes.

import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { V3WebsiteEditor } from "../site/editor/v3/V3WebsiteEditor";
import { createDemoStudioDocument } from "../site/v3/demoBlueprint";
import { createMaisonWebsiteDocument } from "../site/v3/maisonBlueprint";

export default function V3EditorPreviewPage() {
  const [searchParams] = useSearchParams();
  const blueprintParam = searchParams.get("blueprint");

  const createInitialDoc = useCallback(() => {
    if (blueprintParam === "alder" || blueprintParam === "alder-atelier") {
      return createDemoStudioDocument();
    }
    return createMaisonWebsiteDocument();
  }, [blueprintParam]);

  return (
    <V3WebsiteEditor
      key={blueprintParam ?? "maison"}
      createInitialDoc={createInitialDoc}
    />
  );
}
