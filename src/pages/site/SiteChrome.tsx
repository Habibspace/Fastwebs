// Fastwebs marketing chrome: one responsive header and footer shared by every public page.
// Desktop: logo, links and action on one row. Phone: logo and action on one row, links below it.

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as SubframeCore from "@subframe/core";
import { FeatherChevronDown, FeatherLayoutGrid, FeatherLogOut, FeatherUser } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { DropdownMenu, Primitives_Button } from "@/ui";
import { useAuth } from "@/auth/useAuth";

const MAIN_LINKS = [
  { to: "/features", label: "Features" },
  { to: "/templates", label: "Templates" },
];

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
    <Link
      to="/"
      aria-label="Fastwebs"
      className="inline-flex shrink-0 items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <BrandLogo variant="full" tone="auto" size="md" alt="" />
    </Link>
  );
}

export function SiteHeader() {
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const fullName =
    typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const accountLabel = fullName || user?.email || "Account";

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    navigate("/", { replace: true });
  };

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

        <div className="flex items-center gap-2">
          <Primitives_Button
            variant="outline"
            size="medium"
            onClick={() => navigate("/dashboard")}
            className="mobile:h-9 mobile:px-3"
          >
            Dashboard
          </Primitives_Button>

          {loading ? (
            <div className="h-11 w-[76px] rounded-lg bg-surface-subtle mobile:h-9" aria-hidden />
          ) : user ? (
            <SubframeCore.DropdownMenu.Root>
              <SubframeCore.DropdownMenu.Trigger asChild={true}>
                <button
                  type="button"
                  aria-label="Account menu"
                  disabled={signingOut}
                  className="inline-flex h-11 max-w-[180px] cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-web-small font-web-small text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring mobile:h-9 mobile:w-9 mobile:max-w-none mobile:justify-center mobile:px-0"
                >
                  <FeatherUser className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate mobile:hidden">{accountLabel}</span>
                  <FeatherChevronDown className="h-3.5 w-3.5 shrink-0 mobile:hidden" aria-hidden />
                </button>
              </SubframeCore.DropdownMenu.Trigger>
              <SubframeCore.DropdownMenu.Portal>
                <SubframeCore.DropdownMenu.Content side="bottom" align="end" sideOffset={6} asChild={true}>
                  <DropdownMenu>
                    {user.email ? (
                      <>
                        <div className="max-w-[220px] truncate px-3 py-2 text-web-small font-web-small text-text-muted">
                          {user.email}
                        </div>
                        <DropdownMenu.DropdownDivider />
                      </>
                    ) : null}
                    <DropdownMenu.DropdownItem icon={<FeatherLayoutGrid />} onSelect={() => navigate("/dashboard")}>
                      Dashboard
                    </DropdownMenu.DropdownItem>
                    <DropdownMenu.DropdownItem icon={<FeatherLogOut />} onSelect={handleSignOut}>
                      Log out
                    </DropdownMenu.DropdownItem>
                  </DropdownMenu>
                </SubframeCore.DropdownMenu.Content>
              </SubframeCore.DropdownMenu.Portal>
            </SubframeCore.DropdownMenu.Root>
          ) : (
            <Primitives_Button
              variant="primary"
              size="medium"
              onClick={() => navigate("/signin")}
              className="mobile:h-9 mobile:px-3"
            >
              Sign in
            </Primitives_Button>
          )}
        </div>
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
        <div className="flex flex-col items-start gap-2.5">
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
