import React, { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FeatherCheckCircle2, FeatherEye, FeatherEyeOff, FeatherMail } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Alert, Primitives_Button, Primitives_FormField } from "@/ui";
import { SiteLayout } from "@/pages/site/SiteLayout";
import { useAuth } from "@/auth/useAuth";
import { DEFAULT_AUTH_REDIRECT, sanitizeReturnTo } from "@/auth/redirectSafety";

type AuthMode = "signin" | "signup" | "forgot" | "confirm-email";

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.11c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function SignInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    isConfigured,
    configError,
    recoveryPending,
    signInWithPassword,
    signUpWithPassword,
    signInWithGoogle,
    requestPasswordReset,
    resendConfirmation,
    updatePassword,
  } = useAuth();

  const returnTo = useMemo(
    () => sanitizeReturnTo(searchParams.get("redirect"), DEFAULT_AUTH_REDIRECT),
    [searchParams],
  );

  const initialMode: AuthMode = searchParams.get("mode") === "signup"
    ? "signup"
    : searchParams.get("mode") === "forgot"
      ? "forgot"
      : "signin";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword("");
    setConfirmNewPassword("");
    setShowPassword(false);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (recoveryPending) {
      if (password.length < 8) {
        setErrorMsg("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmNewPassword) {
        setErrorMsg("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      const res = await updatePassword(password);
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      navigate(returnTo, { replace: true });
      return;
    }

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg("Enter a valid email address.");
      return;
    }

    if (mode === "forgot") {
      setSubmitting(true);
      const res = await requestPasswordReset(trimmedEmail);
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setSuccessMsg(
        `If an account exists for ${trimmedEmail}, we sent a password reset link. Check your inbox and spam folder.`,
      );
      return;
    }

    if (mode === "signup") {
      if (password.length < 8) {
        setErrorMsg("Password must be at least 8 characters.");
        return;
      }
      setSubmitting(true);
      const res = await signUpWithPassword({
        email: trimmedEmail,
        password,
        fullName,
      });
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      if (res.needsEmailConfirmation) {
        setMode("confirm-email");
        setPassword("");
        return;
      }
      navigate(returnTo, { replace: true });
      return;
    }

    if (!password) {
      setErrorMsg("Enter your password.");
      return;
    }

    setSubmitting(true);
    const res = await signInWithPassword(trimmedEmail, password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    navigate(returnTo, { replace: true });
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGoogleBusy(true);
    const res = await signInWithGoogle(returnTo);
    if (!res.ok) {
      setGoogleBusy(false);
      setErrorMsg(res.error);
    }
  };

  const handleResendConfirmation = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setResendBusy(true);
    const res = await resendConfirmation(email);
    setResendBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessMsg("Confirmation email sent. Check your inbox and spam folder.");
  };

  const passwordVisibilityToggle = (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setShowPassword((prev) => !prev);
      }}
      aria-label={showPassword ? "Hide password" : "Show password"}
      className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      {showPassword ? <FeatherEyeOff className="h-4 w-4" /> : <FeatherEye className="h-4 w-4" />}
    </button>
  );

  if (recoveryPending) {
    return (
      <SiteLayout>
        <section className="flex w-full max-w-[440px] flex-col items-stretch gap-6 px-6 py-16 mobile:py-10">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <BrandLogo variant="icon" tone="auto" size="md" alt="" className="mb-1" />
            <h1 className="text-web-heading-2 font-web-heading-2 text-text-primary">Set new password</h1>
            <p className="text-web-body font-web-body text-text-secondary">
              Choose a new password for your Fastwebs account.
            </p>
          </div>

          {errorMsg ? <Alert variant="error" title={errorMsg} /> : null}

          <form className="flex flex-col gap-4 rounded-xl border border-solid border-border-subtle bg-surface-page p-6 shadow-sm" onSubmit={handlePasswordSubmit} noValidate>
            <Primitives_FormField
              label="New password"
              helpText="At least 8 characters"
              iconRight={passwordVisibilityToggle}
            >
              <Primitives_FormField.Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </Primitives_FormField>

            <Primitives_FormField label="Confirm new password">
              <Primitives_FormField.Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                disabled={submitting}
              />
            </Primitives_FormField>

            <Primitives_Button
              variant="primary"
              size="large"
              type="submit"
              loading={submitting}
              disabled={submitting}
              className="mt-1 w-full"
            >
              Update password
            </Primitives_Button>
          </form>
        </section>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <section className="flex w-full max-w-[440px] flex-col items-stretch gap-6 px-6 py-16 mobile:px-4 mobile:py-10">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <BrandLogo variant="icon" tone="auto" size="md" alt="" className="mb-1" />
          <h1 className="text-web-heading-2 font-web-heading-2 text-text-primary">
            {mode === "signup"
              ? "Create your account"
              : mode === "forgot"
                ? "Reset password"
                : mode === "confirm-email"
                  ? "Check your email"
                  : "Sign in to Fastwebs"}
          </h1>
          <p className="text-web-body font-web-body text-text-secondary">
            {mode === "signup"
              ? "Start building and managing client websites."
              : mode === "forgot"
                ? "Enter your email and we will send a recovery link."
                : mode === "confirm-email"
                  ? "Confirm your email address to activate your account."
                  : "Sign in to manage your client websites and drafts."}
          </p>
        </div>

        {!isConfigured && configError ? (
          <Alert variant="warning" title="Authentication unavailable" description={configError} />
        ) : null}

        {errorMsg ? <Alert variant="error" title={errorMsg} /> : null}
        {successMsg ? (
          <Alert variant="success" icon={<FeatherCheckCircle2 />} title={successMsg} />
        ) : null}

        {mode === "confirm-email" ? (
          <div className="flex flex-col items-center gap-5 rounded-xl border border-solid border-border-subtle bg-surface-page p-6 text-center shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-text-primary">
              <FeatherMail className="h-5 w-5" aria-hidden />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-web-body font-web-body font-medium text-text-primary">
                Confirmation link sent to {email.trim()}
              </span>
              <span className="text-web-small font-web-small text-text-secondary">
                Open the email and click the confirmation link to finish setting up your account. If you don&#39;t see it within a minute, check your spam folder.
              </span>
            </div>
            <div className="flex w-full flex-col gap-2.5">
              <Primitives_Button
                variant="outline"
                size="medium"
                loading={resendBusy}
                disabled={resendBusy || !isConfigured}
                onClick={handleResendConfirmation}
                className="w-full"
              >
                Resend confirmation email
              </Primitives_Button>
              <Primitives_Button
                variant="ghost"
                size="small"
                onClick={() => switchMode("signin")}
                className="w-full"
              >
                Back to sign in
              </Primitives_Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5 rounded-xl border border-solid border-border-subtle bg-surface-page p-6 shadow-sm">
            {mode !== "forgot" ? (
              <>
                <Primitives_Button
                  variant="outline"
                  size="large"
                  icon={<GoogleMark />}
                  loading={googleBusy}
                  disabled={!isConfigured || submitting || googleBusy}
                  onClick={handleGoogleSignIn}
                  className="w-full"
                >
                  Continue with Google
                </Primitives_Button>

                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-border-subtle" aria-hidden />
                  <span className="text-web-small font-web-small text-text-muted">or</span>
                  <span className="h-px flex-1 bg-border-subtle" aria-hidden />
                </div>
              </>
            ) : null}

            <form className="flex flex-col gap-4" onSubmit={handlePasswordSubmit} noValidate>
              {mode === "signup" ? (
                <Primitives_FormField label="Name (optional)">
                  <Primitives_FormField.Input
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Morgan"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={!isConfigured || submitting || googleBusy}
                  />
                </Primitives_FormField>
              ) : null}

              <Primitives_FormField label="Email">
                <Primitives_FormField.Input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!isConfigured || submitting || googleBusy}
                />
              </Primitives_FormField>

              {mode !== "forgot" ? (
                <Primitives_FormField
                  label="Password"
                  helpText={mode === "signup" ? "Minimum 8 characters" : ""}
                  iconRight={passwordVisibilityToggle}
                >
                  <Primitives_FormField.Input
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!isConfigured || submitting || googleBusy}
                  />
                </Primitives_FormField>
              ) : null}

              {mode === "signin" ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-web-small font-web-small text-text-link underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    Forgot password?
                  </button>
                </div>
              ) : null}

              <Primitives_Button
                variant="primary"
                size="large"
                type="submit"
                loading={submitting}
                disabled={!isConfigured || submitting || googleBusy}
                className="mt-1 w-full"
              >
                {mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Sign in"}
              </Primitives_Button>
            </form>
          </div>
        )}

        {mode !== "confirm-email" ? (
          <div className="flex flex-col items-center gap-3 text-center">
            {mode === "signin" ? (
              <p className="text-web-small font-web-small text-text-secondary">
                New to Fastwebs?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="font-medium text-text-link underline-offset-2 hover:underline"
                >
                  Create an account
                </button>
              </p>
            ) : (
              <p className="text-web-small font-web-small text-text-secondary">
                {mode === "signup" ? "Already have an account?" : "Remembered your password?"}{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="font-medium text-text-link underline-offset-2 hover:underline"
                >
                  Sign in
                </button>
              </p>
            )}
            <Link to="/templates" className="text-web-small font-web-small text-text-muted hover:text-text-primary">
              Browse templates
            </Link>
          </div>
        ) : null}
      </section>
    </SiteLayout>
  );
}
