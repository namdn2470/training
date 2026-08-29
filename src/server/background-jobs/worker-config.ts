/**
 * BE-1.6 — Worker runtime configuration. SERVER-ONLY.
 * Environment-driven; no secrets are logged or exported.
 */
export interface BackgroundWorkerConfig {
  readonly workerName: string;
  readonly workerInstanceId: string;
  readonly supportedQueues: readonly string[];
  readonly supportedJobKeys: readonly string[];
  readonly maxConcurrency: number;
  readonly heartbeatIntervalMs: number;
  readonly leaseRenewIntervalMs: number;
  readonly pollIntervalMs: number;
  readonly drainTimeoutMs: number;
}

export function loadBackgroundWorkerConfig(
  env: NodeJS.ProcessEnv = process.env,
): BackgroundWorkerConfig {
  return {
    workerName: env.WORKER_NAME ?? "platform-worker",
    workerInstanceId: env.WORKER_INSTANCE_ID ?? `worker-${Math.random().toString(36).slice(2, 10)}`,
    supportedQueues: (env.WORKER_QUEUES ?? "default")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    supportedJobKeys: (env.WORKER_JOB_KEYS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    maxConcurrency: Math.max(1, parseInt(env.WORKER_MAX_CONCURRENCY ?? "4", 10) || 4),
    heartbeatIntervalMs: Math.max(1000, parseInt(env.WORKER_HEARTBEAT_MS ?? "15000", 10) || 15000),
    leaseRenewIntervalMs: Math.max(
      1000,
      parseInt(env.WORKER_LEASE_RENEW_MS ?? "30000", 10) || 30000,
    ),
    pollIntervalMs: Math.max(250, parseInt(env.WORKER_POLL_MS ?? "1000", 10) || 1000),
    drainTimeoutMs: Math.max(1000, parseInt(env.WORKER_DRAIN_TIMEOUT_MS ?? "30000", 10) || 30000),
  };
}
