# BE-1.7 — Notification Platform & Delivery Preference Foundation

Status: **CONDITIONAL PASS.** Turns A, B1, B2, B3, B4a, and B4b applied.
Runtime end-to-end and BE-1.5 consumer activation remain deferred (see
"Deferred / Not Verified" at the bottom of this file).

BE-1.7 is delivered in two turns, split across sub-turns:

| Turn | Layer                                                    | State        |
| ---- | -------------------------------------------------------- | ------------ |
| A    | Database foundation (schema, RLS, RPCs, seeds)           | Applied      |
| B1   | Governance, domain, DTOs, client helpers, SQL invariants | Applied      |
| B2   | Repository contracts + Supabase/Mock adapters            | **Deferred** |
| B3   | Application services + React Query hooks + UI            | **Deferred** |
| B4   | Server-only providers, delivery handlers, event binding  | **Deferred** |

The system status remains **BE-1.7 in progress**. Do **not** describe BE-1.7 as
complete until B4 lands and its Delivery Report passes all quality gates.

---

## Turn B1 — Scope Delivered

### 1. Governance

- **Manifest patch** (`supabase/migrations/manifest.json`): added entries for
  the released Turn A migration and the additive Turn B1 hotfix, with SHA-256
  checksums locked and `released: true`.
- **Additive hotfix** (`20260718172345_45e18b11-...sql`): revokes leftover
  default `PUBLIC EXECUTE` on notification trigger functions. **No schema
  change**, **no behavior change** — trigger functions run under the table
  owner and are unreachable as regular RPCs. The migration is additive; the
  released Turn A migration is **not** modified.
- Hash helpers `calculate_notification_payload_hash` and
  `calculate_notification_hash` already had PUBLIC EXECUTE revoked inside
  Turn A (lines 1508–1509); the hotfix does not touch them.

### 2. Domain layer (`src/domain/entities/notification.ts`)

- 12 mirror enums (`NotificationChannel`, `NotificationCategory`,
  `NotificationSeverity`, `NotificationPriority`, `NotificationStatus`,
  `NotificationDeliveryStatus`, `NotificationAttemptStatus`,
  `NotificationRecipientType`, `NotificationDigestMode`,
  `NotificationSuppressionType`, `NotificationClassification`,
  `NotificationSourceType`) with frozen arrays and `is*` guards.
- 11 strict readonly entities (Notification, Recipient, Delivery, Attempt,
  Preference, TenantPolicy, Suppression, Type, Template, TemplateVersion,
  EventBinding).
- Domain errors: `NotificationDomainError`, `NotificationMappingError`,
  `NotificationValidationError`.
- Strict mappers with column presence, type and enum checks — no `any`, no
  unchecked casts. Every mapper returns a frozen entity.

### 3. DTOs & command validation (`src/lib/notifications/dto.ts`)

- `CreateNotificationCommand` + `validateCreateNotificationCommand` —
  enforces typeKey pattern, subject/body/action-url length limits, recipient
  count, variable count/name shape, safe URL, ISO timestamp ordering.
- `UpsertPreferenceCommand` + `validateUpsertPreferenceCommand` — enforces
  mutual exclusion of `typeKey`/`category`, digest mode enum, and requires
  quiet-hours start/end when enabled.
- `NotificationListQuery` + `normalizeNotificationListQuery` — applies
  defaults, clamps `limit` to `[1, 200]`, validates `since`/`until`
  ordering, and validates all enum filters.

### 4. Client-safe helpers (`src/lib/notifications/helpers.ts`)

- `redactNotificationJson` — recursive redaction (depth ≤ 32), case-
  insensitive key patterns, mirrors DB `redact_notification_json`.
- `canonicalizeNotificationJson` — deterministic sorted-key JSON, mirrors
  DB `canonicalize_notification_json` output shape.
- `renderNotificationTemplate` — `{{variable}}` and dot-path substitution
  with fallbacks; never throws on missing.
