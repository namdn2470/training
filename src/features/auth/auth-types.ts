export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

export interface AuthUser {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  /** Role codes as strings; consumers narrow via `isRoleCode`. Never mutate. */
  roleCodes: ReadonlyArray<string>;
  /** Permission codes as strings; consumers narrow via `isPermissionCode`. Never mutate. */
  permissionCodes: ReadonlyArray<string>;
}

export type AuthErrorCode =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "rate_limited"
  | "user_already_exists"
  | "network_error"
  | "session_expired"
  | "unknown_error";

export interface AuthError {
  code: AuthErrorCode;
  /** i18n key under `auth.errors.*` */
  i18nKey: string;
}

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  error: AuthError | null;
}
