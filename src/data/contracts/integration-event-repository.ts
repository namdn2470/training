import type { Result } from "@/application/common";
import type {
  IntegrationEvent,
  IntegrationDeliveryAttempt,
  IntegrationEventTypeContract,
  IntegrationStatistics,
} from "@/domain/entities/integration-event";
import type { IntegrationEventQuery } from "@/application/dto/integration";
import type { EntityId } from "@/domain/common/ids";

/**
 * Read-only integration event repository. Writes (enqueue / claim / complete /
 * fail / replay) are backend-only via trusted SECURITY DEFINER RPCs.
 */
export interface IntegrationEventRepository {
  listEvents(query: IntegrationEventQuery): Promise<Result<readonly IntegrationEvent[]>>;
  getEvent(id: EntityId): Promise<Result<IntegrationEvent | null>>;
  listDeliveryAttempts(eventId: EntityId): Promise<Result<readonly IntegrationDeliveryAttempt[]>>;
  getStatistics(input: {
    tenantId?: EntityId | null;
    from?: string | null;
    to?: string | null;
  }): Promise<Result<IntegrationStatistics>>;
  getRegistry(): Promise<Result<readonly IntegrationEventTypeContract[]>>;
  replayDeadLetter(id: EntityId, reason?: string | null): Promise<Result<void>>;
}
