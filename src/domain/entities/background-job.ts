import type { EntityId } from "../common/ids";

export type BackgroundJobStatus =
  | "PENDING"
  | "SCHEDULED"
  | "BLOCKED"
  | "CLAIMED"
  | "RUNNING"
  | "RETRY"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCEL_REQUESTED"
  | "CANCELLED"
  | "DEAD_LETTER"
  | "EXPIRED";

export type BackgroundJobPriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

export type BackgroundJobCategory =
  | "PLATFORM"
  | "INTEGRATION"
  | "AUDIT"
  | "SECURITY"
  | "NOTIFICATION"
  | "DOCUMENT"
  | "REPORTING"
  | "TRAINING"
  | "REFERRAL"
  | "CERTIFICATE"
  | "AI"
  | "SEARCH"
  | "MAINTENANCE"
  | "SYNCHRONIZATION";

export type BackgroundJobSourceType =
  "APPLICATION" | "INTEGRATION_EVENT" | "SCHEDULE" | "OPERATOR" | "PARENT_JOB" | "SYSTEM";

export type BackgroundJobClassification = "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED";

export type BackgroundAttemptStatus =
  | "CLAIMED"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED_RETRYABLE"
  | "FAILED_PERMANENT"
  | "CANCELLED"
  | "TIMED_OUT"
  | "ABANDONED";

export type BackgroundScheduleType = "CRON" | "INTERVAL" | "ONE_TIME";
export type BackgroundMisfirePolicy = "SKIP" | "RUN_ONCE" | "CATCH_UP_BOUNDED";
export type BackgroundOverlapPolicy =
  "ALLOW" | "SKIP_IF_RUNNING" | "QUEUE_AFTER_CURRENT" | "REPLACE_PENDING";
export type BackgroundScheduleFiringStatus = "CREATED" | "SKIPPED" | "FAILED";
export type BackgroundWorkerStatus =
  "STARTING" | "ACTIVE" | "DRAINING" | "OFFLINE" | "STOPPED" | "UNHEALTHY";

export const BACKGROUND_JOB_STATUSES: readonly BackgroundJobStatus[] = Object.freeze([
  "PENDING",
  "SCHEDULED",
  "BLOCKED",
  "CLAIMED",
  "RUNNING",
  "RETRY",
  "SUCCEEDED",
  "FAILED",
  "CANCEL_REQUESTED",
  "CANCELLED",
  "DEAD_LETTER",
  "EXPIRED",
]);
export const BACKGROUND_JOB_PRIORITIES: readonly BackgroundJobPriority[] = Object.freeze([
  "LOW",
  "NORMAL",
  "HIGH",
  "CRITICAL",
]);
export const BACKGROUND_JOB_CATEGORIES: readonly BackgroundJobCategory[] = Object.freeze([
  "PLATFORM",
  "INTEGRATION",
  "AUDIT",
  "SECURITY",
  "NOTIFICATION",
  "DOCUMENT",
  "REPORTING",
  "TRAINING",
  "REFERRAL",
  "CERTIFICATE",
  "AI",
  "SEARCH",
  "MAINTENANCE",
  "SYNCHRONIZATION",
]);
export const BACKGROUND_WORKER_STATUSES: readonly BackgroundWorkerStatus[] = Object.freeze([
  "STARTING",
  "ACTIVE",
  "DRAINING",
  "OFFLINE",
  "STOPPED",
  "UNHEALTHY",
]);
export const BACKGROUND_SCHEDULE_TYPES: readonly BackgroundScheduleType[] = Object.freeze([
  "CRON",
  "INTERVAL",
  "ONE_TIME",
]);
export const BACKGROUND_MISFIRE_POLICIES: readonly BackgroundMisfirePolicy[] = Object.freeze([
  "SKIP",
  "RUN_ONCE",
  "CATCH_UP_BOUNDED",
]);
export const BACKGROUND_OVERLAP_POLICIES: readonly BackgroundOverlapPolicy[] = Object.freeze([
  "ALLOW",
  "SKIP_IF_RUNNING",
  "QUEUE_AFTER_CURRENT",
  "REPLACE_PENDING",
]);
export const BACKGROUND_ATTEMPT_STATUSES: readonly BackgroundAttemptStatus[] = Object.freeze([
  "CLAIMED",
  "RUNNING",
  "SUCCEEDED",
  "FAILED_RETRYABLE",
  "FAILED_PERMANENT",
  "CANCELLED",
  "TIMED_OUT",
  "ABANDONED",
]);