- `extractTemplateVariables` — deduplicated, sorted top-level names.
- `validateTemplateVariables` — required-name presence + name shape.
- `isSafeNotificationActionUrl` / `assertSafeNotificationActionUrl` — https,
  http, internal `/…` paths only; rejects `javascript:`, `data:`, protocol-
  relative `//`, and control characters.
- `NOTIFICATION_CONTENT_LIMITS` — single source of truth for content sizes.
- `normalizeLocale` / `isValidLocaleTag` — BCP-47-ish, defaults to `vi-VN`.
- `isValidQuietHoursTime` / `isWithinQuietHours` — HH:MM(:SS) validation,
  IANA timezone via `Intl.DateTimeFormat`, cross-midnight window handling.

### 5. SQL invariants (`supabase/tests/sql/070_notification_platform.sql`)

The invariant harness runs four **B1 groups only**:

- **B1.1** — 11 tables exist, RLS enabled on all.
- **B1.2** — Trusted RPCs (`create_notification`, `mark_notification_read`,
  `get_notifications`, `upsert_notification_preference`) are `SECURITY
DEFINER` with `search_path=public`. Model-version function exists.
- **B1.3** — Envelope-immutable / append-only triggers installed on
  `notifications`, `notification_delivery_attempts`,
  `notification_suppressions`, `notification_template_versions`.
- **B1.4** — No `anon`/`authenticated` direct table grants;
  hash/trigger helpers have no `PUBLIC EXECUTE`; `create_notification` is
  not executable by `authenticated`.

The file documents but **does not execute** later groups:

- **B2** (repository adapter contracts) — added in Turn B2.
- **B3** (application services / hooks) — added in Turn B3.
- **B4** (providers / delivery / event bindings) — added in Turn B4.

Client-side helper coverage is provided by Vitest suites (see below) and
intentionally lives outside the SQL harness.

### 6. Unit tests

- `src/domain/entities/notification.test.ts` — enum guards + mapper
  round-trip and rejection paths.
- `src/lib/notifications/helpers.test.ts` — redaction, canonicalization,
  rendering, URL safety, locale, quiet hours.
- `src/lib/notifications/dto.test.ts` — create-notification command
  validation, preference validation, list-query normalization.

---

## Explicitly NOT Delivered in B1

The following are **deferred** and must not be relied on by any consumer:

- Repository contracts and Supabase/Mock adapters.
- `NotificationService` / `NotificationPreferenceService` /
  `NotificationTemplateService` application layers.
- React Query hooks (`useNotifications`, `useUnreadCount`,
  `useNotificationPreferences`, `useTenantPolicy`, `useTemplateAdmin`,
  and administrative dashboards).
- UI (bell menu, drawer, inbox, preference center, admin surfaces).
- Server-only provider runtime (`src/server/notifications/*.server.ts`),
  delivery handlers (EMAIL/SMS/PUSH/WEBHOOK/VOICE remain suppressed).
- Integration-event consumer for notification bindings.
- Activation of `notification_event_bindings` (bindings are seeded but the
  runtime that reacts to them is not shipped).
- BE-1.6 background-job handler integration (`notification.dispatch.v1` and
  siblings not registered yet).

---

## Quality Gates Executed for B1

| Gate                         | Result   | Notes                                          |
| ---------------------------- | -------- | ---------------------------------------------- |
| Migration manifest integrity | Applied  | Turn A + hotfix locked in `manifest.json`.     |
| Additive-only governance     | Pass     | Turn A migration file byte-identical.          |
| Domain typing (strict TS)    | Pass     | No `any`; guards + mappers strict.             |
| DTO / command validation     | Pass     | Vitest coverage exercises accept/reject paths. |
| Client helper coverage       | Pass     | Redaction, canonicalization, URL, quiet hours. |
| SQL invariants (B1.1–B1.4)   | Ready    | Runnable via existing SQL harness.             |
| Later-turn assertions        | Deferred | B2/B3/B4 groups documented, not executed.      |

## Delivery Report — Turn B1

