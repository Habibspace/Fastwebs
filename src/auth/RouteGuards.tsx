import React from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "./useAuth";
import { DEFAULT_AUTH_REDIRECT, evaluateAuthGuard, sanitizeReturnTo } from "./redirectSafety";

function AuthLoadingShell() {
  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page px-6"
      role="status"
      aria-busy="true"
      aria-label="Checking session"
    >
      <BrandLogo variant="icon" tone="auto" size="md" alt="" />
      <div className="flex items-center gap-2 text-web-small font-web-small text-text-muted">
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-solid border-brand-600 border-t-transparent motion-reduce:animate-none"
        />
        <span>Verifying session…</span>
      </div>
    </div>
  );
}

/**
 * Protects authenticated routes (/dashboard, /editor, /websites/new, /websites/:websiteId/preview, etc.).
 * Shows a clean loading shell during initial session check (zero protected content flash, zero redirect loops)
 * and redirects unauthenticated visitors to /signin?redirect=<encoded destination>.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  const decision = evaluateAuthGuard({
    loading,
    authenticated: Boolean(user),
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
  });

  if (decision.action === "loading") {
    return <AuthLoadingShell />;
  }
  if (decision.action === "redirect") {
    return <Navigate to={decision.to} replace />;
  }
  return <>{children}</>;
}

/**
 * Prevents already signed-in users from seeing /signin unless they are actively completing password recovery.
 */
export function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
  const { user, loading, recoveryPending } = useAuth();
  const [searchParams] = useSearchParams();

  if (loading) {
    return <AuthLoadingShell />;
  }
  if (user && !recoveryPending) {
    const target = sanitizeReturnTo(searchParams.get("redirect"), DEFAULT_AUTH_REDIRECT);
    return <Navigate to={target} replace />;
  }
  return <>{children}</>;
}
