import type { Result } from "@/application/common";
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
import type { BackgroundJobRepository } from "@/data/contracts/background-job-repository";
import type { EntityId } from "@/domain/common/ids";

/**
 * Read-only application service. All mutation (enqueue/claim/complete/worker) happens
 * server-side via SECURITY DEFINER RPCs — never through this service.
 */
export class BackgroundJobService {
  constructor(private readonly repo: BackgroundJobRepository) {}

  listJobs(q: BackgroundJobQuery): Promise<Result<readonly BackgroundJobSummary[]>> {
    return this.repo.listJobs(q);
  }
  getJob(id: EntityId): Promise<Result<BackgroundJobDetail | null>> {
    return this.repo.getJob(id);
  }
  listAttempts(jobId: EntityId): Promise<Result<readonly BackgroundJobAttempt[]>> {
    return this.repo.listAttempts(jobId);
  }
  listDeadLetters(limit?: number): Promise<Result<readonly BackgroundJobSummary[]>> {
    return this.repo.listDeadLetters(limit);
  }
  getStatistics(tenantId?: EntityId | null): Promise<Result<BackgroundJobStatistics>> {
    return this.repo.getStatistics(tenantId);
  }
  listSchedules(q: BackgroundScheduleQuery): Promise<Result<readonly BackgroundSchedule[]>> {
    return this.repo.listSchedules(q);
  }
  listScheduleFirings(
    id: EntityId,
    limit?: number,
  ): Promise<Result<readonly BackgroundScheduleFiring[]>> {
    return this.repo.listScheduleFirings(id, limit);
  }
  listWorkers(): Promise<Result<readonly BackgroundWorkerSummary[]>> {
    return this.repo.listWorkers();
  }
  getWorkerHealth(): Promise<Result<BackgroundWorkerHealth>> {
    return this.repo.getWorkerHealth();
  }
  getRuntimeHealth(): Promise<Result<BackgroundRuntimeHealth>> {
    return this.repo.getRuntimeHealth();
  }
  listRegistry(): Promise<Result<readonly BackgroundJobType[]>> {
    return this.repo.listRegistry();
  }
}