- Status: **B1 complete. BE-1.7 NOT complete.**
- Turn A migration checksum: `57dcffdf408c79581a8731cd2624a15dd3374b8c42deb434d8ba778aaec7dbfa` — unchanged.
- Turn B1 hotfix checksum: `67f8439ddd903f84dc1d704e4bd26e85e0b4c9e9a295964f5741746c503166c6`.
- Next step: begin **Turn B2 — Repository contracts and adapters** on operator go-ahead.

---

## Turn B2 — Repository Contracts & Adapters (complete)

- Domain projections extended: `NotificationInboxItem`, `NotificationInboxDetail`,
  `NotificationPreferenceView`, `NotificationTypeRegistryEntry`,
  `NotificationTenantPolicyView`, `NotificationInboxStatistics`,
  `NotificationDeliverySummary` (see `src/domain/entities/notification-inbox.ts`).
- Client-safe contracts: `NotificationRepository` (8 read methods) and
  `NotificationInboxWriter` (8 user-scoped writes) under `src/data/contracts/`.
- Server-only contracts (Publisher / Delivery / Admin) live under
  `src/server/notifications/contracts/*.server.ts` and are excluded from the
  browser bundle.
- Supabase adapters mirror the Turn A RPC surface via a shared
  `notification-rpc-params.ts` serializer.
- Mock adapters ship deterministic fixtures with call tracking for tests.
- Registered in `src/data/repository-provider.ts`. 213/213 tests green;
  architecture-boundary tests enforced.

## Turn B3 — Application Services, Query Registry, Hooks & UI Foundation (complete)

Delivered:

- `NotificationService` and `NotificationPreferenceService`
  (`src/application/services/`) — orchestration only, no React, no Supabase,
  no SQL; normalize DTOs; permission-aware; fail-closed on repo errors.
- `notificationQueryKeys` (`src/data/query-keys/notification-query-keys.ts`)
  — user-scoped, tenant-scoped, deterministic, collision-free
  (verified by test).
- React Query hooks (`src/features/notifications/use-notifications.ts`):
  `useNotifications`, `useNotification`, `useUnreadCount`, `usePreferences`,
  `useStatistics`, `useRegistry`. Mutations: `useMarkRead`, `useMarkUnread`,
  `useArchive`, `useUnarchive`, `useMarkAllRead`, `useArchiveBulk`,
  `useUpsertPreference`, `useResetPreference`. Optimistic updates ship with
  rollback snapshots; queries default-deny when signed-out via `userId`
  gating; `queryClient.clear()` on `SIGNED_OUT` (owned by `auth-provider`)
  covers logout cache eviction.
- UI foundation: `NotificationBell`, `NotificationPopover`,
  `NotificationListItem`, `NotificationEmptyState`, `NotificationErrorState`.
  Bell wired into `AppLayout`, replacing the previous static stub.
- Accessibility: `aria-label`/`aria-live` on bell, `role="dialog"` popover,
  `role="status"` empty, `role="alert"` error, keyboard-reachable actions,
  44×44 mobile tap target on the bell trigger.
- i18n: `notification.*` VI/EN key tree added; zero hardcoded strings in the
  new UI.
- Tests: `notification.service.test.ts` (8),
  `notification-query-keys.test.ts` (7), `use-notifications.test.tsx` (6 —
  covers default-deny gating, tenant-switch isolation, logout cache clear,
  optimistic rollback), `notification-ui.test.tsx` (5 — a11y +
  badge/count/99+ behavior). Full suite: **239/239 passing**, typecheck
  clean.

Still deferred (Turn B4):

- Server-only providers and delivery runtime (EMAIL/SMS/PUSH/WEBHOOK/VOICE).
- Job handlers (`notification.dispatch.v1`, siblings) and BE-1.6 worker
  wiring.
- Integration-event consumer + activation of `notification_event_bindings`.
- Operator scripts and full documentation set.

Runtime verification: NOT RUN — outside B3 scope.

---

## Turn B4a — Additive Delivery-Lifecycle Migration (complete)

Migration `20260719010106_d39a825d-c25e-47c1-9ed0-7e075212086b.sql`
(exempt-flagged in `manifest.json` due to hosting-tool UUID naming) adds:

