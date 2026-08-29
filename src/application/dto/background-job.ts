import type { EntityId } from "@/domain/common/ids";
import type { BackgroundJobStatus } from "@/domain/entities/background-job";

export interface BackgroundJobQuery {
  tenantId?: EntityId | null;
  status?: BackgroundJobStatus | null;
  jobKey?: string | null;
  queueName?: string | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
  offset?: number;
}

export interface BackgroundScheduleQuery {
  tenantId?: EntityId | null;
}

export const BACKGROUND_JOB_QUERY_MAX_LIMIT = 200;
export const BACKGROUND_JOB_QUERY_DEFAULT_LIMIT = 50;

export function normalizeBackgroundJobQuery(
  q: BackgroundJobQuery | null | undefined,
): BackgroundJobQuery {
  const limit = Math.max(
    1,
    Math.min(BACKGROUND_JOB_QUERY_MAX_LIMIT, q?.limit ?? BACKGROUND_JOB_QUERY_DEFAULT_LIMIT),
  );
  const offset = Math.max(0, q?.offset ?? 0);
  return { ...(q ?? {}), limit, offset };
}
