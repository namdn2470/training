// ============================================================================
// BE-1.7 Turn B1 — Client-safe notification helpers.
// Redaction, canonicalization, template rendering, variable / URL / locale /
// quiet-hours validation, and content limits. Deterministic, no I/O.
// ============================================================================

import { NotificationValidationError } from "@/domain/entities/notification";

// ==================== Redaction ====================

/** Case-insensitive substrings that flag a JSON key as sensitive. */
export const REDACTION_KEY_PATTERNS: readonly string[] = Object.freeze([
  "password",
  "passwd",
  "secret",
  "token",
  "api_key",
  "apikey",
  "authorization",
  "auth",
  "session",
  "cookie",
  "otp",
  "pin",
  "credit_card",
  "card_number",
  "cvv",
  "ssn",
  "national_id",
  "cccd",
  "cmnd",
  "private_key",
  "refresh_token",
  "access_token",
  "bearer",
]);

const REDACTED_MARKER = "[REDACTED]";
const MAX_REDACTION_DEPTH = 32;

function keyIsSensitive(key: string): boolean {
  const k = key.toLowerCase();
  for (const p of REDACTION_KEY_PATTERNS) {
    if (k.includes(p)) return true;
  }
  return false;
}

/** Recursively redacts sensitive keys. Mirrors DB `redact_notification_json`. */
export function redactNotificationJson(value: unknown, depth = 0): unknown {
  if (depth > MAX_REDACTION_DEPTH) return REDACTED_MARKER;
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redactNotificationJson(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = keyIsSensitive(k) ? REDACTED_MARKER : redactNotificationJson(v, depth + 1);
  }
  return out;
}

// ==================== Canonicalization ====================

/**
 * Canonical JSON serialization: sorted keys, no whitespace. Deterministic
 * output suitable for stable hashing on the client (mirrors the SQL
 * `canonicalize_notification_json` output shape).
 */
export function canonicalizeNotificationJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const src = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const k of Object.keys(src).sort()) {
    sorted[k] = canonicalize(src[k]);
  }
  return sorted;
}

// ==================== Template rendering ====================

const VARIABLE_TOKEN_RE = /\{\{\s*([A-Za-z_][A-Za-z0-9_.]*)\s*\}\}/g;
const VARIABLE_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Extracts the set of variable names referenced by a template body. */
export function extractTemplateVariables(template: string): readonly string[] {
  const found = new Set<string>();
  for (const m of template.matchAll(VARIABLE_TOKEN_RE)) {
    const raw = m[1] ?? "";
    const top = raw.split(".")[0]!;
    if (top.length > 0) found.add(top);
  }
  return Object.freeze([...found].sort());
}

/**
 * Renders a template with `{{variable}}` substitution. Missing variables
 * fall back to `fallbacks` and finally to an empty string. Never throws for
 * missing variables — reserve validation for `validateTemplateVariables`.
 */
export function renderNotificationTemplate(
  template: string,
  variables: Readonly<Record<string, unknown>>,
  fallbacks: Readonly<Record<string, unknown>> = {},
): string {
  return template.replace(VARIABLE_TOKEN_RE, (_full, tokenRaw: string) => {
    const path = tokenRaw.split(".");
    const v = resolveVariablePath(variables, path) ?? resolveVariablePath(fallbacks, path);
    if (v === undefined || v === null) return "";
    if (typeof v === "string") return v;
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return JSON.stringify(v);
  });
}