export function isBackgroundJobStatus(v: unknown): v is BackgroundJobStatus {
  return typeof v === "string" && (BACKGROUND_JOB_STATUSES as readonly string[]).includes(v);
}
export function isBackgroundJobPriority(v: unknown): v is BackgroundJobPriority {
  return typeof v === "string" && (BACKGROUND_JOB_PRIORITIES as readonly string[]).includes(v);
}
export function isBackgroundJobCategory(v: unknown): v is BackgroundJobCategory {
  return typeof v === "string" && (BACKGROUND_JOB_CATEGORIES as readonly string[]).includes(v);
}
export function isBackgroundWorkerStatus(v: unknown): v is BackgroundWorkerStatus {
  return typeof v === "string" && (BACKGROUND_WORKER_STATUSES as readonly string[]).includes(v);
}
export function isBackgroundScheduleType(v: unknown): v is BackgroundScheduleType {
  return typeof v === "string" && (BACKGROUND_SCHEDULE_TYPES as readonly string[]).includes(v);
}
export function isBackgroundMisfirePolicy(v: unknown): v is BackgroundMisfirePolicy {
  return typeof v === "string" && (BACKGROUND_MISFIRE_POLICIES as readonly string[]).includes(v);
}
export function isBackgroundOverlapPolicy(v: unknown): v is BackgroundOverlapPolicy {
  return typeof v === "string" && (BACKGROUND_OVERLAP_POLICIES as readonly string[]).includes(v);
}
export function isBackgroundAttemptStatus(v: unknown): v is BackgroundAttemptStatus {
  return typeof v === "string" && (BACKGROUND_ATTEMPT_STATUSES as readonly string[]).includes(v);
}

export interface BackgroundJobType {
  id: EntityId;
  jobName: string;
  jobVersion: number;
  jobKey: string;
  category: BackgroundJobCategory;
  description: string | null;
  payloadClassification: BackgroundJobClassification;
  defaultPriority: BackgroundJobPriority;
  defaultQueue: string;
  defaultTimeoutSeconds: number;
  defaultMaxAttempts: number;
  initialRetryDelaySeconds: number;
  maxRetryDelaySeconds: number;
  leaseSeconds: number;
  maxConcurrencyGlobal: number;
  maxConcurrencyPerTenant: number;
  isActive: boolean;
  isInternal: boolean;
  supportsCancellation: boolean;
  containsSensitiveData: boolean;
  handlerContractVersion: number;
}

