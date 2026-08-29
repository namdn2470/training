# BE-1.5 — Transactional Outbox & Integration Event Foundation

**Stage:** BE-1.5 · **Status:** Applied · **Migration:** `20260718134349_2925f350-2ab4-41cc-911b-4f0610a579f1.sql`

## Summary

In-transaction integration event outbox with a versioned event-type registry,
per-aggregate monotonic sequencing, leased claim (`FOR UPDATE SKIP LOCKED`),
delivery-attempt history, consumer inbox for idempotent processing, and
per-event SHA-256 hashing (payload + envelope). Role assignment RPCs
(`grant`/`revoke`/`suspend`/`resume`) now emit RBAC integration events
in the same transaction as the audit event.

## Database surface

- **Tables:** `integration_event_types` (registry, versioned),
  `integration_outbox_events` (append-oriented, envelope immutable),
  `integration_delivery_attempts` (per-attempt history),
  `integration_consumer_inbox` (per-consumer idempotency),
  `integration_aggregate_sequences` (monotonic per-aggregate counter).
- **Enums:** `integration_event_status`, `integration_event_priority`,
  `integration_event_category`, `integration_event_classification`,
  `integration_delivery_status`, `integration_inbox_status`.
- **Constants:** `outbox_model_version()` → `1`.
- **Trusted writer:** `enqueue_integration_event(...)` — SECURITY DEFINER,
  locked `search_path=public`, redacts payload/metadata, canonicalizes via
  `canonicalize_audit_json`, hashes payload and envelope, advances the
  aggregate sequence under `pg_advisory_xact_lock`. Grant EXECUTE to
  `service_role` only. Called from RBAC SECURITY DEFINER RPCs in the same
  transaction as `append_audit_event`.
- **Dispatcher RPCs:** `claim_integration_events`, `complete_integration_event`,
  `fail_integration_event`, `release_expired_integration_leases`. Grant
  EXECUTE to `service_role` only.
- **Admin RPC:** `replay_integration_event` — permission-gated
  (`integration.deadletter.replay`), grants to `authenticated`.
- **Read RPCs:** `get_integration_events`, `get_integration_event`,
  `get_integration_delivery_attempts`, `get_integration_statistics`,
  `get_integration_event_registry` — all permission-gated
  (`integration.outbox.view`, `integration.outbox.view.tenant`,
  `integration.registry.view`).
- **RBAC integration:** `grant_user_role_assignment`,
  `revoke_user_role_assignment`, `suspend_user_role_assignment`,
  `resume_user_role_assignment` enqueue
  `rbac.role.granted|revoked|suspended|resumed` v1 events after appending
  the RBAC audit event.
- **Permissions:** `integration.outbox.view`, `integration.outbox.view.tenant`,
  `integration.deadletter.view`, `integration.deadletter.replay`,
  `integration.registry.view` — mapped to SYSTEM_ADMIN, AUDITOR, TENANT_ADMIN.

## Frontend surface

- **Domain:** `src/domain/entities/integration-event.ts` — `IntegrationEvent`,
  `IntegrationDeliveryAttempt`, `IntegrationEventTypeContract`,
  `IntegrationStatistics`, plus status/priority/category/classification
  enums and `redactIntegrationPayloadClient`.
- **DTO:** `src/application/dto/integration.ts` — `IntegrationEventQuery`,
  `normalizeIntegrationEventQuery` (default limit 50, max 200).
- **Contract:** `src/data/contracts/integration-event-repository.ts` —
  read-only. Enqueue and dispatcher flows have no client entry points.
- **Adapters:** `mock-integration-event.repository.ts`,
  `supabase-integration-event.repository.ts` (RPC-only).
- **Service:** `IntegrationEventService` at
  `src/application/services/integration-event.service.ts`.
- **Hooks:** `useIntegrationEvents`, `useIntegrationEvent`,
  `useIntegrationDeliveryAttempts`, `useIntegrationStatistics`,
  `useIntegrationRegistry` — default-deny while unauthenticated or lacking
  audit-view permission; DB RLS + SECURITY DEFINER RPCs enforce the fine-grained
  `integration.outbox.view` permission server-side.

## Invariants (asserted by `supabase/tests/sql/050_transactional_outbox.sql`)

1. `outbox_model_version()` is pinned to `1`.
2. All five outbox tables have RLS enabled AND forced.
3. `integration_outbox_events` has no INSERT/UPDATE/DELETE grants to
   `anon` or `authenticated`.
4. Envelope-immutable trigger `trg_outbox_envelope_immutable` is present.
5. All trusted RPCs are SECURITY DEFINER with `SET search_path` locked.
6. Four RBAC event contracts are seeded (`rbac.role.granted|revoked|suspended|resumed`).
7. Five integration permissions are seeded and `SYSTEM_ADMIN` has
   `integration.deadletter.replay`.

## Non-goals for BE-1.5

- No consumer worker implementation — dispatcher RPCs are exposed to
  `service_role` and will be driven by an out-of-process worker in a
  later stage.
- No UI for browsing the outbox / dead-letter queue.
- No non-RBAC producers wired yet — training / referral producers land
  in BE-2.x.
- No SIEM export pipeline for integration events (BE-7.x).

## Explicit denials

- The frontend cannot enqueue, claim, complete, or fail outbox events;
  all producer/dispatcher writes go through SECURITY DEFINER RPCs.
- Envelope fields (event_type, payload, hashes, aggregate identity,
  correlation/causation, recorded_at, occurred_at, outbox_model_version)
  are immutable after insert — trigger raises `42501` on any change.
- Direct DELETE against outbox rows is blocked by the same trigger.
