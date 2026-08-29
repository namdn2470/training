import type { EntityId } from "../common/ids";

export type AuditEventCategory =
  | "AUTH"
  | "AUTHORIZATION"
  | "RBAC"
  | "ORGANIZATION"
  | "CONFIGURATION"
  | "SYSTEM"
  | "SECURITY"
  | "DATA"
  | "API"
  | "INTEGRATION";

export type AuditOutcome = "SUCCESS" | "FAILURE" | "DENIED" | "ERROR" | "PARTIAL";

export type AuditSeverity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type AuditActorType = "USER" | "SYSTEM" | "SERVICE" | "JOB" | "ANONYMOUS" | "UNKNOWN";

export const AUDIT_EVENT_CATEGORIES: readonly AuditEventCategory[] = Object.freeze([
  "AUTH",
  "AUTHORIZATION",
  "RBAC",
  "ORGANIZATION",
  "CONFIGURATION",
  "SYSTEM",
  "SECURITY",
  "DATA",
  "API",
  "INTEGRATION",
]);
export const AUDIT_SEVERITIES: readonly AuditSeverity[] = Object.freeze([
  "INFO",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);
export const AUDIT_OUTCOMES: readonly AuditOutcome[] = Object.freeze([
  "SUCCESS",
  "FAILURE",
  "DENIED",
  "ERROR",
  "PARTIAL",
]);

export function isAuditEventCategory(v: unknown): v is AuditEventCategory {
  return typeof v === "string" && (AUDIT_EVENT_CATEGORIES as readonly string[]).includes(v);
}
export function isAuditSeverity(v: unknown): v is AuditSeverity {
  return typeof v === "string" && (AUDIT_SEVERITIES as readonly string[]).includes(v);
}
export function isAuditOutcome(v: unknown): v is AuditOutcome {
  return typeof v === "string" && (AUDIT_OUTCOMES as readonly string[]).includes(v);
}

export interface AuditEvent {
  id: EntityId;
  tenantId: EntityId | null;
  facilityId: EntityId | null;
  departmentId: EntityId | null;
  eventType: string;
  eventCategory: AuditEventCategory;
  severity: AuditSeverity;
  action: string;
  outcome: AuditOutcome;
  actorUserId: EntityId | null;
  actorAuthUserId: EntityId | null;
  actorType: AuditActorType;
  actorDisplayNameSnapshot: string | null;
  actorRolesSnapshot: readonly string[];
  actorPermissionsSnapshot: readonly string[];
  subjectType: string | null;
  subjectId: EntityId | null;
  resourceType: string | null;
  resourceId: EntityId | null;
  resourceNameSnapshot: string | null;
  correlationId: EntityId | null;
  causationId: EntityId | null;
  requestId: string | null;
  requestMethod: string | null;
  requestRoute: string | null;
  changeSummary: string | null;
  occurredAt: string;
  recordedAt: string;
  authorizationModelVersion: number;
  auditModelVersion: number;
  previousHash: string;
  eventHash: string;
}

export interface AuditStatistics {
  total: number;
  byCategory: Readonly<Record<string, number>>;
  bySeverity: Readonly<Record<string, number>>;
  byOutcome: Readonly<Record<string, number>>;
}

export interface AuditIntegritySummary {
  tenantKey: string;
  eventsChecked: number;
  verified: number;
  brokenEventId: EntityId | null;
  expectedPreviousHash: string | null;
  actualPreviousHash: string | null;
  headHash: string;
  verifiedAt: string;
}

/** Client-side redaction helper: never send these keys to a server call. */
const SENSITIVE_KEYS = new Set<string>([
  "password",
  "password_hash",
  "access_token",
  "refresh_token",
  "authorization",
  "cookie",
  "set-cookie",
  "api_key",
  "apikey",
  "private_key",
  "secret",
  "service_role",
  "service_role" + "_key",
  "jwt",
  "otp",
  "mfa",
  "totp",
  "medical_record",
  "diagnosis",
  "patient_name",
  "patient_address",
  "insurance_number",
  "identity_card",
  "identity_card_number",
  "passport",
  "ssn",
]);

export function redactSensitiveClient(input: unknown): unknown {
  if (input === null || typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map(redactSensitiveClient);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? "[REDACTED]" : redactSensitiveClient(v);
  }
  return out;
}

/** Deterministic canonical JSON — mirrors DB canonicalize_audit_json. */
export function canonicalizeAuditJson(input: unknown): string {
  if (input === null || input === undefined) return "null";
  if (Array.isArray(input)) return "[" + input.map(canonicalizeAuditJson).join(",") + "]";
  if (typeof input === "object") {
    const keys = Object.keys(input as Record<string, unknown>).sort();
    return (
      "{" +
      keys
        .map(
          (k) =>
            JSON.stringify(k) + ":" + canonicalizeAuditJson((input as Record<string, unknown>)[k]),
        )
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(input);
}
