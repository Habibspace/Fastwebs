// User-friendly authentication error mapping. Translates raw provider messages without exposing internals.

export function formatAuthError(error: unknown, fallback = "Something went wrong. Please try again."): string {
  const message =
    typeof error === "string"
      ? error
      : error && typeof error === "object" && "message" in error && typeof (error as { message: unknown }).message === "string"
        ? (error as { message: string }).message
        : "";

  const normalized = message.trim().toLowerCase();
  if (!normalized) return fallback;

  if (normalized.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your details and try again.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email address before signing in. Check your inbox for the confirmation link.";
  }
  if (normalized.includes("user already registered") || normalized.includes("already been registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (normalized.includes("password should be at least") || normalized.includes("weak password")) {
    return "Choose a stronger password with at least 8 characters.";
  }
  if (normalized.includes("same password") || normalized.includes("different from the old password")) {
    return "Choose a new password that is different from your current password.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many requests") || normalized.includes("over_email_send_rate_limit")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (normalized.includes("invalid email") || normalized.includes("unable to validate email")) {
    return "Enter a valid email address.";
  }
  if (
    normalized.includes("expired") ||
    normalized.includes("otp_expired") ||
    normalized.includes("token has expired") ||
    normalized.includes("flow state not found") ||
    normalized.includes("code verifier")
  ) {
    return "This link has expired or was already used. Request a fresh link and try again.";
  }
  if (normalized.includes("popup") || normalized.includes("access_denied") || normalized.includes("cancelled")) {
    return "Google sign-in was cancelled. You can try again anytime.";
  }
  if (normalized.includes("failed to fetch") || normalized.includes("network")) {
    return "Unable to reach the authentication service. Check your connection and try again.";
  }

  return message.trim();
}
