// /draft#fw1.…  A draft snapshot a freelancer shared: the website as it was saved when the link was made.
//
// The whole website is in the address (after "#", which browsers never send to a server). Nothing is read from this
// browser's storage, so the page shows the same thing on any computer. The snapshot is checked before it is shown;
// a damaged, tampered or unsupported link says so instead. The site is frozen: it cannot be updated or revoked.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SiteView } from "@/site/SiteView";
import { openSnapshot } from "@/site/snapshot";
import { useIsPhone } from "@/site/useIsPhone";
import { useVisitorTheme } from "@/site/useVisitorTheme";
import { effectiveTheme, websiteScope, withVisitorTheme } from "@/site/visitorTheme";
import type { SiteLinkTarget } from "@/site/render";
import type { SiteDocument } from "@/site/types";

type View = { kind: "loading" } | { kind: "ready"; doc: SiteDocument; sharedAt: string } | { kind: "error"; reason: string };

function readHash(): string {
  return window.location.hash;
}

export default function DraftPreviewPage() {
  const [hash, setHash] = useState(readHash);
  const [view, setView] = useState<View>({ kind: "loading" });
  const phone = useIsPhone();

  // A different address in this tab (for example a pasted link) shows that snapshot instead.
  useEffect(() => {
    const onHash = () => setHash(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    let live = true;
    openSnapshot(hash).then((result) => {
      if (!live) return;
      setView(result.ok ? { kind: "ready", doc: result.doc, sharedAt: result.sharedAt } : { kind: "error", reason: result.reason });
    });
    return () => {
      live = false;
    };
  }, [hash]);

  const doc = view.kind === "ready" ? view.doc : null;
  // The visitor's light/dark choice, as on the concept page. Only changes how the snapshot is shown.
  // Keyed by the website the draft came from, so it shares a preference with that website's editor preview only.
  const visitor = useVisitorTheme(doc ? websiteScope(doc.websiteId) : null);

  if (view.kind === "loading" || !doc) {
    if (view.kind === "error") return <Unavailable reason={view.reason} />;
    return <div className="min-h-screen w-full bg-surface-page" aria-busy="true" />;
  }

  const onLink = (target: SiteLinkTarget) => {
    // Sections of this page scroll into view. Links to other pages are not part of a snapshot.
    if (target.section && !target.page) {
      document
        .querySelector<HTMLElement>(`[data-section-id="${CSS.escape(target.section)}"]`)
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const current = effectiveTheme(doc, visitor.theme);
  const shared = new Date(view.kind === "ready" ? view.sharedAt : "");
  const sharedLabel = Number.isNaN(shared.getTime()) ? "" : ` on ${shared.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      <div className="flex w-full items-center justify-between gap-3 border-b border-solid border-border-subtle bg-surface-subtle px-4 py-2 text-web-small font-web-small text-text-secondary">
        <span>
          Draft shared{sharedLabel}. A frozen copy: it can't be updated or revoked.
        </span>
        <Link to="/" className="whitespace-nowrap text-text-primary hover:underline">
          Made with Fastwebs
        </Link>
      </div>
      <SiteView
        doc={withVisitorTheme(doc, visitor.theme)}
        viewport={phone ? "mobile" : "desktop"}
        onLink={onLink}
        visitorTheme={{ theme: current, onToggle: () => visitor.toggle(current) }}
      />
    </div>
  );
}

function Unavailable({ reason }: { reason: string }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">This draft can't be opened</span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">{reason}</span>
      <Link to="/" className="text-web-small font-web-small text-text-link hover:underline">
        Fastwebs
      </Link>
    </div>
  );
}
