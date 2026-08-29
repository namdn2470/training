import { err, ok, type Result } from "@/application/common";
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
import { supabaseClient } from "@/data/client/supabase-client";
import { mapSupabaseError } from "./map-supabase-error";
import {
  mapIntegrationDeliveryAttemptRow,
  mapIntegrationEventRow,
  mapIntegrationEventTypeRow,
  mapIntegrationStatistics,
} from "./integration-event-row";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;

export function createSupabaseIntegrationEventRepository(): IntegrationEventRepository {
  return {
    async listEvents(query: IntegrationEventQuery): Promise<Result<readonly IntegrationEvent[]>> {
      try {
        const q = normalizeIntegrationEventQuery(query);
        const { data, error } = await c().rpc("get_integration_events", {
          p_tenant_id: q.tenantId ?? null,
          p_status: q.status ?? null,
          p_event_type: q.eventType ?? null,
          p_aggregate_type: q.aggregateType ?? null,
          p_aggregate_id: q.aggregateId ?? null,
          p_from: q.from ?? null,
          p_to: q.to ?? null,
          p_limit: q.limit ?? 50,
          p_offset: q.offset ?? 0,
        });
        if (error) return err(mapSupabaseError(error));
        const rows = Array.isArray(data) ? data : [];
        return ok(
          rows.map(mapIntegrationEventRow).filter((e): e is IntegrationEvent => e !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getEvent(id: EntityId): Promise<Result<IntegrationEvent | null>> {
      try {
        const { data, error } = await c().rpc("get_integration_event", { p_id: id });
        if (error) return err(mapSupabaseError(error));
        if (!data) return ok(null);
        const row = Array.isArray(data) ? data[0] : data;
        return ok(row ? mapIntegrationEventRow(row) : null);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listDeliveryAttempts(
      eventId: EntityId,
    ): Promise<Result<readonly IntegrationDeliveryAttempt[]>> {
      try {
        const { data, error } = await c().rpc("get_integration_delivery_attempts", {
          p_event_id: eventId,
        });
        if (error) return err(mapSupabaseError(error));
        const rows = Array.isArray(data) ? data : [];
        return ok(
          rows
            .map(mapIntegrationDeliveryAttemptRow)
            .filter((r): r is IntegrationDeliveryAttempt => r !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getStatistics(input: {
      tenantId?: EntityId | null;
      from?: string | null;
      to?: string | null;
    }): Promise<Result<IntegrationStatistics>> {
      try {
        const { data, error } = await c().rpc("get_integration_statistics", {
          p_tenant_id: input.tenantId ?? null,
          p_from: input.from ?? null,
          p_to: input.to ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(mapIntegrationStatistics(data));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getRegistry(): Promise<Result<readonly IntegrationEventTypeContract[]>> {
      try {
        const { data, error } = await c().rpc("get_integration_event_registry");
        if (error) return err(mapSupabaseError(error));
        const rows = Array.isArray(data) ? data : [];
        return ok(
          rows
            .map(mapIntegrationEventTypeRow)
            .filter((r): r is IntegrationEventTypeContract => r !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async replayDeadLetter(id: EntityId, reason?: string | null): Promise<Result<void>> {
      try {
        const { error } = await c().rpc("replay_integration_event", {
          p_event_id: id,
          p_reason: reason ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(undefined);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
  };
}