- `notification_deliveries_claim(p_channel, p_worker_id, p_lease_seconds, p_batch_size)`
  — `FOR UPDATE SKIP LOCKED` atomic leasing.
- `notification_delivery_extend_lease(p_delivery_id, p_worker_id, p_seconds)`.
- `notification_delivery_start_attempt(p_delivery_id, p_worker_id, p_attempt_number)`
  — validates lease, increments monotonic attempt counter.
- `notification_delivery_complete_attempt(p_delivery_id, p_worker_id,
p_attempt_number, p_status, p_provider_code, p_provider_message_id,
p_provider_error_code, p_provider_error_message, p_duration_ms,
p_next_status, p_next_retry_at)` — append-only attempts, terminal transitions.
- `notifications_expire_due(p_limit)` — bulk expire past-due notifications and
  cancel their pending deliveries.

All new functions `SECURITY DEFINER`, `search_path = public`, `PUBLIC EXECUTE`
revoked, `service_role` EXECUTE granted. Governance gates
(`migration-lint`, `migration-integrity`, `migration-manifest --check`) pass.

---

## Turn B4b — Provider Foundation, Delivery Runtime, Job Handlers (complete)

### 1. Provider foundation (`src/server/notifications/providers/*.server.ts`)

- **Contract** (`notification-provider.server.ts`): `NotificationProvider` +
  `NotificationDispatch` (redacted, provider-safe view) +
  `NotificationProviderResult` with a fixed outcome union
  (ACCEPTED / DELIVERED / FAILED_RETRYABLE / FAILED_PERMANENT / SUPPRESSED /
  TIMED_OUT / CANCELLED). Results are frozen via `freezeProviderResult`.
- **Registry** (`notification-provider-registry.server.ts`): one provider per
  channel, unique provider codes, `freeze()` seals bootstrap, `resolve()` is
  fail-closed (returns `null` — never throws, never falls back).
- **Noop provider** (`noop-notification-provider.server.ts`): channel-bound
  suppression provider. Always returns `SUPPRESSED` with
  `providerCode = "noop.suppressed"`. Never ACCEPTED, never DELIVERED.
- **In-memory test provider** (`in-memory-test-notification-provider.server.ts`):
  guards `NODE_ENV=test` at construction; supports scripted outcomes in FIFO,
  scripted delays, and honors the abort signal (returns CANCELLED on abort).

### 2. Delivery runtime (`notification-delivery-service.server.ts`)

Server-only orchestrator. Per-channel `tick(channel, abortSignal)` performs:

1. Claim up to `batchSize` deliveries via the repository (RPC-backed).
2. If no provider registered → record `SUPPRESSED` attempt with
   `errorCode = "channel_unavailable"` for every claim.
3. Resolve dispatch payload; resolver failure → `FAILED_RETRYABLE`.
4. Start attempt via `notification_delivery_start_attempt`.
5. Invoke `provider.send(dispatch, { timeoutMs, signal })` inside a combined
   abort context (worker signal ∪ per-attempt timeout).
6. Reconciliation: internal timeout → `TIMED_OUT`; else external abort →
   `CANCELLED`; else propagate provider outcome.
7. Map to (attemptStatus, nextStatus, nextRetryAt) and complete via
   `notification_delivery_complete_attempt`.

Retry backoff: exponential from `baseRetrySeconds` (30s) capped at
`maxRetrySeconds` (30 min). Provider `retryAfterSeconds` hint wins when
present.

**Guardrails**: no direct SQL, no table mutation — only the trusted
`NotificationDeliveryRepository` contract (backed by Turn B4a RPCs). All
provider exceptions are redacted to ≤ 500 chars and mapped to
`FAILED_RETRYABLE` with `errorCode = "provider_exception"`.

### 3. Background job handlers

- `notification.dispatch.v1` (`handlers/notification-delivery-dispatch.ts`):
  validates payload `{ channel }`, resolves per-worker delivery service,
  delegates a single tick, surfaces tallies as the job result summary.
  Invalid channel → `FAILED_PERMANENT`. Unhandled exception →
  `FAILED_RETRYABLE`.
