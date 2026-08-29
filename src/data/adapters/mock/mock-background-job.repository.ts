import { ok, type Result } from "@/application/common";
import type { BackgroundJobRepository } from "@/data/contracts/background-job-repository";
import type {
  BackgroundJobType,
  BackgroundJobSummary,
  BackgroundJobDetail,
  BackgroundJobAttempt,
  BackgroundSchedule,
  BackgroundScheduleFiring,
  BackgroundWorkerSummary,
  BackgroundWorkerHealth,
  BackgroundRuntimeHealth,
  BackgroundJobStatistics,
} from "@/domain/entities/background-job";
import type { BackgroundJobQuery, BackgroundScheduleQuery } from "@/application/dto/background-job";
import { normalizeBackgroundJobQuery } from "@/application/dto/background-job";
import type { EntityId } from "@/domain/common/ids";

export function createMockBackgroundJobRepository(
  fixture: {
    jobs?: readonly BackgroundJobDetail[];
    attempts?: readonly BackgroundJobAttempt[];
    schedules?: readonly BackgroundSchedule[];
    firings?: readonly BackgroundScheduleFiring[];
    workers?: readonly BackgroundWorkerSummary[];
    registry?: readonly BackgroundJobType[];
  } = {},
): BackgroundJobRepository {
  const jobs = fixture.jobs ?? [];
  const attempts = fixture.attempts ?? [];
  const schedules = fixture.schedules ?? [];
  const firings = fixture.firings ?? [];
  const workers = fixture.workers ?? [];
  const registry = fixture.registry ?? [];

  return {
    async listJobs(query: BackgroundJobQuery): Promise<Result<readonly BackgroundJobSummary[]>> {
      const q = normalizeBackgroundJobQuery(query);
      let rows: readonly BackgroundJobDetail[] = jobs;
      if (q.tenantId) rows = rows.filter((j) => j.tenantId === q.tenantId);
      if (q.status) rows = rows.filter((j) => j.status === q.status);
      if (q.jobKey) rows = rows.filter((j) => j.jobKey === q.jobKey);
      if (q.queueName) rows = rows.filter((j) => j.queueName === q.queueName);
      const sorted = rows
        .slice()
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
      return ok(sorted.slice(q.offset ?? 0, (q.offset ?? 0) + (q.limit ?? 50)));
    },
    async getJob(id: EntityId) {
      return ok(jobs.find((j) => j.id === id) ?? null);
    },
    async listAttempts(jobId: EntityId) {
      return ok(
        attempts
          .filter((a) => a.jobId === jobId)
          .slice()
          .sort((a, b) => a.attemptNumber - b.attemptNumber),
      );
    },
    async listDeadLetters(limit = 50) {
      return ok(jobs.filter((j) => j.status === "DEAD_LETTER").slice(0, limit));
    },
    async getStatistics(): Promise<Result<BackgroundJobStatistics>> {
      const byStatus: Record<string, number> = {};
      for (const j of jobs) byStatus[j.status] = (byStatus[j.status] ?? 0) + 1;
      return ok({ total: jobs.length, byStatus });
    },
    async listSchedules(q: BackgroundScheduleQuery) {
      return ok(q.tenantId ? schedules.filter((s) => s.tenantId === q.tenantId) : schedules);
    },
    async listScheduleFirings(scheduleId: EntityId, limit = 50) {
      return ok(firings.filter((f) => f.scheduleId === scheduleId).slice(0, limit));
    },
    async listWorkers() {
      return ok(workers);
    },
    async getWorkerHealth(): Promise<Result<BackgroundWorkerHealth>> {
      return ok({
        active: workers.filter((w) => w.status === "ACTIVE").length,
        draining: workers.filter((w) => w.status === "DRAINING").length,
        offline: workers.filter((w) => w.status === "OFFLINE" || w.status === "STOPPED").length,
        unhealthy: workers.filter((w) => w.status === "UNHEALTHY").length,
        oldestHeartbeatAgeSeconds: 0,
        staleLeaseCount: 0,
      });
    },
    async getRuntimeHealth(): Promise<Result<BackgroundRuntimeHealth>> {
      return ok({
        pending: jobs.filter((j) => j.status === "PENDING").length,
        scheduled: jobs.filter((j) => j.status === "SCHEDULED").length,
        running: jobs.filter((j) => j.status === "RUNNING").length,
        retry: jobs.filter((j) => j.status === "RETRY").length,
        succeededLast24h: jobs.filter((j) => j.status === "SUCCEEDED").length,
        failedLast24h: jobs.filter((j) => j.status === "FAILED").length,
        deadLetter: jobs.filter((j) => j.status === "DEAD_LETTER").length,
        staleLeases: 0,
        oldestPendingAgeSeconds: 0,
        nextDueScheduleAt: null,
      });
    },
    async listRegistry() {
      return ok(registry);
    },
  };
}
