import type { QueryKey } from "./query-key-types";
import type { BackgroundJobQuery, BackgroundScheduleQuery } from "@/application/dto/background-job";

const ROOT = "background-jobs" as const;

function normalize(q: BackgroundJobQuery): Record<string, string | number> {
  return {
    tenantId: q.tenantId ?? "",
    status: q.status ?? "",
    jobKey: q.jobKey ?? "",
    queueName: q.queueName ?? "",
    from: q.from ?? "",
    to: q.to ?? "",
    limit: q.limit ?? 0,
    offset: q.offset ?? 0,
  };
}

export const backgroundJobQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,
  list: (q: BackgroundJobQuery): QueryKey => [ROOT, "list", normalize(q)] as const,
  job: (id: string): QueryKey => [ROOT, "job", id] as const,
  attempts: (jobId: string): QueryKey => [ROOT, "attempts", jobId] as const,
  deadLetters: (limit: number): QueryKey => [ROOT, "dead-letters", limit] as const,
  statistics: (tenantId: string): QueryKey => [ROOT, "statistics", tenantId] as const,
  schedules: (q: BackgroundScheduleQuery): QueryKey =>
    [ROOT, "schedules", q.tenantId ?? ""] as const,
  scheduleFirings: (id: string, limit: number): QueryKey =>
    [ROOT, "schedule-firings", id, limit] as const,
  workers: (): QueryKey => [ROOT, "workers"] as const,
  workerHealth: (): QueryKey => [ROOT, "worker-health"] as const,
  runtimeHealth: (): QueryKey => [ROOT, "runtime-health"] as const,
  registry: (): QueryKey => [ROOT, "registry"] as const,
} as const;
