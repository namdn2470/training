export const AUTH_FALLBACK_REDIRECT = "/dashboard";

const AUTH_ROUTES = ["/auth", "/auth/login", "/auth/forgot-password", "/auth/reset-password"];

/**
 * Accept only internal, single-slash-prefixed paths. Rejects protocol-relative
 * URLs (`//evil.com`), absolute URLs, and paths pointing back into the auth
 * flow (which would loop).
 */
export function safeRedirect(target: unknown, fallback: string = AUTH_FALLBACK_REDIRECT): string {
  if (typeof target !== "string" || target.length === 0) return fallback;
  if (!target.startsWith("/")) return fallback;
  if (target.startsWith("//") || target.startsWith("/\\")) return fallback;
  // Disallow explicit scheme (e.g. `/http://…` is fine, but `javascript:` etc. cannot
  // start with `/`, so a colon before the first `/` is impossible here).
  if (target.includes("\n") || target.includes("\r")) return fallback;
  const path = target.split("?")[0];
  if (AUTH_ROUTES.includes(path)) return fallback;
  return target;
}
