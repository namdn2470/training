import { makeError, type ApplicationError } from "@/application/common";

/**
 * Normalize an unknown backend/Supabase/PostgREST error into an ApplicationError.
 * Order of precedence: PG SQLSTATE → PostgREST code → HTTP status → auth code → fallthrough.
 * The raw message is never surfaced to UI; callers may log it via sanitized channels.
 */
export function mapSupabaseError(input: unknown): ApplicationError {
  if (isNetworkErrorLike(input)) return makeError("NETWORK_ERROR");
  if (!input || typeof input !== "object") return makeError("INTERNAL_ERROR");

  const e = input as {
    code?: unknown;
    status?: unknown;
    statusCode?: unknown;
    name?: unknown;
    message?: unknown;
    details?: unknown;
  };

  const code = typeof e.code === "string" ? e.code : undefined;
  const status = numericStatus(e);
  const message = typeof e.message === "string" ? e.message.toLowerCase() : "";

  // PostgreSQL SQLSTATE
  if (code) {
    if (code === "23505") return makeError("CONFLICT", "errors.unique_violation");
    if (code === "23503") return makeError("VALIDATION_ERROR", "errors.foreign_key_violation");
    if (code === "23514") return makeError("VALIDATION_ERROR", "errors.check_violation");
    if (code === "42501") return makeError("PERMISSION_DENIED");
    if (code === "PGRST116") return makeError("NOT_FOUND");
    if (code === "PGRST301") return makeError("UNAUTHENTICATED");
    if (code === "PGRST302") return makeError("PERMISSION_DENIED");
  }

  // HTTP status
  if (status === 401) return makeError("UNAUTHENTICATED");
  if (status === 403) return makeError("PERMISSION_DENIED");
  if (status === 404) return makeError("NOT_FOUND");
  if (status === 409) return makeError("CONFLICT");
  if (status === 412 || status === 428) return makeError("STALE_VERSION");
  if (status === 422) return makeError("VALIDATION_ERROR");
  if (status === 429) return makeError("RATE_LIMITED");
  if (status && status >= 500 && status < 600) return makeError("SERVICE_UNAVAILABLE");

  // Auth-shaped messages
  if (message.includes("jwt") || message.includes("not authenticated")) {
    return makeError("UNAUTHENTICATED");
  }
  if (message.includes("row-level security") || message.includes("permission denied")) {
    return makeError("PERMISSION_DENIED");
  }
  if (message.includes("timeout")) return makeError("NETWORK_ERROR");

  return makeError("INTERNAL_ERROR");
}

function numericStatus(e: { status?: unknown; statusCode?: unknown }): number | undefined {
  if (typeof e.status === "number") return e.status;
  if (typeof e.statusCode === "number") return e.statusCode;
  return undefined;
}

function isNetworkErrorLike(input: unknown): boolean {
  if (input instanceof TypeError) return true;
  if (input && typeof input === "object") {
    const name = (input as { name?: unknown }).name;
    if (name === "AbortError" || name === "NetworkError") return true;
  }
  return false;
}
