import {
  isIntegrationEventCategory,
  isIntegrationEventClassification,
  isIntegrationEventPriority,
  isIntegrationEventStatus,
  isIntegrationDeliveryStatus,
  type IntegrationEvent,
  type IntegrationDeliveryAttempt,
  type IntegrationEventTypeContract,
  type IntegrationStatistics,
} from "@/domain/entities/integration-event";

function s(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}
function reqStr(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}
function num(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function mapIntegrationEventRow(row: Record<string, unknown>): IntegrationEvent | null {
  if (!row || typeof row.id !== "string") return null;
  if (!isIntegrationEventCategory(row.event_category)) return null;
  if (!isIntegrationEventClassification(row.classification)) return null;
  if (!isIntegrationEventStatus(row.status)) return null;
  if (!isIntegrationEventPriority(row.priority)) return null;
  return {
    id: row.id,
    eventType: reqStr(row.event_type),
    eventVersion: num(row.event_version, 1),
    eventCategory: row.event_category,
    classification: row.classification,
    aggregateType: reqStr(row.aggregate_type),
    aggregateId: reqStr(row.aggregate_id),
    aggregateVersion: num(row.aggregate_version, 1),
    tenantId: s(row.tenant_id),
    facilityId: s(row.facility_id),
    departmentId: s(row.department_id),
    actorUserId: s(row.actor_user_id),
    actorAuthUserId: s(row.actor_auth_user_id),
    correlationId: s(row.correlation_id),
    causationId: s(row.causation_id),
    requestId: s(row.request_id),
    payload: obj(row.payload),
    metadata: obj(row.metadata),
    payloadHash: reqStr(row.payload_hash),
    eventHash: reqStr(row.event_hash),
    status: row.status,
    priority: row.priority,
    attempts: num(row.attempts, 0),
    maxAttempts: num(row.max_attempts, 10),
    availableAt: reqStr(row.available_at),
    claimedBy: s(row.claimed_by),
    claimedAt: s(row.claimed_at),
    leaseExpiresAt: s(row.lease_expires_at),
    lastErrorCode: s(row.last_error_code),
    lastErrorMessage: s(row.last_error_message),
    succeededAt: s(row.succeeded_at),
    failedAt: s(row.failed_at),
    deadLetteredAt: s(row.dead_lettered_at),
    nextRetryAt: s(row.next_retry_at),
    outboxModelVersion: num(row.outbox_model_version, 1),
    occurredAt: reqStr(row.occurred_at),
    recordedAt: reqStr(row.recorded_at),
    updatedAt: reqStr(row.updated_at),
    rowVersion: num(row.row_version, 1),
  };
}

export function mapIntegrationDeliveryAttemptRow(
  row: Record<string, unknown>,
): IntegrationDeliveryAttempt | null {
  if (!row || typeof row.id !== "string") return null;
  if (!isIntegrationDeliveryStatus(row.status)) return null;
  return {
    id: row.id,
    eventId: reqStr(row.event_id),
    attemptNumber: num(row.attempt_number, 0),
    status: row.status,
    workerId: s(row.worker_id),
    startedAt: reqStr(row.started_at),
    finishedAt: s(row.finished_at),
    durationMs: typeof row.duration_ms === "number" ? row.duration_ms : null,
    errorCode: s(row.error_code),
    errorMessage: s(row.error_message),
    metadata: obj(row.metadata),
  };
}

export function mapIntegrationEventTypeRow(
  row: Record<string, unknown>,
): IntegrationEventTypeContract | null {
  if (!row || typeof row.id !== "string") return null;
  if (!isIntegrationEventCategory(row.category)) return null;
  if (!isIntegrationEventClassification(row.classification)) return null;
  const status = row.status;
  if (status !== "ACTIVE" && status !== "DEPRECATED" && status !== "RETIRED") return null;
  return {
    id: row.id,
    typeCode: reqStr(row.type_code),
    version: num(row.version, 1),
    category: row.category,
    classification: row.classification,
    aggregateType: reqStr(row.aggregate_type),
    description: s(row.description),
    status,
    isSystem: row.is_system === true,
  };
}

export function mapIntegrationStatistics(input: unknown): IntegrationStatistics {
  const o = obj(input);
  return {
    total: num(o.total, 0),
    byStatus: obj(o.byStatus) as Record<string, number>,
    byCategory: obj(o.byCategory) as Record<string, number>,
  };
}
