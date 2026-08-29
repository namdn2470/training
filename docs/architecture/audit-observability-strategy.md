# Audit & Observability Strategy

**Status:** Accepted · **Stage:** BE-0.1

## Principles

- **Business audit** and **technical log** are separate concerns and stored separately.
- Business audit is append-only; no UPDATE or DELETE outside restricted maintenance windows.
- Audit records include: `id`, `tenant_id`, `actor_user_id`, `action`, `entity_type`, `entity_id`, `at`, `correlation_id`, `metadata_jsonb`.
- Audit MUST NOT contain passwords, tokens, secrets, or unnecessary sensitive medical data.
- Technical logs include: `level`, `service`, `environment`, `correlation_id`, `message`, `context`.
- Cloud and On-Premise emit the same logical event structure so log pipelines are portable.
- Customer SIEM export must be possible (JSON lines, syslog, or OTLP).

## Correlation

- Every server request generates or forwards a `x-correlation-id` header.
- Frontend attaches correlation ID to server function calls where possible.
- Audit rows and technical logs share the same correlation ID for a single business action.

## Not implemented in BE-0.1

- Audit table schema (deferred to BE-1.4).
- Log shipper configuration (deferred to BE-7.x).
