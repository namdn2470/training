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
import {
  isBackgroundJobStatus,
  isBackgroundJobPriority,
  isBackgroundJobCategory,
  isBackgroundWorkerStatus,
  isBackgroundScheduleType,
  isBackgroundMisfirePolicy,
  isBackgroundOverlapPolicy,
  isBackgroundAttemptStatus,
} from "@/domain/entities/background-job";

type Row = Record<string, unknown>;
const s = (v: unknown): string | null => (typeof v === "string" ? v : null);
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const n = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
const nn = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const b = (v: unknown): boolean => v === true;
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const strArr = (v: unknown): readonly string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export function mapBackgroundJobTypeRow(row: Row): BackgroundJobType | null {
  if (!row || typeof row.id !== "string") return null;
  const category = row.category;
  const prio = row.default_priority;
  if (!isBackgroundJobCategory(category)) return null;
  if (!isBackgroundJobPriority(prio)) return null;
  const classification = str(row.payload_classification, "INTERNAL");
  return {
    id: row.id,
    jobName: str(row.job_name),
    jobVersion: n(row.job_version, 1),
    jobKey: str(row.job_key),
    category,
    description: s(row.description),
    payloadClassification: ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"].includes(
      classification,
    )
      ? (classification as BackgroundJobType["payloadClassification"])
      : "INTERNAL",
    defaultPriority: prio,
    defaultQueue: str(row.default_queue, "default"),
    defaultTimeoutSeconds: n(row.default_timeout_seconds, 300),
    defaultMaxAttempts: n(row.default_max_attempts, 5),
    initialRetryDelaySeconds: n(row.initial_retry_delay_seconds, 30),
    maxRetryDelaySeconds: n(row.max_retry_delay_seconds, 3600),
    leaseSeconds: n(row.lease_seconds, 300),
    maxConcurrencyGlobal: n(row.max_concurrency_global, 1),
    maxConcurrencyPerTenant: n(row.max_concurrency_per_tenant, 1),
    isActive: b(row.is_active),
    isInternal: b(row.is_internal),
    supportsCancellation: b(row.supports_cancellation),
    containsSensitiveData: b(row.contains_sensitive_data),
    handlerContractVersion: n(row.handler_contract_version, 1),
  };
}

