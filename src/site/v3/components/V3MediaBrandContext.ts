import { createContext } from "react";
import type { BrandV3 } from "../types";

/** Interpolate media descriptions from the same document as visible brand copy. */
export const V3MediaBrandContext = createContext<BrandV3 | null>(null);
