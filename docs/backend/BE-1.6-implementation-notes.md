# BE-1.6 — Background Jobs, Scheduler & Worker Runtime Foundation

**Stage:** BE-1.6 · **Status:** Applied · **Migrations:** `20260718155429_...`, `20260718155504_...`

## Summary

Portable background-job foundation with a job registry, transactional enqueue via
trusted SECURITY DEFINER RPCs, per-attempt tracking, cron/interval/one-time
schedules, worker lifecycle, and a read-only browser surface. Write path is
100% server-only.

## Database surface

- **Tables:** `background_job_types`, `background_jobs`, `background_job_attempts`,
  `background_schedules`, `background_schedule_firings`, `background_workers`.
- **Enums:** `background_job_status`, `background_job_priority`, `background_job_category`,
  `background_job_classification`, `background_job_source_type`,
  `background_attempt_status`, `background_schedule_type`,
  `background_misfire_policy`, `background_overlap_policy`,
  `background_schedule_firing_status`, `background_worker_status`.
- **Constants:** `background_job_model_version()` → `1`.
- **Helpers:** `redact_background_job_json`, `canonicalize_background_job_json`,
  `validate_background_cron_expression`.
- **Trusted writers (SECURITY DEFINER, `search_path=public`):**
  `enqueue_background_job`, `claim_background_jobs`,
  `heartbeat_background_job`, `complete_background_job`, `fail_background_job`,
  `release_stale_background_leases`, `cancel_background_job`,
  `worker_register` / `worker_heartbeat` / `worker_drain` / `worker_stop`,
  and schedule management: `create_background_schedule`,
  `pause_background_schedule`, `resume_background_schedule`,
  `materialize_due_background_schedules`.
- **Read RPCs:** `get_background_jobs`, `get_background_job_by_id`,
  `get_background_job_attempts`, `get_background_dead_letters`,
  `get_background_job_statistics`, `get_background_schedules`,
  `get_background_schedule_firings`, `get_background_workers`,
  `get_background_worker_health`, `get_background_runtime_health`,
  `get_background_job_registry`.
- **Seed:** four platform job types — `platform.schedule.materialize.v1`,
  `platform.jobs.recover-stale.v1`, `platform.outbox.dispatch.v1`,
  `platform.audit.verify.v1`.
- **Permissions:** `background.job.read`, `background.job.enqueue`,
  `background.job.cancel`, `background.deadletter.replay`,
  `background.schedule.manage`, `background.worker.view`.

## Frontend surface (browser-safe, read-only)

- **Domain:** `src/domain/entities/background-job.ts` — entities, enums, guards,
  `redactBackgroundJobPayloadClient`, `validateBackgroundCronExpression`,
  `calculateBackgroundRetryDelaySeconds` (mirrors DB behaviour).
- **DTO:** `src/application/dto/background-job.ts` — `BackgroundJobQuery`,
  `normalizeBackgroundJobQuery` (default limit 50, max 200), `BackgroundScheduleQuery`.
- **Contract:** `src/data/contracts/background-job-repository.ts` — read-only.
- **Adapters:** `MockBackgroundJobRepository` and `SupabaseBackgroundJobRepository`
  (RPC-only; no direct table reads).
- **Service:** `BackgroundJobService` at
  `src/application/services/background-job.service.ts`.
- **Hooks:** `useBackgroundJobs`, `useBackgroundJob`, `useBackgroundJobAttempts`,
  `useBackgroundDeadLetters`, `useBackgroundJobStatistics`,
  `useBackgroundSchedules`, `useBackgroundScheduleFirings`,
  `useBackgroundWorkers`, `useBackgroundWorkerHealth`,
  `useBackgroundRuntimeHealth`, `useBackgroundJobRegistry`.

## Server-only worker runtime

- `src/server/background-jobs/job-handler-registry.ts` — `BackgroundJobHandler`,
  `BackgroundHandlerContext`, `BackgroundHandlerResult`, and the
  `BackgroundJobHandlerRegistry` (unique `jobKey@jobVersion`).
- `src/server/background-jobs/worker-config.ts` — env-driven `BackgroundWorkerConfig`.
- `src/server/background-jobs/worker-runtime.ts` — runtime skeleton
  (`start`/`drain`/`stop`); DB dispatcher wiring is deferred to BE-1.7+.
- `src/server/background-jobs/handlers/*.ts` — placeholder handlers for the four
  platform job types, ready to be swapped for real implementations.

Anything under `src/server/**` is a server-only module. Never import it from
route files, hooks, or the `src/data/adapters/**` tree.

## Invariants (asserted by `supabase/tests/sql/060_background_jobs.sql`)

1. Core tables (`background_jobs`, `background_job_attempts`,
   `background_job_types`, `background_schedules`,
   `background_schedule_firings`, `background_workers`) exist.
2. `background_jobs` has RLS enabled.
3. `enqueue_background_job` is `SECURITY DEFINER` with `search_path=public`.
4. Read RPCs (`get_background_jobs`, `get_background_job_registry`, …) exist.
5. Platform job types seeded (4 core keys).
6. `background_jobs` envelope-immutable trigger installed.
7. `background_job_model_version()` pinned to `1`.
8. `PUBLIC` has no `INSERT/UPDATE/DELETE` on `background_jobs`.

## Non-goals for BE-1.6

- No live worker dispatch loop — the runtime skeleton exists but does not yet
  execute jobs against the DB. That lands with BE-1.7 (per the roadmap).
- No admin UI to browse/replay jobs — hooks only, permission-gated on
  `AUDIT_LOGS_VIEW` client-side; DB RPCs enforce `background.*` server-side.
- No cross-tenant reconciliation or capacity-based scheduling.

## Explicit denials

- Frontend cannot insert into `background_jobs`, `background_job_attempts`,
  `background_schedules`, `background_schedule_firings`, or
  `background_workers`. Every write is a `SECURITY DEFINER` RPC.
- `BackgroundJobRepository` intentionally omits create/update/delete/cancel.
  Cancellation goes through the server-side `cancel_background_job` RPC in
  BE-1.7+.
- Client-side `redactBackgroundJobPayloadClient` is a defensive helper for
  logging payloads before they leave the browser; it does not replace the
  DB-side redaction in `redact_background_job_json`.