function mapSummary(row: Row): BackgroundJobSummary | null {
  if (!row || typeof row.id !== "string") return null;
  const status = row.status;
  const prio = row.priority;
  const cat = row.job_category;
  if (!isBackgroundJobStatus(status)) return null;
  if (!isBackgroundJobPriority(prio)) return null;
  if (!isBackgroundJobCategory(cat)) return null;
  const src = str(row.source_type, "APPLICATION") as BackgroundJobSummary["sourceType"];
  return {
    id: row.id,
    tenantId: s(row.tenant_id),
    facilityId: s(row.facility_id),
    jobKey: str(row.job_key),
    jobName: str(row.job_name),
    jobVersion: n(row.job_version, 1),
    jobCategory: cat,
    queueName: str(row.queue_name, "default"),
    priority: prio,
    status,
    correlationId: s(row.correlation_id),
    sourceType: src,
    sourceEventId: s(row.source_event_id),
    sourceScheduleId: s(row.source_schedule_id),
    attemptCount: n(row.attempt_count, 0),
    maxAttempts: n(row.max_attempts, 5),
    scheduledFor: s(row.scheduled_for),
    availableAt: str(row.available_at),
    deadlineAt: s(row.deadline_at),
    claimedAt: s(row.claimed_at),
    startedAt: s(row.started_at),
    completedAt: s(row.completed_at),
    failedAt: s(row.failed_at),
    deadLetteredAt: s(row.dead_lettered_at),
    lastErrorCode: s(row.last_error_code),
    lastErrorSummary: s(row.last_error_summary),
    payloadHash: str(row.payload_hash),
    jobHash: str(row.job_hash),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export const mapBackgroundJobSummaryRow = mapSummary;

export function mapBackgroundJobDetailRow(row: Row): BackgroundJobDetail | null {
  const base = mapSummary(row);
  if (!base) return null;
  return {
    ...base,
    payload: obj(row.payload),
    headers: obj(row.headers),
    metadata: obj(row.metadata),
    idempotencyKey: s(row.idempotency_key),
    deduplicationKey: s(row.deduplication_key),
    progressPercent: nn(row.progress_percent),
    progressMessage: s(row.progress_message),
    resultSummary: row.result_summary ? obj(row.result_summary) : null,
    resultHash: s(row.result_hash),
  };
}

export function mapBackgroundJobAttemptRow(row: Row): BackgroundJobAttempt | null {
  if (!row || typeof row.id !== "string") return null;
  const status = row.status;
  if (!isBackgroundAttemptStatus(status)) return null;
  return {
    id: row.id,
    jobId: str(row.job_id),
    tenantId: s(row.tenant_id),
    attemptNumber: n(row.attempt_number, 1),
    workerId: s(row.worker_id),
    leaseVersion: n(row.lease_version, 0),
    status,
    startedAt: s(row.started_at),
    heartbeatAt: s(row.heartbeat_at),
    finishedAt: s(row.finished_at),
    durationMs: nn(row.duration_ms),
    resultCode: s(row.result_code),
    errorCode: s(row.error_code),
    errorSummary: s(row.error_summary),
    retryAfter: s(row.retry_after),
    createdAt: str(row.created_at),
  };
}

export function mapBackgroundScheduleRow(row: Row): BackgroundSchedule | null {
  if (!row || typeof row.id !== "string") return null;
  const st = row.schedule_type;
  const prio = row.priority;
  const mp = row.misfire_policy;
  const op = row.overlap_policy;
  if (
    !isBackgroundScheduleType(st) ||
    !isBackgroundJobPriority(prio) ||
    !isBackgroundMisfirePolicy(mp) ||
    !isBackgroundOverlapPolicy(op)
  )
    return null;
  return {
    id: row.id,
    tenantId: s(row.tenant_id),
    scheduleName: str(row.schedule_name),
    scheduleKey: str(row.schedule_key),
    jobKey: str(row.job_key),
    scheduleType: st,
    cronExpression: s(row.cron_expression),
    intervalSeconds: nn(row.interval_seconds),
    runAt: s(row.run_at),
    timezoneName: str(row.timezone_name, "UTC"),
    priority: prio,
    queueName: str(row.queue_name, "default"),
    misfirePolicy: mp,
    overlapPolicy: op,
    nextRunAt: s(row.next_run_at),
    lastRunAt: s(row.last_run_at),
    runCount: n(row.run_count, 0),
    isActive: b(row.is_active),
    pausedAt: s(row.paused_at),
  };
}

export function mapBackgroundScheduleFiringRow(row: Row): BackgroundScheduleFiring | null {
  if (!row || typeof row.id !== "string") return null;
  const status = row.status;
  if (!(status === "CREATED" || status === "SKIPPED" || status === "FAILED")) return null;
  return {
    id: row.id,
    scheduleId: str(row.schedule_id),
    tenantId: s(row.tenant_id),
    scheduledOccurrenceAt: str(row.scheduled_occurrence_at),
    materializedAt: str(row.materialized_at),
    jobId: s(row.job_id),
    status,
    skipReason: s(row.skip_reason),
    errorCode: s(row.error_code),
    errorSummary: s(row.error_summary),
  };
}

export function mapBackgroundWorkerRow(row: Row): BackgroundWorkerSummary | null {
  if (!row || typeof row.id !== "string") return null;
  const status = row.status;
  if (!isBackgroundWorkerStatus(status)) return null;
  return {
    id: row.id,
    workerName: str(row.worker_name),
    workerInstanceId: str(row.worker_instance_id),
    status,
    startedAt: str(row.started_at),
    lastHeartbeatAt: s(row.last_heartbeat_at),
    maxConcurrency: n(row.max_concurrency, 1),
    currentClaimedCount: n(row.current_claimed_count, 0),
    supportedJobKeys: strArr(row.supported_job_keys),
    supportedQueues: strArr(row.supported_queues),
  };
}

export function mapBackgroundWorkerHealth(v: unknown): BackgroundWorkerHealth {
  const o = obj(v);
  return {
    active: n(o.active, 0),
    draining: n(o.draining, 0),
    offline: n(o.offline, 0),
    unhealthy: n(o.unhealthy, 0),
    oldestHeartbeatAgeSeconds: n(o.oldestHeartbeatAgeSeconds, 0),
    staleLeaseCount: n(o.staleLeaseCount, 0),
  };
}

export function mapBackgroundRuntimeHealth(v: unknown): BackgroundRuntimeHealth {
  const o = obj(v);
  return {
    pending: n(o.pending, 0),
    scheduled: n(o.scheduled, 0),
    running: n(o.running, 0),
    retry: n(o.retry, 0),
    succeededLast24h: n(o.succeededLast24h, 0),
    failedLast24h: n(o.failedLast24h, 0),
    deadLetter: n(o.deadLetter, 0),
    staleLeases: n(o.staleLeases, 0),
    oldestPendingAgeSeconds: n(o.oldestPendingAgeSeconds, 0),
    nextDueScheduleAt: s(o.nextDueScheduleAt),
  };
}

export function mapBackgroundJobStatistics(v: unknown): BackgroundJobStatistics {
  const o = obj(v);
  const byStatus = obj(o.byStatus);
  const norm: Record<string, number> = {};
  for (const [k, val] of Object.entries(byStatus)) norm[k] = n(val, 0);
  return { total: n(o.total, 0), byStatus: norm };
}