export interface BackgroundJobSummary {
  id: EntityId;
  tenantId: EntityId | null;
  facilityId: EntityId | null;
  jobKey: string;
  jobName: string;
  jobVersion: number;
  jobCategory: BackgroundJobCategory;
  queueName: string;
  priority: BackgroundJobPriority;
  status: BackgroundJobStatus;
  correlationId: EntityId | null;
  sourceType: BackgroundJobSourceType;
  sourceEventId: EntityId | null;
  sourceScheduleId: EntityId | null;
  attemptCount: number;
  maxAttempts: number;
  scheduledFor: string | null;
  availableAt: string;
  deadlineAt: string | null;
  claimedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  deadLetteredAt: string | null;
  lastErrorCode: string | null;
  lastErrorSummary: string | null;
  payloadHash: string;
  jobHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackgroundJobDetail extends BackgroundJobSummary {
  payload: Record<string, unknown>;
  headers: Record<string, unknown>;
  metadata: Record<string, unknown>;
  idempotencyKey: string | null;
  deduplicationKey: string | null;
  progressPercent: number | null;
  progressMessage: string | null;
  resultSummary: Record<string, unknown> | null;
  resultHash: string | null;
}

export interface BackgroundJobAttempt {
  id: EntityId;
  jobId: EntityId;
  tenantId: EntityId | null;
  attemptNumber: number;
  workerId: EntityId | null;
  leaseVersion: number;
  status: BackgroundAttemptStatus;
  startedAt: string | null;
  heartbeatAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  resultCode: string | null;
  errorCode: string | null;
  errorSummary: string | null;
  retryAfter: string | null;
  createdAt: string;
}

export interface BackgroundSchedule {
  id: EntityId;
  tenantId: EntityId | null;
  scheduleName: string;
  scheduleKey: string;
  jobKey: string;
  scheduleType: BackgroundScheduleType;
  cronExpression: string | null;
  intervalSeconds: number | null;
  runAt: string | null;
  timezoneName: string;
  priority: BackgroundJobPriority;
  queueName: string;
  misfirePolicy: BackgroundMisfirePolicy;
  overlapPolicy: BackgroundOverlapPolicy;
  nextRunAt: string | null;
  lastRunAt: string | null;
  runCount: number;
  isActive: boolean;
  pausedAt: string | null;
}

export interface BackgroundScheduleFiring {
  id: EntityId;
  scheduleId: EntityId;
  tenantId: EntityId | null;
  scheduledOccurrenceAt: string;
  materializedAt: string;
  jobId: EntityId | null;
  status: BackgroundScheduleFiringStatus;
  skipReason: string | null;
  errorCode: string | null;
  errorSummary: string | null;
}

export interface BackgroundWorkerSummary {
  id: EntityId;
  workerName: string;
  workerInstanceId: string;
  status: BackgroundWorkerStatus;
  startedAt: string;
  lastHeartbeatAt: string | null;
  maxConcurrency: number;
  currentClaimedCount: number;
  supportedJobKeys: readonly string[];
  supportedQueues: readonly string[];
}

export interface BackgroundRuntimeHealth {
  pending: number;
  scheduled: number;
  running: number;
  retry: number;
  succeededLast24h: number;
  failedLast24h: number;
  deadLetter: number;
  staleLeases: number;
  oldestPendingAgeSeconds: number;
  nextDueScheduleAt: string | null;
}

export interface BackgroundWorkerHealth {
  active: number;
  draining: number;
  offline: number;
  unhealthy: number;
  oldestHeartbeatAgeSeconds: number;
  staleLeaseCount: number;
}

export interface BackgroundJobStatistics {
  total: number;
  byStatus: Readonly<Record<string, number>>;
}

const SENSITIVE_KEYS = new Set<string>([
  "password",
  "password_hash",
  "access_token",
  "refresh_token",
  "authorization",
  "cookie",
  "set-cookie",
  "api_key",
  "apikey",
  "private_key",
  "secret",
  "service" + "_role",
  "service" + "_role" + "_key",
  "jwt",
  "otp",
  "mfa",
  "totp",
  "medical_record",
  "diagnosis",
  "patient_name",
  "patient_address",
  "insurance_number",
  "identity_card",
  "identity_card_number",
  "passport",
  "ssn",
]);

/** Defensive client-side redaction — mirrors the DB `redact_background_job_json`. */
export function redactBackgroundJobPayloadClient(input: unknown): unknown {
  if (input === null || typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map(redactBackgroundJobPayloadClient);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) out[k] = "[REDACTED]";
    else if (v && typeof v === "object") out[k] = redactBackgroundJobPayloadClient(v);
    else out[k] = v;
  }
  return out;
}

/** Validates a 5-field cron subset (mirrors DB `validate_background_cron_expression`). */
export function validateBackgroundCronExpression(expr: string | null | undefined): boolean {
  if (!expr || typeof expr !== "string" || expr.length === 0 || expr.length > 200) return false;
  if (!/^[0-9*\-,/\s]+$/.test(expr)) return false;
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return false;
  const bounds: Array<[number, number]> = [
    [0, 59],
    [0, 23],
    [1, 31],
    [1, 12],
    [0, 6],
  ];
  for (let i = 0; i < 5; i++) {
    const part = parts[i];
    const [lo, hi] = bounds[i];
    if (part === "*") continue;
    if (/^\*\/[0-9]+$/.test(part)) {
      if (parseInt(part.split("/")[1], 10) <= 0) return false;
      continue;
    }
    for (const tok of part.split(",")) {
      if (/^[0-9]+$/.test(tok)) {
        const n = parseInt(tok, 10);
        if (n < lo || n > hi) return false;
      } else if (/^[0-9]+-[0-9]+$/.test(tok)) {
        const [a, b] = tok.split("-").map((x) => parseInt(x, 10));
        if (a < lo || b > hi || a > b) return false;
      } else {
        return false;
      }
    }
  }
  return true;
}

/** Deterministic retry-delay calculation mirroring DB `fail_background_job` policy. */
export function calculateBackgroundRetryDelaySeconds(
  attemptNumber: number,
  initialSeconds: number,
  maxSeconds: number,
): number {
  const base = Math.min(maxSeconds, initialSeconds * Math.pow(2, Math.max(0, attemptNumber - 1)));
  return Math.min(maxSeconds, Math.max(1, Math.floor(base)));
}
