import type { Result } from "@/application/common";
import type {
  IntegrationEvent,
  IntegrationDeliveryAttempt,
  IntegrationEventTypeContract,
  IntegrationStatistics,
} from "@/domain/entities/integration-event";
import type { IntegrationEventQuery } from "@/application/dto/integration";
import type { IntegrationEventRepository } from "@/data/contracts";
import type { EntityId } from "@/domain/common/ids";

/**
 * Read-only integration event service. Writes (enqueue / claim / complete /
 * fail / replay) happen server-side via SECURITY DEFINER SQL functions.
 */
export class IntegrationEventService {
  constructor(private readonly repo: IntegrationEventRepository) {}

  listEvents(query: IntegrationEventQuery): Promise<Result<readonly IntegrationEvent[]>> {
    return this.repo.listEvents(query);
  }
  getEvent(id: EntityId): Promise<Result<IntegrationEvent | null>> {
    return this.repo.getEvent(id);
  }
  listDeliveryAttempts(eventId: EntityId): Promise<Result<readonly IntegrationDeliveryAttempt[]>> {
    return this.repo.listDeliveryAttempts(eventId);
  }
  getStatistics(input: {
    tenantId?: EntityId | null;
    from?: string | null;
    to?: string | null;
  }): Promise<Result<IntegrationStatistics>> {
    return this.repo.getStatistics(input);
  }
  getRegistry(): Promise<Result<readonly IntegrationEventTypeContract[]>> {
    return this.repo.getRegistry();
  }
  replayDeadLetter(id: EntityId, reason?: string | null): Promise<Result<void>> {
    return this.repo.replayDeadLetter(id, reason);
  }
}
