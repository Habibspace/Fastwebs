// Fastwebs marketing chrome: one responsive header and footer shared by every public page.
// Desktop: logo, links and action on one row. Phone: logo and action on one row, links below it.

import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Primitives_Button } from "@/ui/components/Primitives_Button";

const MAIN_LINKS = [
  { to: "/features", label: "Features" },
  { to: "/templates", label: "Templates" },
];

// The header shows the public pages only. Signed-in users reach the dashboard from their profile menu.
const HEADER_LINKS = MAIN_LINKS;

const FOOTER_LINKS = [
  ...MAIN_LINKS,
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
];

const linkClass =
  "whitespace-nowrap text-web-body font-web-body text-text-secondary transition-colors hover:text-text-primary";

function Logo() {
  return (
    <Link to="/" className="whitespace-nowrap text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80">
      Fastwebs
    </Link>
  );
}

export function SiteHeader() {
  const navigate = useNavigate();
  return (
    <header className="flex w-full flex-col items-center border-b border-solid border-border-subtle bg-surface-page">
      <div className="flex w-full max-w-[1200px] items-center justify-between gap-4 px-6 py-4 mobile:px-4">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-8 mobile:hidden">
          {HEADER_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Primitives_Button variant="outline" size="medium" onClick={() => navigate("/signin")}>
          Sign in
        </Primitives_Button>
      </div>
      <nav
        aria-label="Main"
        className="hidden w-full max-w-[1200px] items-center gap-6 overflow-x-auto px-4 pb-3 mobile:flex"
      >
        {HEADER_LINKS.map((l) => (
          <Link key={l.to} to={l.to} className={linkClass}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="flex w-full flex-col items-center border-t border-solid border-border-subtle bg-surface-page">
      <div className="flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-x-10 gap-y-6 px-6 py-10 mobile:flex-col mobile:items-start mobile:px-4 mobile:py-8">
        <div className="flex flex-col items-start gap-1">
          <Logo />
          <span className="text-web-small font-web-small text-text-muted">© 2026 Fastwebs. All rights reserved.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-8 gap-y-3 mobile:gap-x-6">
          {FOOTER_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
