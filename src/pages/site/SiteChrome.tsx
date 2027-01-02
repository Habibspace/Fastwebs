// Fastwebs marketing chrome: one responsive header and footer shared by every public page.
// Desktop: logo, links and action on one row. Phone: logo and action on one row, links below it.

import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as SubframeCore from "@subframe/core";
import {
  FeatherCheck,
  FeatherChevronDown,
  FeatherEdit2,
  FeatherLayoutGrid,
  FeatherLogOut,
  FeatherMoon,
  FeatherSun,
  FeatherUser,
  FeatherX,
} from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Alert, Dialog, DropdownMenu, Primitives_Button } from "@/ui";
import { useAuth } from "@/auth/useAuth";
import {
  MAX_DISPLAY_NAME_LENGTH,
  resolveUserDisplayInfo,
  validateDisplayNameForSave,
} from "@/auth/userDisplayName";
import { usePlatformTheme } from "@/theme/platformThemeContext";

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

export function PlatformThemeIconButton({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = usePlatformTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${className}`}
    >
      {isDark ? (
        <FeatherMoon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      ) : (
        <FeatherSun className="h-3.5 w-3.5 shrink-0" aria-hidden />
      )}
    </button>
  );
}

export function PlatformThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = usePlatformTheme();

  const btnClass = `inline-flex cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
    compact ? "h-7 w-7" : "h-8 w-8"
  }`;

  return (
    <div role="group" aria-label="Appearance" className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label="Light theme"
        title="Light theme"
        aria-pressed={theme === "light"}
        onClick={() => setTheme("light")}
        className={`${btnClass} ${
          theme === "light"
            ? "bg-surface-muted text-text-primary"
            : "text-text-muted hover:bg-surface-subtle hover:text-text-primary"
        }`}
      >
        <FeatherSun className="h-3.5 w-3.5 shrink-0" aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Dark theme"
        title="Dark theme"
        aria-pressed={theme === "dark"}
        onClick={() => setTheme("dark")}
        className={`${btnClass} ${
          theme === "dark"
            ? "bg-surface-muted text-text-primary"
            : "text-text-muted hover:bg-surface-subtle hover:text-text-primary"
        }`}
      >
        <FeatherMoon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      </button>
    </div>
  );
}

export function AccountMenu({
  showDashboardLink = true,
  onSignOutError,
}: {
  showDashboardLink?: boolean;
  onSignOutError?: (message: string) => void;
}) {
  const navigate = useNavigate();
  const { user, signOut, updateDisplayName } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const cancelSignOutRef = useRef<HTMLButtonElement | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  if (!user) return null;

  const displayInfo = resolveUserDisplayInfo(user);

  const startEditingName = () => {
    setNameError(null);
    setDraftName(displayInfo.source === "fallback" ? "" : displayInfo.displayName);
    setEditingName(true);
    requestAnimationFrame(() => {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    });
  };

  const cancelEditingName = () => {
    setNameError(null);
    setEditingName(false);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    const validation = validateDisplayNameForSave(draftName);
    if (!validation.ok) {
      setNameError(validation.error);
      nameInputRef.current?.focus();
      return;
    }
    if (displayInfo.isCustom && validation.value === displayInfo.displayName) {
      setEditingName(false);
      return;
    }
    setSavingName(true);
    const res = await updateDisplayName(validation.value);
    setSavingName(false);
    if (!res.ok) {
      setNameError(res.error);
      nameInputRef.current?.focus();
      return;
    }
    setEditingName(false);
  };

  const openSignOutConfirm = () => {
    setSignOutError(null);
    setConfirmSignOutOpen(true);
  };

  const handleSignOut = async () => {
    setSignOutError(null);
    setSigningOut(true);
    const res = await signOut();
    setSigningOut(false);
    if (!res.ok) {
      setSignOutError(res.error);
      onSignOutError?.(res.error);
      return;
    }
    setConfirmSignOutOpen(false);
    navigate("/", { replace: true });
  };

  return (
    <>
      <SubframeCore.DropdownMenu.Root
      onOpenChange={(open) => {
        if (!open) {
          setEditingName(false);
          setNameError(null);
        }
      }}
    >
      <SubframeCore.DropdownMenu.Trigger asChild={true}>
        <button
          type="button"
          aria-label={`Account menu (${displayInfo.displayName})`}
          disabled={signingOut}
          className="group inline-flex h-11 max-w-[196px] cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-web-small font-web-small text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring mobile:h-9 mobile:w-9 mobile:max-w-none mobile:justify-center mobile:px-0"
        >
          <FeatherUser className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate font-medium text-text-primary mobile:hidden">{displayInfo.displayName}</span>
          <FeatherChevronDown
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] group-data-[state=open]:rotate-180 motion-reduce:transition-none mobile:hidden"
            aria-hidden
          />
        </button>
      </SubframeCore.DropdownMenu.Trigger>
      <SubframeCore.DropdownMenu.Portal>
        <SubframeCore.DropdownMenu.Content side="bottom" align="end" sideOffset={6} asChild={true}>
          <DropdownMenu className="fw-dropdown-motion min-w-[260px] max-w-[300px]">
            <div className="flex w-full flex-col gap-0.5 px-1 py-1.5">
              <div className="flex w-full items-start gap-1">
                {editingName ? (
                  <form
                    className="flex min-w-0 flex-1 flex-col gap-1 pl-1"
                    onSubmit={handleSaveName}
                    onKeyDown={(e) => e.stopPropagation()}
                    noValidate
                  >
                    <div className="flex w-full items-center gap-1">
                      <input
                        ref={nameInputRef}
                        type="text"
                        aria-label="Display name"
                        autoComplete="name"
                        maxLength={MAX_DISPLAY_NAME_LENGTH}
                        placeholder="Your name"
                        value={draftName}
                        disabled={savingName}
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          if (nameError) setNameError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.preventDefault();
                            e.stopPropagation();
                            cancelEditingName();
                            return;
                          }
                          e.stopPropagation();
                        }}
                        className="h-7 min-w-0 flex-1 rounded-md border border-solid border-border-strong bg-surface-page px-2 text-web-small font-medium text-text-primary outline-none focus:border-focus-ring"
                      />
                      <button
                        type="submit"
                        aria-label="Save display name"
                        disabled={savingName}
                        onMouseDown={(e) => e.preventDefault()}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-solid border-border-subtle bg-surface-page text-text-primary transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
                      >
                        <FeatherCheck className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel editing display name"
                        disabled={savingName}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={cancelEditingName}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-solid border-border-subtle bg-surface-page text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
                      >
                        <FeatherX className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    {nameError ? (
                      <span className="px-0.5 text-[11px] leading-4 text-error-700 dark:text-error-300">
                        {nameError}
                      </span>
                    ) : null}
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={startEditingName}
                    aria-label={`Edit display name (${displayInfo.displayName})`}
                    className="group/name flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-md border border-solid border-transparent px-2 py-1 text-left transition-colors hover:border-border-subtle hover:bg-surface-subtle focus-visible:border-border-strong focus-visible:bg-surface-subtle focus-visible:outline-none"
                  >
                    <span className="min-w-0 truncate text-web-small font-medium text-text-primary">
                      {displayInfo.displayName}
                    </span>
                    <FeatherEdit2
                      className="h-3.5 w-3.5 shrink-0 text-text-muted opacity-0 transition-opacity group-hover/name:opacity-100 group-focus-visible/name:opacity-100"
                      aria-hidden
                    />
                  </button>
                )}
                <PlatformThemeIconButton />
              </div>
              {displayInfo.email ? (
                <span className="truncate px-2 text-[12px] leading-4 text-text-muted">{displayInfo.email}</span>
              ) : null}
            </div>
            <DropdownMenu.DropdownDivider />
            {showDashboardLink ? (
              <DropdownMenu.DropdownItem icon={<FeatherLayoutGrid />} onSelect={() => navigate("/dashboard")}>
                Dashboard
              </DropdownMenu.DropdownItem>
            ) : null}
            <DropdownMenu.DropdownItem icon={<FeatherLogOut />} onSelect={openSignOutConfirm}>
              Log out
            </DropdownMenu.DropdownItem>
          </DropdownMenu>
        </SubframeCore.DropdownMenu.Content>
      </SubframeCore.DropdownMenu.Portal>
      </SubframeCore.DropdownMenu.Root>

      <Dialog
        open={confirmSignOutOpen}
        onOpenChange={(open) => {
          if (!signingOut) {
            setConfirmSignOutOpen(open);
            if (!open) setSignOutError(null);
          }
        }}
        className="z-[100]"
      >
        <Dialog.Content
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="signout-dialog-title"
          aria-describedby="signout-dialog-description"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            requestAnimationFrame(() => {
              cancelSignOutRef.current?.focus({ preventScroll: true });
            });
          }}
          className="w-[400px] max-w-[calc(100vw-2rem)] gap-0 rounded-2xl border-border-subtle bg-surface-page p-6 shadow-overlay mobile:p-5"
        >
          <div className="flex w-full flex-col gap-5">
            <div className="flex items-start gap-3.5">
              <div
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-solid border-border-subtle bg-surface-subtle text-text-primary"
              >
                <FeatherLogOut className="h-4.5 w-4.5" />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <h2
                  id="signout-dialog-title"
                  className="text-web-heading-4 font-web-heading-4 text-text-primary"
                >
                  Log out of Fastwebs?
                </h2>
                <p
                  id="signout-dialog-description"
                  className="text-web-small font-web-small text-text-secondary"
                >
                  {displayInfo.email ? (
                    <>
                      You&apos;ll need to sign in again as{" "}
                      <span className="font-medium text-text-primary">{displayInfo.email}</span> to
                      access your dashboard and saved sites.
                    </>
                  ) : (
                    "You'll need to sign in again to access your dashboard and saved sites."
                  )}
                </p>
              </div>
            </div>

            {signOutError ? <Alert variant="error" title={signOutError} /> : null}

            <div className="flex items-center justify-end gap-2">
              <Primitives_Button
                ref={cancelSignOutRef}
                type="button"
                variant="outline"
                size="small"
                disabled={signingOut}
                onClick={() => {
                  setConfirmSignOutOpen(false);
                  setSignOutError(null);
                }}
              >
                Cancel
              </Primitives_Button>
              <Primitives_Button
                type="button"
                variant="primary"
                size="small"
                loading={signingOut}
                disabled={signingOut}
                onClick={handleSignOut}
              >
                Log out
              </Primitives_Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog>
    </>
  );
}

export function SiteHeader() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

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

        <div className="flex items-center">
          {loading ? (
            <div className="h-11 w-[76px] rounded-lg bg-surface-subtle mobile:h-9" aria-hidden />
          ) : user ? (
            <AccountMenu />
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
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 mobile:w-full mobile:justify-between mobile:gap-x-6">
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-8 gap-y-3 mobile:gap-x-6">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </Link>
            ))}
          </nav>
          <PlatformThemeIconButton />
        </div>
      </div>
    </footer>
  );
}
