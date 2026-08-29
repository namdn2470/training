# ADR-011 — Audit and Observability

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

Hospital deployments must be audit-ready and integrate with customer SIEM. Cloud and On-Prem must emit comparable telemetry.

## Decision

- **Business audit** (append-only) and **technical logs** are separate.
- Audit rows carry `tenant_id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `at`, `correlation_id`, `metadata`.
- Technical logs carry `level`, `service`, `environment`, `correlation_id`, structured fields.
- Passwords, tokens, secrets, and unnecessary PHI never enter logs or audit.
- Correlation ID flows from frontend → server function → DB audit for a single business action.
- Log output format is portable to customer SIEM (JSON lines / syslog / OTLP).

## Consequences

- Adds a per-mutation audit write; batched or trigger-based.
- Simple to route into hospital SOC/SIEM.

## Alternatives Considered

- **Reuse technical logs as audit.** Rejected — not queryable per business entity, retention needs differ.

## Cloud Impact

Cloud logs + audit table.

## On-Premise Impact

Local audit table + log driver → customer stack.

## Security Considerations

Append-only; UPDATE/DELETE restricted to maintenance ops.

## Migration Considerations

Audit table introduced in BE-1.4.
