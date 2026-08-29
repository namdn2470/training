import { useQuery } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type { AuditEventRowRecord } from "@/data/contracts";

export type AuditEventFilters = {
  from?: string | null;
  to?: string | null;
  actor?: string | null;
  action?: string | null;
  category?: string | null;
  outcome?: string | null;
  page?: number;
  pageSize?: number;
};

export type AuditEventRow = AuditEventRowRecord;

export type AuditEventPage = {
  rows: AuditEventRow[];
  total: number;
  page: number;
  pageSize: number;
};

export function useAuditEvents(filters: AuditEventFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, Math.min(500, filters.pageSize ?? 50));
  return useQuery({
    queryKey: ["audit-events", filters],
    queryFn: async (): Promise<AuditEventPage> => {
      const { rows, total } = await getRepositories().auditAdmin.listEventsPage(
        {
          from: filters.from,
          to: filters.to,
          actor: filters.actor,
          action: filters.action,
          category: filters.category,
          outcome: filters.outcome,
        },
        page,
        pageSize,
      );
      return { rows, total, page, pageSize };
    },
    staleTime: 10_000,
  });
}

export async function fetchAllAuditEvents(
  filters: Omit<AuditEventFilters, "page" | "pageSize">,
  maxRows = 10000,
): Promise<AuditEventRow[]> {
  return getRepositories().auditAdmin.fetchAllEvents(
    {
      from: filters.from,
      to: filters.to,
      actor: filters.actor,
      action: filters.action,
      category: filters.category,
      outcome: filters.outcome,
    },
    maxRows,
  );
}
