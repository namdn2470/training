import type { Result } from "@/application/common";
import type {
  AuditEvent,
  AuditIntegritySummary,
  AuditStatistics,
} from "@/domain/entities/audit-event";
import type { AuditQuery } from "@/application/dto/audit";
import type { AuditRepository } from "@/data/contracts";
import type { EntityId } from "@/domain/common/ids";

/**
 * Read-only audit service. All writes happen server-side through the trusted
 * `append_audit_event` SQL function — never expose an insert path here.
 */
export class AuditService {
  constructor(private readonly repo: AuditRepository) {}

  listEvents(query: AuditQuery): Promise<Result<readonly AuditEvent[]>> {
    return this.repo.listEvents(query);
  }
  getEvent(id: EntityId): Promise<Result<AuditEvent | null>> {
    return this.repo.getEvent(id);
  }
  getStatistics(input: {
    tenantId?: EntityId | null;
    from?: string | null;
    to?: string | null;
  }): Promise<Result<AuditStatistics>> {
    return this.repo.getStatistics(input);
  }
  verifyChain(tenantId: EntityId | null): Promise<Result<AuditIntegritySummary>> {
    return this.repo.verifyChain(tenantId);
  }
}
