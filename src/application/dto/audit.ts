import type { EntityId } from "@/domain/common/ids";
import type { AuditEventCategory, AuditSeverity } from "@/domain/entities/audit-event";

export interface AuditQuery {
  tenantId?: EntityId | null;
  category?: AuditEventCategory | null;
  severity?: AuditSeverity | null;
  eventType?: string | null;
  actorUserId?: EntityId | null;
  resourceType?: string | null;
  resourceId?: EntityId | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
  offset?: number;
}

export const AUDIT_QUERY_MAX_LIMIT = 200;
export const AUDIT_QUERY_DEFAULT_LIMIT = 50;

export function normalizeAuditQuery(q: AuditQuery | undefined | null): AuditQuery {
  const limit = Math.max(1, Math.min(AUDIT_QUERY_MAX_LIMIT, q?.limit ?? AUDIT_QUERY_DEFAULT_LIMIT));
  const offset = Math.max(0, q?.offset ?? 0);
  return { ...(q ?? {}), limit, offset };
}
