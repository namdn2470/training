import { ok, type Result } from "@/application/common";
import type {
  IntegrationEvent,
  IntegrationDeliveryAttempt,
  IntegrationEventTypeContract,
  IntegrationStatistics,
} from "@/domain/entities/integration-event";
import type { IntegrationEventQuery } from "@/application/dto/integration";
import { normalizeIntegrationEventQuery } from "@/application/dto/integration";
import type { IntegrationEventRepository } from "@/data/contracts";
import type { EntityId } from "@/domain/common/ids";

export function createMockIntegrationEventRepository(
  fixture: {
    events?: readonly IntegrationEvent[];
    attempts?: readonly IntegrationDeliveryAttempt[];
    registry?: readonly IntegrationEventTypeContract[];
  } = {},
): IntegrationEventRepository {
  const events = fixture.events ?? [];
  const attempts = fixture.attempts ?? [];
  const registry = fixture.registry ?? [];
  return {
    async listEvents(query: IntegrationEventQuery): Promise<Result<readonly IntegrationEvent[]>> {
      const q = normalizeIntegrationEventQuery(query);
      let rows = events.slice();
      if (q.tenantId) rows = rows.filter((e) => e.tenantId === q.tenantId);
      if (q.status) rows = rows.filter((e) => e.status === q.status);
      if (q.eventType) rows = rows.filter((e) => e.eventType === q.eventType);
      if (q.aggregateType) rows = rows.filter((e) => e.aggregateType === q.aggregateType);
      if (q.aggregateId) rows = rows.filter((e) => e.aggregateId === q.aggregateId);
      if (q.from) rows = rows.filter((e) => e.recordedAt >= q.from!);
      if (q.to) rows = rows.filter((e) => e.recordedAt <= q.to!);
      rows.sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : a.recordedAt > b.recordedAt ? -1 : 0));
      return ok(rows.slice(q.offset ?? 0, (q.offset ?? 0) + (q.limit ?? 50)));
    },
    async getEvent(id: EntityId): Promise<Result<IntegrationEvent | null>> {
      return ok(events.find((e) => e.id === id) ?? null);
    },
    async listDeliveryAttempts(
      eventId: EntityId,
    ): Promise<Result<readonly IntegrationDeliveryAttempt[]>> {
      const rows = attempts
        .filter((a) => a.eventId === eventId)
        .slice()
        .sort((a, b) => a.attemptNumber - b.attemptNumber);
      return ok(rows);
    },
    async getStatistics(): Promise<Result<IntegrationStatistics>> {
      const byStatus: Record<string, number> = {};
      const byCategory: Record<string, number> = {};
      for (const e of events) {
        byStatus[e.status] = (byStatus[e.status] ?? 0) + 1;
        byCategory[e.eventCategory] = (byCategory[e.eventCategory] ?? 0) + 1;
      }
      return ok({ total: events.length, byStatus, byCategory });
    },
    async getRegistry(): Promise<Result<readonly IntegrationEventTypeContract[]>> {
      return ok(registry);
    },
    async replayDeadLetter(): Promise<Result<void>> {
      return ok(undefined);
    },
  };
}
