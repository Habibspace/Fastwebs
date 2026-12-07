// Handles Supabase authentication callbacks at /auth/callback:
// - Google OAuth PKCE (?code=...)
// - Email confirmation (?code=... or ?token_hash=...&type=signup|email)
// - Password recovery (?code=..., ?token_hash=...&type=recovery, or #access_token=...&type=recovery)
// Deduplicates async token/code exchange per URL so React StrictMode never double-exchanges a single-use PKCE code.

import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { EmailOtpType } from "@supabase/supabase-js";
import { FeatherCheckCircle2, FeatherEye, FeatherEyeOff } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Alert, Loader, Primitives_Button, Primitives_FormField } from "@/ui";
import { SiteLayout } from "@/pages/site/SiteLayout";
import { formatAuthError } from "@/auth/authErrors";
import { consumePendingReturnTo, DEFAULT_AUTH_REDIRECT } from "@/auth/redirectSafety";
import { supabase, supabaseConfigError } from "@/auth/supabaseClient";
import { useAuth } from "@/auth/useAuth";

type CallbackOutcome =
  | { status: "recovery" }
  | { status: "signed-in" }
  | { status: "error"; message: string };

const OTP_TYPES = new Set<EmailOtpType>(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

// Prevent React StrictMode double-mount from exchanging single-use PKCE codes twice.
const inFlightExchanges = new Map<string, Promise<CallbackOutcome>>();

function processCallbackUrl(href: string): Promise<CallbackOutcome> {
  const existing = inFlightExchanges.get(href);
  if (existing) return existing;

  const promise = (async (): Promise<CallbackOutcome> => {
    if (!supabase) {
      return { status: "error", message: supabaseConfigError ?? "Authentication is unavailable." };
    }

    const url = new URL(href);
    const query = url.searchParams;
    const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : url.hash);

    const errDesc = query.get("error_description") || hashParams.get("error_description");
    const errCode = query.get("error") || hashParams.get("error");
    if (errDesc || errCode) {
      return {
        status: "error",
        message: formatAuthError(errDesc || errCode, "Authentication could not be completed."),
      };
    }

    const typeHint = (query.get("type") || hashParams.get("type") || "").toLowerCase();
    const code = query.get("code");

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return {
          status: "error",
          message: formatAuthError(error, "This authentication link has expired or is invalid."),
        };
      }
      return { status: typeHint === "recovery" ? "recovery" : "signed-in" };
    }

    const tokenHash = query.get("token_hash");
    if (tokenHash && OTP_TYPES.has(typeHint as EmailOtpType)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: typeHint as EmailOtpType,
      });
      if (error) {
        return {
          status: "error",
          message: formatAuthError(error, "This verification link has expired or is invalid."),
        };
      }
      return { status: typeHint === "recovery" ? "recovery" : "signed-in" };
    }

    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) {
        return {
          status: "error",
          message: formatAuthError(error, "Unable to restore your authentication session."),
        };
      }
      return { status: typeHint === "recovery" ? "recovery" : "signed-in" };
    }

    const { data } = await supabase.auth.getSession();
    if (data.session) {
      return { status: typeHint === "recovery" ? "recovery" : "signed-in" };
    }

    return {
      status: "error",
      message: "No active authentication request was found. Please sign in again.",
    };
  })();

  inFlightExchanges.set(href, promise);
  return promise;
}

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const { recoveryPending, updatePassword } = useAuth();
  const [outcome, setOutcome] = useState<CallbackOutcome | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updatedDone, setUpdatedDone] = useState(false);

  useEffect(() => {
    let active = true;
    const href = window.location.href;

    processCallbackUrl(href).then((result) => {
      if (!active) return;
      // Clean sensitive tokens/codes out of the browser URL bar once processed.
      window.history.replaceState({}, "", "/auth/callback");
      setOutcome(result);
    });

    return () => {
      active = false;
    };
  }, []);

  const isRecovery = outcome?.status === "recovery" || recoveryPending;

  useEffect(() => {
    if (!outcome || outcome.status !== "signed-in" || isRecovery) return;
    const target = consumePendingReturnTo(undefined, DEFAULT_AUTH_REDIRECT);
    navigate(target, { replace: true });
  }, [outcome, isRecovery, navigate]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (newPassword.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    setUpdating(true);
    const res = await updatePassword(newPassword);
    setUpdating(false);

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setUpdatedDone(true);
    setTimeout(() => {
      navigate(DEFAULT_AUTH_REDIRECT, { replace: true });
    }, 900);
  };

  if (isRecovery) {
    return (
      <SiteLayout>
        <section className="flex w-full max-w-[440px] flex-col items-stretch gap-6 px-6 py-16 mobile:px-4 mobile:py-10">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <BrandLogo variant="icon" tone="auto" size="md" alt="" className="mb-1" />
            <h1 className="text-web-heading-2 font-web-heading-2 text-text-primary">Set new password</h1>
            <p className="text-web-body font-web-body text-text-secondary">
              Choose a new password for your Fastwebs account.
            </p>
          </div>

          {formError ? <Alert variant="error" title={formError} /> : null}
          {updatedDone ? (
            <Alert
              variant="success"
              icon={<FeatherCheckCircle2 />}
              title="Password updated"
              description="Taking you to your dashboard…"
            />
          ) : null}

          <form
            className="flex flex-col gap-4 rounded-xl border border-solid border-border-subtle bg-surface-page p-6 shadow-sm"
            onSubmit={handleUpdatePassword}
            noValidate
          >
            <Primitives_FormField
              label="New password"
              helpText="Minimum 8 characters"
              iconRight={
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowPassword((prev) => !prev);
                  }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary"
                >
                  {showPassword ? <FeatherEyeOff className="h-4 w-4" /> : <FeatherEye className="h-4 w-4" />}
                </button>
              }
            >
              <Primitives_FormField.Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={updating || updatedDone}
              />
            </Primitives_FormField>

            <Primitives_FormField label="Confirm new password">
              <Primitives_FormField.Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={updating || updatedDone}
              />
            </Primitives_FormField>

            <Primitives_Button
              variant="primary"
              size="large"
              type="submit"
              loading={updating}
              disabled={updating || updatedDone}
              className="mt-1 w-full"
            >
              Update password
            </Primitives_Button>
          </form>
        </section>
      </SiteLayout>
    );
  }

  if (outcome?.status === "error") {
    return (
      <SiteLayout>
        <section className="flex w-full max-w-[440px] flex-col items-stretch gap-6 px-6 py-20 mobile:px-4 mobile:py-12">
          <div className="flex flex-col items-center gap-3 text-center">
            <BrandLogo variant="icon" tone="auto" size="md" alt="" className="mb-1" />
            <h1 className="text-web-heading-2 font-web-heading-2 text-text-primary">Sign-in link unavailable</h1>
            <p className="text-web-body font-web-body text-text-secondary">{outcome.message}</p>
          </div>
          <div className="flex flex-col items-center gap-3">
            <Link to="/signin" className="w-full">
              <Primitives_Button variant="primary" size="large" className="w-full">
                Back to sign in
              </Primitives_Button>
            </Link>
            <Link to="/" className="text-web-small font-web-small text-text-muted hover:text-text-primary">
              Return home
            </Link>
          </div>
        </section>
      </SiteLayout>
    );
  }

  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page px-6"
      aria-busy="true"
    >
      <BrandLogo variant="icon" tone="auto" size="md" alt="" />
      <div className="flex items-center gap-2 text-web-small font-web-small text-text-muted">
        <Loader size="small" />
        <span>Completing sign in…</span>
      </div>
    </div>
  );
}
