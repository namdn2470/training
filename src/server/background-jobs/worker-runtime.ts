/**
 * BE-1.6 — Worker loop skeleton. SERVER-ONLY.
 *
 * Non-goals for BE-1.6: this file does not yet wire to the database. It exposes the
 * contract that future stages (BE-1.7+) will implement against the SECURITY DEFINER
 * dispatcher RPCs (`claim_background_jobs`, `heartbeat_background_job`,
 * `complete_background_job`, `fail_background_job`, `worker_lifecycle`).
 */
import type { BackgroundJobHandlerRegistry } from "./job-handler-registry";
import type { BackgroundWorkerConfig } from "./worker-config";

export interface BackgroundWorkerRuntimeDependencies {
  registry: BackgroundJobHandlerRegistry;
  config: BackgroundWorkerConfig;
  /** Server-side dispatcher wired in BE-1.7+; kept unresolved here on purpose. */
  dispatcher?: unknown;
}

export interface BackgroundWorkerRuntime {
  start(): Promise<void>;
  drain(): Promise<void>;
  stop(): Promise<void>;
  readonly status: "STARTING" | "ACTIVE" | "DRAINING" | "STOPPED";
}

export function createBackgroundWorkerRuntime(
  deps: BackgroundWorkerRuntimeDependencies,
): BackgroundWorkerRuntime {
  let status: BackgroundWorkerRuntime["status"] = "STARTING";
  return {
    get status() {
      return status;
    },
    async start() {
      if (deps.registry.size() === 0) {
        throw new Error("BackgroundWorkerRuntime.start: registry is empty");
      }
      status = "ACTIVE";
      // Runtime dispatch loop is intentionally deferred to BE-1.7+.
    },
    async drain() {
      status = "DRAINING";
    },
    async stop() {
      status = "STOPPED";
    },
  };
}
