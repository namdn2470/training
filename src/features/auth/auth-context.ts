import { createContext } from "react";
import type { AuthState, AuthError } from "./auth-types";

export interface AuthContextValue extends AuthState {
  signInWithPassword: (
    email: string,
    password: string,
  ) => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  signUpWithPassword: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  signInWithGoogle: () => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  resetPasswordForEmail: (email: string) => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  updatePassword: (newPassword: string) => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  updateProfile: (input: {
    displayName?: string;
    email?: string;
    avatarUrl?: string | null;
  }) => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
