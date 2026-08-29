import type { User } from "@supabase/supabase-js";
import type { AuthUser } from "../auth-types";
import { resolveMockAuthorization } from "@/mocks/auth/mock-authorization-adapter";

export function mapSupabaseUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const displayName =
    (typeof meta.display_name === "string" && meta.display_name) ||
    (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.name === "string" && meta.name) ||
    user.email ||
    null;
  const avatarUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  // Stage D: only mock authorization is wired in this stage. Live authorization
  // (JWT claims, /api/me, RPC) will replace this in the next stage without
  // changing the AuthUser shape.
  const mock = resolveMockAuthorization(user.email ?? null);
  const roleCodes: ReadonlyArray<string> = mock?.roleCodes ?? [];
  const permissionCodes: ReadonlyArray<string> = mock?.permissionCodes ?? [];

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: displayName as string | null,
    avatarUrl: avatarUrl as string | null,
    roleCodes,
    permissionCodes,
  };
}
