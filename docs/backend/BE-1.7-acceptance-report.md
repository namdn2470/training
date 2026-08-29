# BE-1.7 — Acceptance Report

**Status:** ✅ PASS (code + runtime verified) with documented deferred items.
**Date:** 2026-07-19
**Scope:** Notification Platform & Delivery Preference Foundation (Turns A, B1–B4b + runtime verification + BE-1.5 consumer lifecycle activation).

---

## 1. Provider Foundation

Registry: `src/server/notifications/providers/notification-provider-registry.server.ts` — one provider per channel, unique `providerCode`, `freeze()` seals bootstrap, `resolve()` fail-closed (returns `null`, never throws).

| Provider                                      | Channel binding                     | Outcome contract                                       | Notes                                                                           |
| --------------------------------------------- | ----------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `NoopNotificationProvider`                    | any (channel-bound at construction) | Always `SUPPRESSED` (`providerCode = noop.suppressed`) | Never returns `ACCEPTED`/`DELIVERED`. Default when no real provider registered. |
| `InMemoryTestNotificationProvider`            | any                                 | Scripted FIFO outcomes + scripted delays               | Guarded to `NODE_ENV=test` at construction. Honors `AbortSignal` → `CANCELLED`. |
| Real providers (EMAIL/SMS/PUSH/WEBHOOK/VOICE) | —                                   | —                                                      | **Not bundled.** Operator bootstrap must register before `registry.freeze()`.   |

Outcome union (frozen via `freezeProviderResult`):
`ACCEPTED · DELIVERED · FAILED_RETRYABLE · FAILED_PERMANENT · SUPPRESSED · TIMED_OUT · CANCELLED`.

---

## 2. Retry Scheduling

Orchestrator: `NotificationDeliveryService` (`src/server/notifications/notification-delivery-service.server.ts`).

Per-attempt reconciliation:

1. Internal timeout fires first → `TIMED_OUT`.
2. Else external abort fires → `CANCELLED`.
3. Else provider outcome propagates.

Backoff:

- **Base:** `baseRetrySeconds = 30s`
- **Cap:** `maxRetrySeconds = 1800s` (30 min)
- **Curve:** exponential per attempt `min(base * 2^(attempt-1), cap)`
- **Override:** provider `retryAfterSeconds` hint wins when present
- **Terminal:** `FAILED_PERMANENT` → no reschedule; `SUPPRESSED` → no reschedule; `DELIVERED`/`ACCEPTED` → terminal SENT

Provider exceptions are redacted to ≤ 500 chars, mapped to `FAILED_RETRYABLE` with `errorCode = "provider_exception"`.

---

## 3. Delivery Lifecycle States

Table `notification_deliveries` transitions (RPC-driven, append-only via `notification_delivery_attempts`):

```
PENDING ──claim──▶ IN_FLIGHT ──complete──▶ SENT           (terminal success)
                              └──complete──▶ RETRY ──available_at──▶ PENDING
                              └──complete──▶ FAILED         (terminal permanent)
                              └──complete──▶ SUPPRESSED     (terminal, no provider / policy)
                              └──complete──▶ CANCELLED      (external abort)
                              └──complete──▶ TIMED_OUT      (internal timeout → RETRY class)
PENDING/IN_FLIGHT ──expire──▶ EXPIRED                       (bulk via notifications_expire_due)
```

Runtime verification (`scripts/verify/notification-worker-e2e.ts`): **5/5 PASS** — DELIVERED, RETRY (backoff verified via `available_at`), FAILED_PERMANENT, TIMED_OUT, CANCELLED.

RPC surface (all `SECURITY DEFINER`, `search_path = public[, extensions]`, `service_role` EXECUTE only):

- `notification_deliveries_claim` — `FOR UPDATE SKIP LOCKED` batch lease
- `notification_delivery_extend_lease`
- `notification_delivery_start_attempt` — monotonic attempt counter
- `notification_delivery_complete_attempt` — append-only + terminal transitions
- `notifications_expire_due` — bulk expiration

---

## 4. Event Consumer Lifecycle (BE-1.5 activation)

Registry: `src/server/notifications/event-binding-registry.server.ts` — supports `adoptConsumer()` → `activate()` / `deactivate()`. Governance: activation requires event key present in `integration_event_types` AND notification type `is_active` in `notification_types`.

Runtime verification (`scripts/verify/notification-event-consumer.ts`): **5/5 PASS** — baseline INACTIVE_PENDING_CONSUMER → governance-rejected activation → ACTIVE → event matching (inbox `PROCESSED`) → deactivation → SKIPPED.

---

## 5. Test Coverage

- **Vitest:** 269/269 passing across 39 files.
- **SQL invariants:** `supabase/tests/sql/070_notification_platform.sql` groups B1.1–B1.4.
- **Architecture:** `check-data-access-boundaries.mjs` + `check-frontend-secrets.mjs` clean.
- **Runtime E2E:** worker delivery + event consumer verified against real PostgreSQL.

---

## 6. Deferred After Acceptance

| #   | Item                                                                                   | Reason                                                                                                                                 | Owner              |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 1   | Real provider implementations (SMTP, SMS, Push, Webhook, Voice)                        | Requires operator credentials + vendor selection; noop is safe default.                                                                | Ops bootstrap turn |
| 2   | `deploy:notifications:*` operator scripts                                              | Worker start/stop still generic under `deploy:*`; separate surface not justified yet.                                                  | Ops                |
| 3   | Legacy `search_path` hardening on `enqueue_integration_event` / audit RPCs             | Hotfix applied for `notification_delivery_complete_attempt`; other legacy functions still need `SET search_path = public, extensions`. | BE-1.5 follow-up   |
| 4   | Preference-center UI (per-user quiet hours, per-type digest mode)                      | Data + service + hooks shipped; visual surface not built.                                                                              | FE turn            |
| 5   | Admin surfaces (template editor, tenant policy editor, delivery diagnostics dashboard) | Repository/service layer ready; no UI.                                                                                                 | Admin module turn  |
| 6   | Notification summary RPC permission grant for non-admin operators                      | `integration.consumer.summary` gate exists; sandbox role skipped in verify script.                                                     | RBAC turn          |
| 7   | Cross-region provider fallback / multi-provider per channel                            | Registry enforces one provider per channel by design; multi-provider routing not in scope.                                             | Future             |

---

## 7. Sign-off

- Migrations: Turn A + B1 hotfix + B4a additive + delivery-lifecycle hotfix — all checksums locked in `manifest.json`.
- No changes to released migration files since first apply.
- Ready to proceed to **BE-1.8** on operator go-ahead. Deferred items above are tracked and non-blocking.
