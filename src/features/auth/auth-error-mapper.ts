import type { AuthError, AuthErrorCode } from "./auth-types";

interface SupabaseLikeError {
  message?: string;
  status?: number;
  name?: string;
  code?: string;
}

export function mapAuthError(error: unknown): AuthError {
  const code = resolveCode(error);
  return { code, i18nKey: `auth.errors.${code}` };
}

function resolveCode(error: unknown): AuthErrorCode {
  if (!error) return "unknown_error";
  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return "network_error";
  }
  const err = error as SupabaseLikeError;
  const message = (err.message ?? "").toLowerCase();
  const status = err.status;
  const supaCode = (err.code ?? "").toLowerCase();

  if (supaCode === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "invalid_credentials";
  }
  if (message.includes("email not confirmed") || supaCode === "email_not_confirmed") {
    return "email_not_confirmed";
  }
  if (status === 429 || message.includes("rate limit") || message.includes("too many requests")) {
    return "rate_limited";
  }
  if (
    supaCode === "user_already_exists" ||
    message.includes("already registered") ||
    message.includes("user already")
  ) {
    return "user_already_exists";
  }
  if (
    message.includes("failed to fetch") ||
    message.includes("network") ||
    message.includes("networkerror")
  ) {
    return "network_error";
  }
  if (
    status === 401 ||
    message.includes("jwt expired") ||
    message.includes("session") ||
    supaCode === "session_expired"
  ) {
    return "session_expired";
  }
  return "unknown_error";
}
