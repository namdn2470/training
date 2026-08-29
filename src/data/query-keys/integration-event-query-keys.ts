import type { QueryKey } from "./query-key-types";
import type { IntegrationEventQuery } from "@/application/dto/integration";

const ROOT = "integration-events" as const;

function normalize(q: IntegrationEventQuery): Record<string, string | number> {
  return {
    tenantId: q.tenantId ?? "",
    status: q.status ?? "",
    eventType: q.eventType ?? "",
    aggregateType: q.aggregateType ?? "",
    aggregateId: q.aggregateId ?? "",
    from: q.from ?? "",
    to: q.to ?? "",
    limit: q.limit ?? 0,
    offset: q.offset ?? 0,
  };
}

export const integrationEventQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,
  list: (q: IntegrationEventQuery): QueryKey => [ROOT, "list", normalize(q)] as const,
  event: (id: string): QueryKey => [ROOT, "event", id] as const,
  attempts: (eventId: string): QueryKey => [ROOT, "attempts", eventId] as const,
  statistics: (input: {
    tenantId?: string | null;
    from?: string | null;
    to?: string | null;
  }): QueryKey =>
    [ROOT, "statistics", input.tenantId ?? "all", input.from ?? "", input.to ?? ""] as const,
  registry: (): QueryKey => [ROOT, "registry"] as const,
} as const;
