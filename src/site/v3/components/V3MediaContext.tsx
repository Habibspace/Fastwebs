// React provider component for resolving private cloud media URIs (`storage://website-media/...`).
// Lives inside src/site/v3/ so standalone V3 SSR & schema compilation stays self-contained;
// SSR and unauthenticated draft previews work safely with null context.

import type { ReactNode } from "react";
import { V3MediaContext, type V3CloudMediaResolver } from "./useV3Media";

export type { V3CloudMediaResolver, V3MediaUploadResult } from "./useV3Media";

export function V3MediaProvider({
  value,
  children,
}: {
  value: V3CloudMediaResolver | null;
  children: ReactNode;
}) {
  return <V3MediaContext.Provider value={value}>{children}</V3MediaContext.Provider>;
}
