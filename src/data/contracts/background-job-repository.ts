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
import type { EntityId } from "@/domain/common/ids";

/**
 * Browser-safe, read-only background-job repository.
 * All mutation (enqueue / claim / complete / worker lifecycle) is backend-only via
 * SECURITY DEFINER RPCs. This contract intentionally exposes no write methods.
 */
export interface BackgroundJobRepository {
  listJobs(query: BackgroundJobQuery): Promise<Result<readonly BackgroundJobSummary[]>>;
  getJob(id: EntityId): Promise<Result<BackgroundJobDetail | null>>;
  listAttempts(jobId: EntityId): Promise<Result<readonly BackgroundJobAttempt[]>>;
  listDeadLetters(limit?: number): Promise<Result<readonly BackgroundJobSummary[]>>;
  getStatistics(tenantId?: EntityId | null): Promise<Result<BackgroundJobStatistics>>;
  listSchedules(query: BackgroundScheduleQuery): Promise<Result<readonly BackgroundSchedule[]>>;
  listScheduleFirings(
    scheduleId: EntityId,
    limit?: number,
  ): Promise<Result<readonly BackgroundScheduleFiring[]>>;
  listWorkers(): Promise<Result<readonly BackgroundWorkerSummary[]>>;
  getWorkerHealth(): Promise<Result<BackgroundWorkerHealth>>;
  getRuntimeHealth(): Promise<Result<BackgroundRuntimeHealth>>;
  listRegistry(): Promise<Result<readonly BackgroundJobType[]>>;
}
