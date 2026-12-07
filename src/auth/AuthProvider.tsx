import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { AuthContext, type AuthActionResult, type SignUpResult } from "./authContext";
import { formatAuthError } from "./authErrors";
import { clearPendingReturnTo, savePendingReturnTo } from "./redirectSafety";
import { getAuthCallbackUrl, isSupabaseConfigured, supabase, supabaseConfigError } from "./supabaseClient";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(supabase));
  const [recoveryPending, setRecoveryPending] = useState<boolean>(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let mounted = true;

    const { data: subscription } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryPending(true);
      } else if (event === "SIGNED_OUT") {
        setRecoveryPending(false);
        clearPendingReturnTo();
      }
      setLoading(false);
    });

    client.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const clearRecoveryPending = useCallback(() => {
    setRecoveryPending(false);
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return { ok: false, error: formatAuthError(error, "Unable to sign in.") };
      }
      setRecoveryPending(false);
      return { ok: true };
    },
    [],
  );

  const signUpWithPassword = useCallback(
    async ({
      email,
      password,
      fullName,
    }: {
      email: string;
      password: string;
      fullName?: string;
    }): Promise<SignUpResult> => {
      if (!supabase) {
        return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
      }
      const trimmedName = fullName?.trim();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: getAuthCallbackUrl(),
          ...(trimmedName ? { data: { full_name: trimmedName } } : {}),
        },
      });
      if (error) {
        return { ok: false, error: formatAuthError(error, "Unable to create account.") };
      }
      return {
        ok: true,
        needsEmailConfirmation: !data.session,
      };
    },
    [],
  );

  const signInWithGoogle = useCallback(async (returnTo?: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
    }
    if (returnTo) {
      savePendingReturnTo(returnTo);
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getAuthCallbackUrl(),
      },
    });
    if (error) {
      return { ok: false, error: formatAuthError(error, "Unable to start Google sign-in.") };
    }
    return { ok: true };
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthCallbackUrl(),
    });
    if (error) {
      return { ok: false, error: formatAuthError(error, "Unable to send password reset email.") };
    }
    return { ok: true };
  }, []);

  const resendConfirmation = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
    }
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: getAuthCallbackUrl(),
      },
    });
    if (error) {
      return { ok: false, error: formatAuthError(error, "Unable to resend confirmation email.") };
    }
    return { ok: true };
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: formatAuthError(error, "Unable to update password.") };
    }
    setRecoveryPending(false);
    return { ok: true };
  }, []);

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, error: formatAuthError(error, "Unable to sign out.") };
    }
    setRecoveryPending(false);
    clearPendingReturnTo();
    return { ok: true };
  }, []);

  const value = useMemo(
    () => ({
      user,
      session,
      loading,
      isConfigured: isSupabaseConfigured,
      configError: supabaseConfigError,
      recoveryPending,
      clearRecoveryPending,
      signInWithPassword,
      signUpWithPassword,
      signInWithGoogle,
      requestPasswordReset,
      resendConfirmation,
      updatePassword,
      signOut,
    }),
    [
      user,
      session,
      loading,
      recoveryPending,
      clearRecoveryPending,
      signInWithPassword,
      signUpWithPassword,
      signInWithGoogle,
      requestPasswordReset,
      resendConfirmation,
      updatePassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
