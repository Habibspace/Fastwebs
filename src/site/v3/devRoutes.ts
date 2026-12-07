// Build-time guard and metadata for internal development-only v3 workbenches.
// Production builds (`import.meta.env.DEV === false`) exclude these routes completely.

export interface DevWorkbenchRouteSpec {
  path: string;
  label: string;
}

export const V3_DEV_WORKBENCH_ROUTES: readonly DevWorkbenchRouteSpec[] = [
  { path: "/__v3-preview", label: "Maison & Alder V3 Preview" },
  { path: "/__v3-preview/frame", label: "V3 Preview Frame" },
  { path: "/__section-studio", label: "Section Studio" },
];

export function resolveDevWorkbenchRoutes(isDev: boolean): readonly DevWorkbenchRouteSpec[] {
  return isDev ? V3_DEV_WORKBENCH_ROUTES : [];
}

export function isDevWorkbenchPath(pathname: string, isDev: boolean): boolean {
  if (!isDev) return false;
  const normalized = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  return V3_DEV_WORKBENCH_ROUTES.some((route) => route.path === normalized);
}
