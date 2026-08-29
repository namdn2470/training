import type { EntityId } from "@/domain/common/ids";
import type { IntegrationEventStatus } from "@/domain/entities/integration-event";

export interface IntegrationEventQuery {
  tenantId?: EntityId | null;
  status?: IntegrationEventStatus | null;
  eventType?: string | null;
  aggregateType?: string | null;
  aggregateId?: EntityId | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
  offset?: number;
}

export const INTEGRATION_QUERY_MAX_LIMIT = 200;
export const INTEGRATION_QUERY_DEFAULT_LIMIT = 50;

export function normalizeIntegrationEventQuery(
  q: IntegrationEventQuery | undefined | null,
): IntegrationEventQuery {
  const limit = Math.max(
    1,
    Math.min(INTEGRATION_QUERY_MAX_LIMIT, q?.limit ?? INTEGRATION_QUERY_DEFAULT_LIMIT),
  );
  const offset = Math.max(0, q?.offset ?? 0);
  return { ...(q ?? {}), limit, offset };
}
