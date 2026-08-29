import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AuthContext, type AuthContextValue } from "./auth-context";
import type { AuthError, AuthState, AuthUser } from "./auth-types";
import { mapSupabaseUser } from "./mappers/map-supabase-user";
import { authService } from "./auth-service";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
    error: null,
  });
  const mountedRef = useRef(true);

  const applyUser = useCallback((user: AuthUser | null) => {
    if (!mountedRef.current) return;
    setState({
      status: user ? "authenticated" : "unauthenticated",
      user,
      error: null,
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    // Register listener FIRST so we don't miss transitions.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      applyUser(mapSupabaseUser(session?.user));
      if (event === "SIGNED_OUT") {
        queryClient.clear();
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        queryClient.invalidateQueries();
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mountedRef.current) return;
        if (error) {
          setState({
            status: "error",
            user: null,
            error: { code: "unknown_error", i18nKey: "auth.errors.unknown_error" },
          });
          return;
        }
        applyUser(mapSupabaseUser(data.session?.user));
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setState({
          status: "error",
          user: null,
          error: { code: "network_error", i18nKey: "auth.errors.network_error" },
        });
      });

    return () => {
      mountedRef.current = false;
      sub.subscription.unsubscribe();
    };
  }, [applyUser, queryClient]);

  const wrap =
    <A extends unknown[]>(
      fn: (...args: A) => Promise<{ data: unknown; error: AuthError | null }>,
    ) =>
    async (...args: A): Promise<{ ok: true } | { ok: false; error: AuthError }> => {
      const res = await fn(...args);
      if (res.error) return { ok: false, error: res.error };
      return { ok: true };
    };

  const signOut = useCallback(async () => {
    await authService.signOut();
    // onAuthStateChange('SIGNED_OUT') will clear query cache and reset state.
    // Defensive: also clear here in case the listener has been torn down.
    await queryClient.cancelQueries();
    queryClient.clear();
    setState({ status: "unauthenticated", user: null, error: null });
  }, [queryClient]);

  const updateProfile = useCallback(
    async (input: { displayName?: string; email?: string; avatarUrl?: string | null }) => {
      const res = await authService.updateProfile(input);
      if (res.error) return { ok: false as const, error: res.error };
      // Optimistically patch the local user so the header/avatar refresh
      // immediately, without waiting for the USER_UPDATED event round-trip.
      if (mountedRef.current) {
        setState((prev) =>
          prev.user
            ? {
                ...prev,
                user: {
                  ...prev.user,
                  displayName:
                    typeof input.displayName === "string"
                      ? input.displayName
                      : prev.user.displayName,
                  email: input.email ?? prev.user.email,
                  avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : prev.user.avatarUrl,
                },
              }
            : prev,
        );
      }
      return { ok: true as const };
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signInWithPassword: wrap(authService.signInWithPassword),
      signUpWithPassword: wrap(authService.signUpWithPassword),
      signInWithGoogle: wrap(authService.signInWithGoogle),
      resetPasswordForEmail: wrap(authService.resetPasswordForEmail),
      updatePassword: wrap(authService.updatePassword),
      updateProfile,
      signOut,
    }),
    [state, signOut, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
