import { useSyncExternalStore } from "react";
import { mediaDeviceAtWidth } from "../artDirection";
import type { MediaDeviceV3 } from "../types";

const listeners = new Set<() => void>();
let queries: MediaQueryList[] = [];
const notify = () => { for (const listener of listeners) listener(); };
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window.matchMedia !== "function") window.addEventListener("resize", notify);
  if (listeners.size === 1 && typeof window.matchMedia === "function") {
    queries = [window.matchMedia("(min-width: 640px)"), window.matchMedia("(min-width: 1024px)")];
    queries.forEach(query => query.addEventListener("change", notify));
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener("resize", notify);
      queries.forEach(query => query.removeEventListener("change", notify));
      queries = [];
    }
  };
}
function snapshot(): MediaDeviceV3 { return typeof window === "undefined" ? "desktop" : mediaDeviceAtWidth(window.innerWidth); }
export function useMediaDevice() { return useSyncExternalStore(subscribe, snapshot, () => "desktop" as const); }
