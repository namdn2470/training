import { ok, type Result } from "@/application/common";
import type {
  AuditEvent,
  AuditIntegritySummary,
  AuditStatistics,
} from "@/domain/entities/audit-event";
import type { AuditQuery } from "@/application/dto/audit";
import { normalizeAuditQuery } from "@/application/dto/audit";
import type { AuditRepository } from "@/data/contracts";
import type { EntityId } from "@/domain/common/ids";

export function createMockAuditRepository(
  fixture: { events?: readonly AuditEvent[] } = {},
): AuditRepository {
  const events = fixture.events ?? [];
  return {
    async listEvents(query: AuditQuery): Promise<Result<readonly AuditEvent[]>> {
      const q = normalizeAuditQuery(query);
      let rows = events.slice();
      if (q.tenantId) rows = rows.filter((e) => e.tenantId === q.tenantId);
      if (q.category) rows = rows.filter((e) => e.eventCategory === q.category);
      if (q.severity) rows = rows.filter((e) => e.severity === q.severity);
      if (q.eventType) rows = rows.filter((e) => e.eventType === q.eventType);
      if (q.actorUserId) rows = rows.filter((e) => e.actorUserId === q.actorUserId);
      if (q.resourceType) rows = rows.filter((e) => e.resourceType === q.resourceType);
      if (q.resourceId) rows = rows.filter((e) => e.resourceId === q.resourceId);
      if (q.from) rows = rows.filter((e) => e.recordedAt >= q.from!);
      if (q.to) rows = rows.filter((e) => e.recordedAt <= q.to!);
      rows.sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : a.recordedAt > b.recordedAt ? -1 : 0));
      return ok(rows.slice(q.offset ?? 0, (q.offset ?? 0) + (q.limit ?? 50)));
    },
    async getEvent(id: EntityId): Promise<Result<AuditEvent | null>> {
      return ok(events.find((e) => e.id === id) ?? null);
    },
    async getStatistics(): Promise<Result<AuditStatistics>> {
      const byCategory: Record<string, number> = {};
      const bySeverity: Record<string, number> = {};
      const byOutcome: Record<string, number> = {};
      for (const e of events) {
        byCategory[e.eventCategory] = (byCategory[e.eventCategory] ?? 0) + 1;
        bySeverity[e.severity] = (bySeverity[e.severity] ?? 0) + 1;
        byOutcome[e.outcome] = (byOutcome[e.outcome] ?? 0) + 1;
      }
      return ok({ total: events.length, byCategory, bySeverity, byOutcome });
    },
    async verifyChain(tenantId: EntityId | null): Promise<Result<AuditIntegritySummary>> {
      return ok({
        tenantKey: tenantId ?? "__global__",
        eventsChecked: events.length,
        verified: events.length,
        brokenEventId: null,
        expectedPreviousHash: null,
        actualPreviousHash: null,
        headHash: events.at(-1)?.eventHash ?? "0".repeat(64),
        verifiedAt: new Date(0).toISOString(),
      });
    },
  };
}
