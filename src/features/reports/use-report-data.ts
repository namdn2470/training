import { useQuery } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";

export type DateRange = { from: Date; to: Date };

const isoDate = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const qk = {
  summary: (t: string | null, f: string, to: string) => ["reports", "summary", t, f, to] as const,
  monthly: (t: string | null, y: number) => ["reports", "monthly", t, y] as const,
  distribution: (t: string | null, f: string, to: string) =>
    ["reports", "distribution", t, f, to] as const,
  upcoming: (t: string | null) => ["reports", "upcoming", t] as const,
  recent: (t: string | null) => ["reports", "recent", t] as const,
  unitStats: (t: string | null, f: string, to: string) =>
    ["reports", "unit-stats", t, f, to] as const,
};

export function useReportSummary(tenantId: string | null, range: DateRange) {
  const from = isoDate(range.from);
  const to = isoDate(range.to);
  return useQuery({
    queryKey: qk.summary(tenantId, from, to),
    enabled: !!tenantId,
    queryFn: async () => getRepositories().reports.getSummary(tenantId!, { from, to }),
  });
}

export function useMonthlySeries(tenantId: string | null, year: number) {
  return useQuery({
    queryKey: qk.monthly(tenantId, year),
    enabled: !!tenantId,
    queryFn: async () => getRepositories().reports.getMonthlySeries(tenantId!, year),
  });
}

export function useFacilityDistribution(tenantId: string | null, range: DateRange) {
  const from = isoDate(range.from);
  const to = isoDate(range.to);
  return useQuery({
    queryKey: qk.distribution(tenantId, from, to),
    enabled: !!tenantId,
    queryFn: async () => getRepositories().reports.getFacilityDistribution(tenantId!, { from, to }),
  });
}

export function useUpcomingClasses(tenantId: string | null, limit = 5) {
  return useQuery({
    queryKey: qk.upcoming(tenantId),
    enabled: !!tenantId,
    queryFn: async () => getRepositories().reports.getUpcomingClasses(tenantId!, limit),
  });
}

export function useRecentEnrollments(tenantId: string | null, limit = 5) {
  return useQuery({
    queryKey: qk.recent(tenantId),
    enabled: !!tenantId,
    queryFn: async () => getRepositories().reports.getRecentEnrollments(tenantId!, limit),
  });
}

export function useUnitStats(tenantId: string | null, range: DateRange) {
  const from = isoDate(range.from);
  const to = isoDate(range.to);
  return useQuery({
    queryKey: qk.unitStats(tenantId, from, to),
    enabled: !!tenantId,
    queryFn: async () => getRepositories().reports.getUnitStats(tenantId!, { from, to }),
  });
}
