import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { mapAuthError } from "./auth-error-mapper";
import type { AuthError } from "./auth-types";

type Result<T = void> = { data: T; error: null } | { data: null; error: AuthError };

function ok<T>(data: T): Result<T> {
  return { data, error: null };
}
function fail(error: unknown): Result<never> {
  return { data: null, error: mapAuthError(error) } as Result<never>;
}

export const authService = {
  async getSession() {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) return fail(error);
      return ok(data.session);
    } catch (e) {
      return fail(e);
    }
  },
  async signInWithPassword(email: string, password: string) {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return fail(error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
  async signUpWithPassword(email: string, password: string, displayName?: string) {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            typeof window !== "undefined" ? window.location.origin + "/auth/login" : undefined,
          data: { display_name: displayName || email },
        },
      });
      if (error) return fail(error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
  async signInWithGoogle() {
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: typeof window !== "undefined" ? window.location.origin : "",
      });
      if (result.error) return fail(result.error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
  async resetPasswordForEmail(email: string) {
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/auth/reset-password` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return fail(error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
  async updatePassword(newPassword: string) {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return fail(error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
  async updateProfile(input: { displayName?: string; email?: string; avatarUrl?: string | null }) {
    try {
      const attrs: Parameters<typeof supabase.auth.updateUser>[0] = {};
      if (input.email) attrs.email = input.email;
      const data: Record<string, unknown> = {};
      if (typeof input.displayName === "string") data.display_name = input.displayName;
      if (input.avatarUrl !== undefined) data.avatar_url = input.avatarUrl;
      if (Object.keys(data).length > 0) attrs.data = data;
      const { error } = await supabase.auth.updateUser(attrs);
      if (error) return fail(error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) return fail(error);
      return ok(undefined);
    } catch (e) {
      return fail(e);
    }
  },
};

export type AuthService = typeof authService;
