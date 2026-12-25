import { useEffect, type ReactNode, type RefObject } from "react";
import { useLocation } from "react-router-dom";
import { installVisitorMomentum } from "./visitorMomentum";

/** Explicit visitor route boundary. Never mount in editor or dashboard routes. */
export function VisitorMomentum({
  frame, children,
}: { frame?: RefObject<HTMLIFrameElement | null>; children?: ReactNode }) {
  const { pathname, hash } = useLocation();
  useEffect(() => installVisitorMomentum(window, frame?.current), [pathname, hash, frame]);
  return children ?? null;
}
