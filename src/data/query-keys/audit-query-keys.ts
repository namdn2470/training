import type { QueryKey } from "./query-key-types";
import type { AuditQuery } from "@/application/dto/audit";

const ROOT = "audit" as const;

function normalize(q: AuditQuery): Record<string, string | number> {
  return {
    tenantId: q.tenantId ?? "",
    category: q.category ?? "",
    severity: q.severity ?? "",
    eventType: q.eventType ?? "",
    actorUserId: q.actorUserId ?? "",
    resourceType: q.resourceType ?? "",
    resourceId: q.resourceId ?? "",
    from: q.from ?? "",
    to: q.to ?? "",
    limit: q.limit ?? 0,
    offset: q.offset ?? 0,
  };
}

export const auditQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,
  list: (q: AuditQuery): QueryKey => [ROOT, "list", normalize(q)] as const,
  event: (id: string): QueryKey => [ROOT, "event", id] as const,
  statistics: (input: {
    tenantId?: string | null;
    from?: string | null;
    to?: string | null;
  }): QueryKey =>
    [ROOT, "statistics", input.tenantId ?? "all", input.from ?? "", input.to ?? ""] as const,
  integrity: (tenantId: string | null): QueryKey =>
    [ROOT, "integrity", tenantId ?? "__global__"] as const,
} as const;
