import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { V3MediaProvider, type V3CloudMediaResolver } from "../site/v3/components/V3MediaContext";
import { AuthContext, type AuthActionResult, type SignUpResult } from "./authContext";
import { formatAuthError } from "./authErrors";
import { clearPendingReturnTo, savePendingReturnTo } from "./redirectSafety";
import { getAuthCallbackUrl, isSupabaseConfigured, supabase, supabaseConfigError } from "./supabaseClient";
import { supabaseMediaManager } from "./supabaseMedia";
import { normalizeDisplayName, validateDisplayNameForSave } from "./userDisplayName";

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
      const nextUser = nextSession?.user ?? null;
      supabaseMediaManager.syncAccount(nextUser?.id ?? null);
      setSession(nextSession);
      setUser(nextUser);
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
        const nextUser = data.session?.user ?? null;
        supabaseMediaManager.syncAccount(nextUser?.id ?? null);
        setSession(data.session ?? null);
        setUser(nextUser);
      })
      .catch(() => {
        if (!mounted) return;
        supabaseMediaManager.syncAccount(null);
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

  const updateDisplayName = useCallback(async (displayName: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: supabaseConfigError ?? "Authentication is unavailable." };
    }
    const trimmed = normalizeDisplayName(displayName);
    let nextValue = "";
    if (trimmed !== "") {
      const validation = validateDisplayNameForSave(trimmed);
      if (!validation.ok) {
        return { ok: false, error: validation.error };
      }
      nextValue = validation.value;
    }
    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: nextValue,
        name: nextValue,
      },
    });
    if (error) {
      return { ok: false, error: formatAuthError(error, "Unable to update display name.") };
    }
    if (data.user) {
      setUser(data.user);
      setSession((prev) => (prev ? { ...prev, user: data.user } : prev));
    }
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
    supabaseMediaManager.syncAccount(null);
    setRecoveryPending(false);
    clearPendingReturnTo();
    return { ok: true };
  }, []);

  const activeUserId = user?.id ?? null;

  const mediaResolver = useMemo<V3CloudMediaResolver>(
    () => ({
      getCachedUrl: (mediaUrl) => supabaseMediaManager.getCachedSignedUrl(mediaUrl, activeUserId),
      resolveSignedUrl: (mediaUrl, opts) =>
        supabaseMediaManager.resolveSignedUrl(mediaUrl, {
          expectedUserId: activeUserId,
          forceRefresh: opts?.forceRefresh,
        }),
      subscribe: supabaseMediaManager.subscribe,
      uploadWebsiteImage: async ({ websiteId, file }) => {
        if (!activeUserId) {
          return { ok: false, error: "Sign in to upload images." };
        }
        let prepareImageUploadBlob: typeof import("../site/editor/imageUpload").prepareImageUploadBlob;
        try {
          ({ prepareImageUploadBlob } = await import("../site/editor/imageUpload"));
        } catch {
          return { ok: false, error: "Unable to load image upload tool. Please try again." };
        }
        const prepared = await prepareImageUploadBlob(file);
        if (!prepared.ok) {
          return { ok: false, error: prepared.error };
        }
        const uploaded = await supabaseMediaManager.uploadWebsiteImage({
          expectedUserId: activeUserId,
          websiteId,
          blob: prepared.blob,
          fileName: prepared.fileName,
          contentType: prepared.contentType,
        });
        if (!uploaded.ok) {
          return { ok: false, error: uploaded.message };
        }
        return {
          ok: true,
          mediaUrl: uploaded.mediaUrl,
          signedUrl: uploaded.signedUrl,
          suggestedAlt: prepared.suggestedAlt,
          fileName: prepared.fileName,
        };
      },
    }),
    [activeUserId],
  );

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
      updateDisplayName,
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
      updateDisplayName,
      signOut,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      <V3MediaProvider value={mediaResolver}>{children}</V3MediaProvider>
    </AuthContext.Provider>
  );
}
