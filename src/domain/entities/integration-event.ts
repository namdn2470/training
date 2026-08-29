import type { EntityId } from "../common/ids";

export type IntegrationEventStatus =
  "PENDING" | "CLAIMED" | "SUCCEEDED" | "FAILED" | "DEAD_LETTERED" | "SKIPPED";
export type IntegrationEventPriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";
export type IntegrationEventCategory =
  | "AUTH"
  | "RBAC"
  | "ORGANIZATION"
  | "TRAINING"
  | "REFERRAL"
  | "DOCUMENT"
  | "NOTIFICATION"
  | "INTEGRATION"
  | "SYSTEM"
  | "SECURITY";
export type IntegrationEventClassification = "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED";
export type IntegrationDeliveryStatus = "STARTED" | "SUCCEEDED" | "FAILED" | "TIMEOUT" | "SKIPPED";

export const INTEGRATION_EVENT_STATUSES: readonly IntegrationEventStatus[] = Object.freeze([
  "PENDING",
  "CLAIMED",
  "SUCCEEDED",
  "FAILED",
  "DEAD_LETTERED",
  "SKIPPED",
]);
export const INTEGRATION_EVENT_CATEGORIES: readonly IntegrationEventCategory[] = Object.freeze([
  "AUTH",
  "RBAC",
  "ORGANIZATION",
  "TRAINING",
  "REFERRAL",
  "DOCUMENT",
  "NOTIFICATION",
  "INTEGRATION",
  "SYSTEM",
  "SECURITY",
]);
export const INTEGRATION_EVENT_PRIORITIES: readonly IntegrationEventPriority[] = Object.freeze([
  "LOW",
  "NORMAL",
  "HIGH",
  "CRITICAL",
]);
export const INTEGRATION_EVENT_CLASSIFICATIONS: readonly IntegrationEventClassification[] =
  Object.freeze(["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]);
export const INTEGRATION_DELIVERY_STATUSES: readonly IntegrationDeliveryStatus[] = Object.freeze([
  "STARTED",
  "SUCCEEDED",
  "FAILED",
  "TIMEOUT",
  "SKIPPED",
]);

export function isIntegrationEventStatus(v: unknown): v is IntegrationEventStatus {
  return typeof v === "string" && (INTEGRATION_EVENT_STATUSES as readonly string[]).includes(v);
}
export function isIntegrationEventCategory(v: unknown): v is IntegrationEventCategory {
  return typeof v === "string" && (INTEGRATION_EVENT_CATEGORIES as readonly string[]).includes(v);
}
export function isIntegrationEventPriority(v: unknown): v is IntegrationEventPriority {
  return typeof v === "string" && (INTEGRATION_EVENT_PRIORITIES as readonly string[]).includes(v);
}
export function isIntegrationEventClassification(v: unknown): v is IntegrationEventClassification {
  return (
    typeof v === "string" && (INTEGRATION_EVENT_CLASSIFICATIONS as readonly string[]).includes(v)
  );
}
export function isIntegrationDeliveryStatus(v: unknown): v is IntegrationDeliveryStatus {
  return typeof v === "string" && (INTEGRATION_DELIVERY_STATUSES as readonly string[]).includes(v);
}

export interface IntegrationEvent {
  id: EntityId;
  eventType: string;
  eventVersion: number;
  eventCategory: IntegrationEventCategory;
  classification: IntegrationEventClassification;
  aggregateType: string;
  aggregateId: EntityId;
  aggregateVersion: number;
  tenantId: EntityId | null;
  facilityId: EntityId | null;
  departmentId: EntityId | null;
  actorUserId: EntityId | null;
  actorAuthUserId: EntityId | null;
  correlationId: EntityId | null;
  causationId: EntityId | null;
  requestId: string | null;
  payload: Readonly<Record<string, unknown>>;
  metadata: Readonly<Record<string, unknown>>;
  payloadHash: string;
  eventHash: string;
  status: IntegrationEventStatus;
  priority: IntegrationEventPriority;
  attempts: number;
  maxAttempts: number;
  availableAt: string;
  claimedBy: string | null;
  claimedAt: string | null;
  leaseExpiresAt: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  succeededAt: string | null;
  failedAt: string | null;
  deadLetteredAt: string | null;
  nextRetryAt: string | null;
  outboxModelVersion: number;
  occurredAt: string;
  recordedAt: string;
  updatedAt: string;
  rowVersion: number;
}

export interface IntegrationDeliveryAttempt {
  id: EntityId;
  eventId: EntityId;
  attemptNumber: number;
  status: IntegrationDeliveryStatus;
  workerId: string | null;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  metadata: Readonly<Record<string, unknown>>;
}

export interface IntegrationEventTypeContract {
  id: EntityId;
  typeCode: string;
  version: number;
  category: IntegrationEventCategory;
  classification: IntegrationEventClassification;
  aggregateType: string;
  description: string | null;
  status: "ACTIVE" | "DEPRECATED" | "RETIRED";
  isSystem: boolean;
}

export interface IntegrationStatistics {
  total: number;
  byStatus: Readonly<Record<string, number>>;
  byCategory: Readonly<Record<string, number>>;
}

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

/** Client-side redaction — never send these keys in payloads. */
export function redactIntegrationPayloadClient(input: unknown): unknown {
  if (input === null || typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map(redactIntegrationPayloadClient);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? "[REDACTED]" : redactIntegrationPayloadClient(v);
  }
  return out;
}
