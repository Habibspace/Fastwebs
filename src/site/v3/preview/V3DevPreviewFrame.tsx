// Dev-only isolated iframe target for /__v3-preview/frame (defaults to Maison, optional ?blueprint=alder).

import { useState } from "react";
import { createDemoStudioDocument } from "../demoBlueprint";
import { createMaisonWebsiteDocument } from "../maisonBlueprint";
import type { WebsiteDocumentV3 } from "../types";
import { V3FrameHost } from "./V3FrameHost";

function createInitialFrameDoc(): WebsiteDocumentV3 {
  if (typeof window !== "undefined") {
    const bp = new URLSearchParams(window.location.search).get("blueprint");
    if (bp === "alder" || bp === "alder-atelier") {
      return createDemoStudioDocument();
    }
  }
  return createMaisonWebsiteDocument();
}

export default function V3DevPreviewFrame() {
  const [initialDoc] = useState<WebsiteDocumentV3>(() => createInitialFrameDoc());
  return <V3FrameHost initialDoc={initialDoc} />;
}