function resolveVariablePath(
  source: Readonly<Record<string, unknown>>,
  path: readonly string[],
): unknown {
  let cur: unknown = source;
  for (const key of path) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/** Confirms every variable name is well-formed and required ones are present. */
export function validateTemplateVariables(
  provided: Readonly<Record<string, unknown>>,
  required: readonly string[],
): void {
  for (const name of required) {
    if (!VARIABLE_NAME_RE.test(name)) {
      throw new NotificationValidationError("variables", `invalid variable name: ${name}`);
    }
    if (!(name in provided)) {
      throw new NotificationValidationError("variables", `missing variable: ${name}`);
    }
  }
  for (const key of Object.keys(provided)) {
    if (!VARIABLE_NAME_RE.test(key)) {
      throw new NotificationValidationError("variables", `invalid variable name: ${key}`);
    }
  }
}

// ==================== URL safety ====================

const ALLOWED_URL_SCHEMES = new Set(["https:", "http:"]);
const ALLOWED_RELATIVE_PREFIXES = ["/"];

/** Validates a URL for use in `action_url`. Must be https (recommended),
 *  http, or an internal relative path. Never `javascript:` / `data:`. */
export function isSafeNotificationActionUrl(url: string): boolean {
  if (typeof url !== "string" || url.length === 0 || url.length > 2048) return false;
  const trimmed = url.trim();
  if (trimmed !== url) return false;
  // Reject URLs containing ASCII control characters (C0 range + DEL) — these
  // are unsafe in notification action URLs and can enable header/URL injection.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(url)) return false;
  for (const p of ALLOWED_RELATIVE_PREFIXES) {
    if (url.startsWith(p) && !url.startsWith("//")) return true;
  }
  try {
    const u = new URL(url);
    if (!ALLOWED_URL_SCHEMES.has(u.protocol)) return false;
    if (u.hostname.length === 0) return false;
    return true;
  } catch {
    return false;
  }
}

export function assertSafeNotificationActionUrl(url: string): void {
  if (!isSafeNotificationActionUrl(url)) {
    throw new NotificationValidationError("action_url", `unsafe action url: ${url}`);
  }
}

// ==================== Content limits ====================

export const NOTIFICATION_CONTENT_LIMITS = Object.freeze({
  typeKeyMaxLength: 128,
  subjectKeyMaxLength: 256,
  bodyKeyMaxLength: 256,
  actionUrlMaxLength: 2048,
  templateBodyMaxLength: 8192,
  reasonMaxLength: 512,
  localeMaxLength: 16,
  variableKeyMaxLength: 64,
  variablesMaxCount: 64,
  recipientsMaxPerCommand: 500,
  channelsMaxPerCommand: 6,
} as const);

export function assertMaxLength(field: string, value: string, max: number): void {
  if (value.length > max) {
    throw new NotificationValidationError(field, `${field} exceeds max length ${max}`);
  }
}

// ==================== Locale ====================

const LOCALE_RE = /^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-[A-Z]{2}|-\d{3})?$/;
export const SUPPORTED_LOCALES: readonly string[] = Object.freeze(["vi-VN", "en-US"]);
export const DEFAULT_LOCALE = "vi-VN";

export function isValidLocaleTag(value: string): boolean {
  if (typeof value !== "string") return false;
  if (value.length === 0 || value.length > NOTIFICATION_CONTENT_LIMITS.localeMaxLength)
    return false;
  return LOCALE_RE.test(value);
}

export function normalizeLocale(value: string | null | undefined): string {
  if (!value) return DEFAULT_LOCALE;
  const trimmed = value.trim();
  if (!isValidLocaleTag(trimmed)) return DEFAULT_LOCALE;
  return trimmed;
}

// ==================== Quiet hours ====================

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export function isValidQuietHoursTime(value: string): boolean {
  return typeof value === "string" && TIME_RE.test(value);
}

/** Parses HH:MM or HH:MM:SS into minutes since 00:00. */
function toMinutes(hhmm: string): number {
  const parts = hhmm.split(":");
  return Number(parts[0]) * 60 + Number(parts[1] ?? "0");
}

/**
 * Determines whether a given instant falls inside a quiet-hours window.
 * Mirrors the DB `is_within_notification_quiet_hours` semantics. Timezone
 * defaults to `Asia/Ho_Chi_Minh` when omitted or invalid on the client;
 * server-side is authoritative.
 */
export function isWithinQuietHours(args: {
  enabled: boolean;
  start: string | null;
  end: string | null;
  timezone?: string | null;
  at?: Date;
}): boolean {
  if (!args.enabled) return false;
  if (!args.start || !args.end) return false;
  if (!isValidQuietHoursTime(args.start) || !isValidQuietHoursTime(args.end)) return false;
  const at = args.at ?? new Date();
  const tz = args.timezone && args.timezone.length > 0 ? args.timezone : "Asia/Ho_Chi_Minh";
  const local = extractLocalHm(at, tz);
  if (local === null) return false;
  const s = toMinutes(args.start);
  const e = toMinutes(args.end);
  const cur = toMinutes(local);
  return s <= e ? cur >= s && cur < e : cur >= s || cur < e;
}

function extractLocalHm(at: Date, tz: string): string | null {
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    });
    const parts = fmt.formatToParts(at);
    const hour = parts.find((p) => p.type === "hour")?.value ?? "";
    const minute = parts.find((p) => p.type === "minute")?.value ?? "";
    if (hour === "" || minute === "") return null;
    return `${hour}:${minute}`;
  } catch {
    return null;
  }
}