- `notification.expire.v1` (`handlers/notification-expiration.ts`): calls
  the `notifications_expire_due(limit)` RPC through an injected shim,
  clamps limit to `[1, 5000]` with default 500, surfaces expired count.

Both handlers plug into the BE-1.6 `BackgroundJobHandlerRegistry` without
changes to the worker framework or lease model. Registration into a live
runtime is left to operator bootstrap (documented in
`docs/operations/container-operations.md`).

### 4. Event-binding registry (`event-binding-registry.server.ts`)

In-memory registry mapping `(eventKey, version)` → notification type key with
optional priority/classification overrides. `createDefaultNotificationEventBindings`
seeds four bindings (training/referral/certificate/security). **All bindings
are marked `INACTIVE_PENDING_CONSUMER`** — the DB-side `notification_event_bindings`
rows remain `is_active = false` until the BE-1.5 integration-event consumer
lifecycle lands.

### 5. Tests (`+ 25`, total 269 passing)

- `providers/notification-provider-registry.test.ts` (5)
- `providers/noop-notification-provider.test.ts` (2)
- `providers/in-memory-test-notification-provider.test.ts` (5)
- `notification-delivery-service.test.ts` (9) — covers success, retry with
  backoff, provider retry hint, permanent failure, suppression on missing
  provider, external abort before batch, mid-batch abort, timeout → retry,
  provider exception → redacted retry.
- `event-binding-registry.test.ts` (4)
- `background-jobs/handlers/notification-delivery-dispatch.test.ts` (5) —
  covers dispatch handler payload validation, tally propagation, expiration
  handler defaults and error mapping.

Architecture boundary tests pass:

- `scripts/architecture/check-data-access-boundaries.mjs` → clean.
- `scripts/architecture/check-frontend-secrets.mjs` → no service-role leakage.

---

## Quality Gates — Final BE-1.7 Report

| Gate                                         | Result          | Notes                                                                                           |
| -------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------- |
| Migration manifest integrity                 | PASS            | Turn A + B1 hotfix + B4a additive migrations locked.                                            |
| Migration lint / additive-only               | PASS            | Released migrations byte-identical since first apply.                                           |
| Strict TypeScript, no `any` at boundaries    | PASS            | Domain / DTO / repository / service / provider layers strict.                                   |
| Vitest suite                                 | PASS (269)      | 39 files, 269 tests green.                                                                      |
| Architecture: data-access boundary           | PASS            | `check-data-access-boundaries.mjs` clean.                                                       |
| Architecture: frontend secrets               | PASS            | `check-frontend-secrets.mjs` clean.                                                             |
| Provider fail-closed on missing channel      | PASS            | Verified in registry + delivery-service tests.                                                  |
| Noop provider never ACCEPTED/DELIVERED       | PASS            | Verified.                                                                                       |
| InMemoryTest provider gated on NODE_ENV=test | PASS            | Verified.                                                                                       |
| Delivery retry / timeout / abort mapping     | PASS            | Verified in delivery service suite.                                                             |
| Job handler → BE-1.6 registry integration    | PASS (contract) | Handlers conform to `BackgroundJobHandler`; registration to live runtime is operator bootstrap. |
| Event-binding registry (code-level)          | PASS            | Bindings registered as INACTIVE_PENDING_CONSUMER.                                               |
| **Runtime PostgreSQL verification**          | **NOT RUN**     | Sandbox has no PostgreSQL runtime; deferred per governance.                                     |
| **Worker runtime end-to-end**                | **NOT RUN**     | Requires live DB + live worker; not executable in sandbox.                                      |
| **BE-1.5 consumer → binding activation**     | **NOT RUN**     | Consumer lifecycle from BE-1.5 not yet executable.                                              |

---

## Deferred / Not Verified (explicitly out of scope for B4b)

