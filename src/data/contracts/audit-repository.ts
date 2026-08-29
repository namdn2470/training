import type { Result } from "@/application/common";
import type {
  AuditEvent,
  AuditIntegritySummary,
  AuditStatistics,
} from "@/domain/entities/audit-event";
import type { AuditQuery } from "@/application/dto/audit";
import type { EntityId } from "@/domain/common/ids";

/**
 * Read-only audit repository. Writes are backend-only via the trusted
 * `append_audit_event` SQL function; frontend must never insert audit rows.
 */
export interface AuditRepository {
  listEvents(query: AuditQuery): Promise<Result<readonly AuditEvent[]>>;
  getEvent(id: EntityId): Promise<Result<AuditEvent | null>>;
  getStatistics(input: {
    tenantId?: EntityId | null;
    from?: string | null;
    to?: string | null;
  }): Promise<Result<AuditStatistics>>;
  verifyChain(tenantId: EntityId | null): Promise<Result<AuditIntegritySummary>>;
}
