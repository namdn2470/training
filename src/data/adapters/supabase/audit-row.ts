import type {
  AuditEvent,
  AuditEventCategory,
  AuditOutcome,
  AuditSeverity,
  AuditActorType,
  AuditIntegritySummary,
  AuditStatistics,
} from "@/domain/entities/audit-event";
import {
  isAuditEventCategory,
  isAuditOutcome,
  isAuditSeverity,
} from "@/domain/entities/audit-event";

const ACTOR_TYPES = new Set<AuditActorType>([
  "USER",
  "SYSTEM",
  "SERVICE",
  "JOB",
  "ANONYMOUS",
  "UNKNOWN",
]);

function s(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}
function reqStr(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}
function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
function strArr(v: unknown): readonly string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string");
}

export function mapAuditEventRow(row: Record<string, unknown>): AuditEvent | null {
  if (!row || typeof row.id !== "string") return null;
  const category = row.event_category;
  const severity = row.severity;
  const outcome = row.outcome;
  if (!isAuditEventCategory(category)) return null;
  if (!isAuditSeverity(severity)) return null;
  if (!isAuditOutcome(outcome)) return null;
  const actorType = ACTOR_TYPES.has(row.actor_type as AuditActorType)
    ? (row.actor_type as AuditActorType)
    : "UNKNOWN";
  return {
    id: row.id,
    tenantId: s(row.tenant_id),
    facilityId: s(row.facility_id),
    departmentId: s(row.department_id),
    eventType: reqStr(row.event_type),
    eventCategory: category,
    severity,
    action: reqStr(row.action),
    outcome,
    actorUserId: s(row.actor_user_id),
    actorAuthUserId: s(row.actor_auth_user_id),
    actorType,
    actorDisplayNameSnapshot: s(row.actor_display_name_snapshot),
    actorRolesSnapshot: strArr(row.actor_roles_snapshot),
    actorPermissionsSnapshot: strArr(row.actor_permissions_snapshot),
    subjectType: s(row.subject_type),
    subjectId: s(row.subject_id),
    resourceType: s(row.resource_type),
    resourceId: s(row.resource_id),
    resourceNameSnapshot: s(row.resource_name_snapshot),
    correlationId: s(row.correlation_id),
    causationId: s(row.causation_id),
    requestId: s(row.request_id),
    requestMethod: s(row.request_method),
    requestRoute: s(row.request_route),
    changeSummary: s(row.change_summary),
    occurredAt: reqStr(row.occurred_at),
    recordedAt: reqStr(row.recorded_at),
    authorizationModelVersion: num(row.authorization_model_version),
    auditModelVersion: num(row.audit_model_version),
    previousHash: reqStr(row.previous_hash),
    eventHash: reqStr(row.event_hash),
  };
}

export function mapAuditStatistics(raw: unknown): AuditStatistics {
  const r = (raw ?? {}) as Record<string, unknown>;
  const asRec = (v: unknown): Record<string, number> => {
    const o = (v ?? {}) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, val] of Object.entries(o)) {
      if (typeof val === "number") out[k] = val;
      else if (typeof val === "string" && !Number.isNaN(Number(val))) out[k] = Number(val);
    }
    return out;
  };
  return {
    total: typeof r.total === "number" ? r.total : Number(r.total ?? 0),
    byCategory: asRec(r.byCategory),
    bySeverity: asRec(r.bySeverity),
    byOutcome: asRec(r.byOutcome),
  };
}

export function mapAuditIntegrity(raw: unknown): AuditIntegritySummary {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    tenantKey: reqStr(r.tenantKey, "__global__"),
    eventsChecked: num(r.eventsChecked),
    verified: num(r.verified),
    brokenEventId: s(r.brokenEventId),
    expectedPreviousHash: s(r.expectedPreviousHash),
    actualPreviousHash: s(r.actualPreviousHash),
    headHash: reqStr(r.headHash, "0".repeat(64)),
    verifiedAt: reqStr(r.verifiedAt),
  };
}