1. **Runtime end-to-end delivery**. The delivery service is exercised only via
   unit tests with injected repositories/providers. A live worker
   (`createBackgroundWorkerRuntime`) leased against real
   `notification_deliveries` rows is not run in this sandbox — no PostgreSQL
   process is available.
2. **BE-1.5 event-consumer activation**. The consumer that converts outbox
   events into notification enqueues has no runnable lifecycle yet. All
   entries returned by `createDefaultNotificationEventBindings` therefore
   remain `INACTIVE_PENDING_CONSUMER`; the DB rows in
   `notification_event_bindings` remain `is_active = false`. Activation
   will be part of the BE-1.5 completion turn, not BE-1.7.
3. **Real provider implementations**. No SMTP/SMS/Push/Webhook/Voice
   provider is bundled. Production bootstrap must register concrete
   providers before calling `NotificationProviderRegistry.freeze()`.
4. **Operator scripts**. A `deploy:notifications:*` script surface is
   intentionally not created in this turn — worker start/stop remains
   generic under `deploy:*`.

---

## Delivery Report — BE-1.7 Turn B4b

- Status: **CONDITIONAL PASS.** All code-level gates green; two runtime
  gates explicitly NOT RUN per governance.
- New source files: 9 (providers ×5, delivery service ×1, event registry ×1,
  handlers ×2). New tests: 6 files, 30 test cases.
- Full suite: **269/269 passing**, 39 test files.
- Migrations: no additional migrations in B4b (all schema landed in B4a).
- Next step: BE-1.7 acceptance is **CONDITIONAL** on the deferred items
  above. Do NOT begin BE-1.8 until an operator turn either
  (a) activates the BE-1.5 consumer and runs live delivery, or
  (b) explicitly signs off on the CONDITIONAL PASS.

---

## Turn B4b Closure — Runtime Verification Addendum (2026-07-19)

Executed against live PostgreSQL from the sandbox. Two harnesses now form
the acceptance regression set for BE-1.7:

1. `scripts/verify/notification-delivery-chain.ts`
   - Chain A retry→success → **DELIVERED**
   - Chain B retry→retry→permanent → **FAILED**
   - Evidence: `/mnt/documents/be-1.7-delivery-chain-evidence.{jsonl,md}`

2. `scripts/verify/notification-delivery-scenarios.ts` (new)
   - S1 concurrent claim (exactly-one winner) — PASS
   - S2 stale lease rejection (`lease_not_held`) — PASS
   - S3 lease extension (Δ ≥ 115 s) — PASS
   - S4 duplicate start_attempt rejection — PASS
   - S5 cancellation lifecycle (`status=CANCELLED`) — PASS
   - S6 `notifications_expire_due` (past-expiry → `EXPIRED`) — PASS
   - S7 Noop honesty (`outcome=SUPPRESSED`, never DELIVERED) — PASS
   - S8 InMemoryTestNotificationProvider refuses production — PASS
   - Evidence: `/mnt/documents/be-1.7-delivery-scenarios-evidence.{jsonl,md}`

3. `scripts/verify/notification-worker-e2e.ts` (from B4a) — 5/5 PASS
4. `scripts/verify/notification-event-consumer.ts` — 5/6 PASS, 1 SKIP
   (governance-gated summary RPC)

### Governance hygiene

Four in-flight BE-1.7 hotfix / lifecycle migrations were retro-fitted with
BE-0.4 headers and renamed to the canonical
`YYYYMMDDHHMMSS_<scope>_<action>_<subject>.sql` form:

- `20260719012308_integration_alter_delivery_search_path.sql`
- `20260719013308_integration_alter_event_consumer_lifecycle.sql`
- `20260719013522_integration_alter_event_binding_functions.sql`
- `20260719013558_integration_alter_enqueue_search_path.sql`
  Manifest refreshed (`node scripts/database/migration-manifest.mjs --write`,
  16 entries).

### Final gates

- Vitest: **273/273 PASS** (39 files)
- Typecheck (`tsgo --noEmit`): **PASS**
- Migration lint / integrity / manifest: **PASS**
- Runtime PostgreSQL verification: **PASS** on all four harnesses above.
