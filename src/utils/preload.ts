// Intent-based module preloading helpers (memoized so hover/focus triggers at most once per session).

let editorPreloadPromise: Promise<unknown> | null = null;

/** Preload editor route + unified V3 editor workspace when the user hovers/focuses Customize or Edit. */
export function preloadEditorModules(): void {
  if (typeof window === "undefined") return;
  if (!editorPreloadPromise) {
    editorPreloadPromise = Promise.all([
      import("@/pages/EditorPage"),
      import("@/site/editor/v3/V3WebsiteEditor"),
      import("@/pages/WebsiteEntryPages"),
    ]).catch(() => {
      editorPreloadPromise = null;
    });
  }
}
