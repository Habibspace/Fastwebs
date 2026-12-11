/** Customer Pages workspace. Uses the existing V3 document/history/operations. */
import { useEffect, useRef, useState } from "react";
import {
  addPage,
  duplicatePage,
  removePage,
  reorderPages,
  updatePage,
  MAX_PAGES_V3,
  type WebsiteDocumentV3,
} from "../../v3";
import type { V3Commit } from "./useV3Document";
import {
  findPageReferences,
  normalizePageTitle,
  uniquePageSlug,
  validatePageDetails,
} from "./pageWorkspace";

interface Props {
  doc: WebsiteDocumentV3;
  activePageId: string;
  commit: V3Commit;
  onSelectPage: (pageId: string) => void;
  createRequestNonce?: number;
}

const control =
  "h-9 w-full rounded-lg border border-solid border-neutral-300 bg-surface-page px-3 text-[13px] text-text-primary focus:border-focus-ring focus:outline-none disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed";

const action =
  "shrink-0 whitespace-nowrap rounded-md border border-solid border-border-subtle bg-surface-page px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:border-neutral-300 hover:text-text-primary disabled:opacity-35 disabled:cursor-not-allowed";

export function V3PagesPanel({
  doc,
  activePageId,
  commit,
  onSelectPage,
  createRequestNonce = 0,
}: Props) {
  const page =
    doc.pages.find((p) => p.id === activePageId) ?? doc.pages[0];
  const isHome = page?.id === doc.homePageId;

  const [creating, setCreating] = useState(createRequestNonce > 0);
  const [prevCreateNonce, setPrevCreateNonce] = useState(createRequestNonce);
  const [newTitle, setNewTitle] = useState("");
  const [title, setTitle] = useState(page?.title ?? "");
  const [slug, setSlug] = useState(page?.slug ?? "");
  const [editing, setEditing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const newTitleInputRef = useRef<HTMLInputElement | null>(null);

  if (createRequestNonce !== prevCreateNonce) {
    setPrevCreateNonce(createRequestNonce);
    if (createRequestNonce > 0 && doc.pages.length < MAX_PAGES_V3) {
      setCreating(true);
      setMessage(null);
    }
  }

  useEffect(() => {
    if (!creating) return;
    const raf = requestAnimationFrame(() => {
      newTitleInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [creating, createRequestNonce]);

  const pageKey = `${page?.id ?? ""}\0${page?.title ?? ""}\0${page?.slug ?? ""}`;
  const [prevPageKey, setPrevPageKey] = useState(pageKey);
  if (pageKey !== prevPageKey) {
    setPrevPageKey(pageKey);
    setTitle(page?.title ?? "");
    setSlug(page?.slug ?? "");
    setEditing(false);
    setPendingDelete(false);
    setMessage(null);
  }

  const refs = page ? findPageReferences(doc, page.id) : null;

  const add = () => {
    const trimmed = normalizePageTitle(newTitle);

    if (!trimmed || trimmed.length > 200) {
      setMessage("Enter a page name (up to 200 characters).");
      return;
    }

    if (doc.pages.length >= MAX_PAGES_V3) {
      setMessage("This website has reached its page limit.");
      return;
    }

    const prevIds = new Set(doc.pages.map((p) => p.id));
    const input = {
      title: trimmed,
      slug: uniquePageSlug(doc, trimmed),
    };

    const next = addPage(doc, input);

    if (next === doc) {
      setMessage("The page could not be added. Check its name and try again.");
      return;
    }

    const added = next.pages.find((p) => !prevIds.has(p.id));

    commit(() => next, null);
    setCreating(false);
    setNewTitle("");
    setMessage(null);
    if (added) onSelectPage(added.id);
  };

  const saveDetails = () => {
    if (!page) return;

    const finalTitle = normalizePageTitle(title);
    const finalSlug = isHome ? "/" : slug;
    const error = validatePageDetails(doc, page.id, finalTitle, finalSlug);

    if (error) {
      setMessage(error);
      return;
    }

    const next = updatePage(doc, page.id, {
      title: finalTitle,
      slug: finalSlug,
    });

    if (
      next === doc &&
      (page.title !== finalTitle || page.slug !== finalSlug)
    ) {
      setMessage("These page changes could not be applied.");
      return;
    }

    commit(() => next, null);
    setMessage(null);
    setEditing(false);
  };

  const duplicate = () => {
    if (!page || doc.pages.length >= MAX_PAGES_V3) return;

    const next = duplicatePage(doc, page.id);

    if (next === doc) {
      setMessage("This page could not be duplicated.");
      return;
    }

    const added = next.pages.find(
      (p) => !doc.pages.some((old) => old.id === p.id),
    );

    commit(() => next, null);

    if (added) onSelectPage(added.id);
  };

  const move = (direction: -1 | 1) => {
    if (!page || isHome) return;

    const ids = doc.pages.map((p) => p.id);
    const from = ids.indexOf(page.id);
    const to = from + direction;

    if (from < 1 || to < 1 || to >= ids.length || ids[to] === doc.homePageId) return;

    [ids[from], ids[to]] = [ids[to], ids[from]];

    const next = reorderPages(doc, ids);

    if (next !== doc) commit(() => next, null);
  };

  const remove = () => {
    if (
      !page ||
      isHome ||
      (refs?.total ?? 0) !== 0
    ) return;

    const next = removePage(doc, page.id);

    if (next === doc) {
      setMessage("This page could not be removed.");
      return;
    }

    commit(() => next, null);
    setPendingDelete(false);
    onSelectPage(doc.homePageId);
  };

  return (
    <section
      className="flex w-full flex-col gap-4"
      aria-label="Manage website pages"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-web-heading-4 font-web-heading-4 text-text-primary">
            Pages
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Create and organize your website pages.
          </p>
        </div>

        <button
          type="button"
          className={action}
          disabled={doc.pages.length >= MAX_PAGES_V3}
          onClick={() => {
            setCreating((v) => !v);
            setMessage(null);
          }}
        >
          + New
        </button>
      </div>

      {creating ? (
        <form
          className="rounded-xl border border-solid border-border-subtle bg-surface-page p-3 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <label
            htmlFor="v3-new-page-name"
            className="block text-xs font-medium text-text-secondary"
          >
            Page name
          </label>

          <input
            ref={newTitleInputRef}
            id="v3-new-page-name"
            className={control}
            value={newTitle}
            maxLength={200}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="e.g. Services"
            autoFocus
          />

          <p className="text-xs text-text-muted">
            The page address is generated automatically.
          </p>

          <div className="flex gap-2">
            <button type="submit" className={action}>
              Create page
            </button>

            <button
              type="button"
              className={action}
              onClick={() => {
                setCreating(false);
                setNewTitle("");
                setMessage(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <ol aria-label="Website pages" className="flex flex-col gap-1.5">
        {doc.pages.map((item) => {
          const active = item.id === page?.id;

          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onSelectPage(item.id)}
                className={`flex w-full items-center gap-2 rounded-lg border border-solid px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-neutral-400 bg-surface-page shadow-sm"
                    : "border-border-subtle bg-surface-page/70 hover:border-neutral-300"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-text-primary">
                    {item.title}
                  </span>

                  <span className="block truncate text-[11px] text-text-muted">
                    {item.slug === "/" ? "/ (home)" : item.slug}
                  </span>
                </span>

                {item.id === doc.homePageId ? (
                  <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-text-muted">
                    Home
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>

      {page ? (
        <div className="rounded-xl border border-solid border-border-subtle bg-surface-page p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-text-primary">
              {page.title}
            </h3>

            <button
              type="button"
              className={action}
              onClick={() => {
                setEditing((v) => !v);
                setMessage(null);
              }}
            >
              {editing ? "Close" : "Edit"}
            </button>
          </div>

          {editing ? (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                saveDetails();
              }}
            >
              <label
                htmlFor="v3-page-title"
                className="block text-xs text-text-secondary"
              >
                Page name
              </label>

              <input
                id="v3-page-title"
                className={control}
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
              />

              <label
                htmlFor="v3-page-url"
                className="block text-xs text-text-secondary"
              >
                Page address
              </label>

              <input
                id="v3-page-url"
                className={control}
                value={isHome ? "/" : slug}
                disabled={isHome}
                onChange={(e) => setSlug(e.target.value)}
                spellCheck={false}
              />

              <p className="text-[11px] leading-4 text-text-muted">
                {isHome
                  ? "The home page always uses / as its address."
                  : "Changing a page address can break previously shared links. Menu labels are managed separately."}
              </p>

              <button type="submit" className={action}>
                Save page
              </button>
            </form>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={action}
              onClick={() => move(-1)}
              disabled={
                isHome ||
                doc.pages.indexOf(page) < 2
              }
            >
              Move up
            </button>

            <button
              type="button"
              className={action}
              onClick={() => move(1)}
              disabled={
                isHome ||
                doc.pages.indexOf(page) === doc.pages.length - 1
              }
            >
              Move down
            </button>

            <button
              type="button"
              className={action}
              onClick={duplicate}
              disabled={doc.pages.length >= MAX_PAGES_V3}
            >
              Duplicate
            </button>

            {!isHome ? (
              <button
                type="button"
                className={`${action} text-error-700`}
                onClick={() => {
                  setPendingDelete((v) => !v);
                  setMessage(null);
                }}
              >
                Delete
              </button>
            ) : null}
          </div>

          {pendingDelete && !isHome ? (
            <div
              role="alertdialog"
              aria-label={`Delete ${page.title}`}
              className="rounded-lg border border-solid border-border-subtle bg-surface-subtle p-3 space-y-2"
            >
              {(refs?.total ?? 0) > 0 ? (
                <p className="text-xs leading-5 text-text-secondary">
                  This page is still referenced in{" "}
                  {refs?.navigation ?? 0} menu links,{" "}
                  {refs?.buttons ?? 0} button links,{" "}
                  {refs?.content ?? 0} content links,{" "}
                  {refs?.mobileAction ?? 0} mobile actions, and{" "}
                  {refs?.pitchBindings ?? 0} quick-edit fields.
                  Update these references before deleting the page.
                </p>
              ) : (
                <p className="text-xs text-text-secondary">
                  Delete this page and its sections?
                  You can undo the change.
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  className={action}
                  onClick={remove}
                  disabled={(refs?.total ?? 0) > 0}
                >
                  Confirm delete
                </button>

                <button
                  type="button"
                  className={action}
                  onClick={() => setPendingDelete(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {message ? (
        <p role="alert" className="text-xs leading-5 text-error-700">
          {message}
        </p>
      ) : null}

      <p className="text-[11px] leading-4 text-text-muted">
        Pages are saved with your website.
        Use Sections to add content to a new page.
      </p>
    </section>
  );
}
