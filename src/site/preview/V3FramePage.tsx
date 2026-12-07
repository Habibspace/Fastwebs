// Production isolated iframe target for the v3 customer editor preview (/v3-frame).
// Receives the active WebsiteDocumentV3 via postMessage from V3PreviewFrame without bundling dev workbenches.

import { V3FrameHost } from "../v3/preview/V3FrameHost";

export default function V3FramePage() {
  return <V3FrameHost />;
}
