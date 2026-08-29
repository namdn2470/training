import { err, ok, type Result } from "@/application/common";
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
import { supabaseClient } from "@/data/client/supabase-client";
import { mapSupabaseError } from "./map-supabase-error";
import {
  mapBackgroundJobTypeRow,
  mapBackgroundJobSummaryRow,
  mapBackgroundJobDetailRow,
  mapBackgroundJobAttemptRow,
  mapBackgroundScheduleRow,
  mapBackgroundScheduleFiringRow,
  mapBackgroundWorkerRow,
  mapBackgroundWorkerHealth,
  mapBackgroundRuntimeHealth,
  mapBackgroundJobStatistics,
} from "./background-job-row";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;
const rows = (data: unknown): Record<string, unknown>[] =>
  Array.isArray(data) ? (data as Record<string, unknown>[]) : [];

export function createSupabaseBackgroundJobRepository(): BackgroundJobRepository {
  return {
    async listJobs(query: BackgroundJobQuery): Promise<Result<readonly BackgroundJobSummary[]>> {
      try {
        const q = normalizeBackgroundJobQuery(query);
        const { data, error } = await c().rpc("get_background_jobs", {
          p_tenant_id: q.tenantId ?? null,
          p_status: q.status ?? null,
          p_job_key: q.jobKey ?? null,
          p_queue_name: q.queueName ?? null,
          p_from: q.from ?? null,
          p_to: q.to ?? null,
          p_limit: q.limit ?? 50,
          p_offset: q.offset ?? 0,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundJobSummaryRow)
            .filter((x): x is BackgroundJobSummary => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getJob(id: EntityId): Promise<Result<BackgroundJobDetail | null>> {
      try {
        const { data, error } = await c().rpc("get_background_job_by_id", { p_job_id: id });
        if (error) return err(mapSupabaseError(error));
        if (!data) return ok(null);
        return ok(mapBackgroundJobDetailRow(data as Record<string, unknown>));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listAttempts(jobId: EntityId): Promise<Result<readonly BackgroundJobAttempt[]>> {
      try {
        const { data, error } = await c().rpc("get_background_job_attempts", { p_job_id: jobId });
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundJobAttemptRow)
            .filter((x): x is BackgroundJobAttempt => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listDeadLetters(limit = 50): Promise<Result<readonly BackgroundJobSummary[]>> {
      try {
        const { data, error } = await c().rpc("get_background_dead_letters", { p_limit: limit });
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundJobSummaryRow)
            .filter((x): x is BackgroundJobSummary => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getStatistics(tenantId?: EntityId | null): Promise<Result<BackgroundJobStatistics>> {
      try {
        const { data, error } = await c().rpc("get_background_job_statistics", {
          p_tenant_id: tenantId ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(mapBackgroundJobStatistics(data));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listSchedules(
      query: BackgroundScheduleQuery,
    ): Promise<Result<readonly BackgroundSchedule[]>> {
      try {
        const { data, error } = await c().rpc("get_background_schedules", {
          p_tenant_id: query.tenantId ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundScheduleRow)
            .filter((x): x is BackgroundSchedule => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listScheduleFirings(
      scheduleId: EntityId,
      limit = 50,
    ): Promise<Result<readonly BackgroundScheduleFiring[]>> {
      try {
        const { data, error } = await c().rpc("get_background_schedule_firings", {
          p_schedule_id: scheduleId,
          p_limit: limit,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundScheduleFiringRow)
            .filter((x): x is BackgroundScheduleFiring => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listWorkers(): Promise<Result<readonly BackgroundWorkerSummary[]>> {
      try {
        const { data, error } = await c().rpc("get_background_workers");
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundWorkerRow)
            .filter((x): x is BackgroundWorkerSummary => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getWorkerHealth(): Promise<Result<BackgroundWorkerHealth>> {
      try {
        const { data, error } = await c().rpc("get_background_worker_health");
        if (error) return err(mapSupabaseError(error));
        return ok(mapBackgroundWorkerHealth(data));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getRuntimeHealth(): Promise<Result<BackgroundRuntimeHealth>> {
      try {
        const { data, error } = await c().rpc("get_background_runtime_health");
        if (error) return err(mapSupabaseError(error));
        return ok(mapBackgroundRuntimeHealth(data));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async listRegistry(): Promise<Result<readonly BackgroundJobType[]>> {
      try {
        const { data, error } = await c().rpc("get_background_job_registry");
        if (error) return err(mapSupabaseError(error));
        return ok(
          rows(data)
            .map(mapBackgroundJobTypeRow)
            .filter((x): x is BackgroundJobType => x !== null),
        );
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
  };
}
