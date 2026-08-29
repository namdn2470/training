import { useQuery } from "@tanstack/react-query";
import { integrationEventQueryKeys } from "@/data/query-keys/integration-event-query-keys";
import { useAuth } from "@/features/auth/use-auth";
import { useAnyPermission } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";
import { getIntegrationEventService } from "./integration-event-service-singleton";
import type { IntegrationEventQuery } from "@/application/dto/integration";
import { normalizeIntegrationEventQuery } from "@/application/dto/integration";
import type { EntityId } from "@/domain/common/ids";

function useCanReadIntegration(): boolean {
  // Gated on AUDIT_LOGS_VIEW in the client permission map today; DB RLS +
  // SECURITY DEFINER RPCs enforce the fine-grained `integration.outbox.view`
  // permission server-side.
  return useAnyPermission([PERMISSIONS.AUDIT_LOGS_VIEW]);
}

export function useIntegrationEvents(query: IntegrationEventQuery) {
  const { user } = useAuth();
  const canRead = useCanReadIntegration();
  const q = normalizeIntegrationEventQuery(query);
  return useQuery({
    queryKey: integrationEventQueryKeys.list(q),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getIntegrationEventService().listEvents(q);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useIntegrationEvent(id: EntityId | null | undefined) {
  const { user } = useAuth();
  const canRead = useCanReadIntegration();
  return useQuery({
    queryKey: integrationEventQueryKeys.event(id ?? ""),
    enabled: !!user?.id && canRead && !!id,
    queryFn: async () => {
      if (!id) return null;
      const r = await getIntegrationEventService().getEvent(id);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useIntegrationDeliveryAttempts(eventId: EntityId | null | undefined) {
  const { user } = useAuth();
  const canRead = useCanReadIntegration();
  return useQuery({
    queryKey: integrationEventQueryKeys.attempts(eventId ?? ""),
    enabled: !!user?.id && canRead && !!eventId,
    queryFn: async () => {
      if (!eventId) return [];
      const r = await getIntegrationEventService().listDeliveryAttempts(eventId);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useIntegrationStatistics(input: {
  tenantId?: EntityId | null;
  from?: string | null;
  to?: string | null;
}) {
  const { user } = useAuth();
  const canRead = useCanReadIntegration();
  return useQuery({
    queryKey: integrationEventQueryKeys.statistics(input),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getIntegrationEventService().getStatistics(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 30_000,
  });
}

export function useIntegrationRegistry() {
  const { user } = useAuth();
  const canRead = useCanReadIntegration();
  return useQuery({
    queryKey: integrationEventQueryKeys.registry(),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getIntegrationEventService().getRegistry();
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 60_000,
  });
}
