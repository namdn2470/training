# ADR-009 — Migration Governance

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

The DB must be reproducible from Git in any environment (Cloud, On-Prem, developer laptop). Hospitals require audit trails on schema evolution.

## Decision

- All database objects (tables, indexes, policies, functions, GRANTs, triggers) are defined in versioned SQL under `supabase/migrations/`.
- Migrations are **immutable once released**; changes ship as new migrations.
- Every migration has a UTC timestamp prefix.
- Every migration is deterministic; no dependence on cloud-only data.
- Security-critical SQL (RLS, GRANT) is commented.
- Development seed is separate from production seed.
- A fresh database is reproducible from `supabase/migrations/` alone.

## Consequences

- No manual DB changes; ops learns migration workflow.
- CI can validate that migrations replay cleanly.

## Alternatives Considered

- **GUI-driven schema edits.** Rejected — cannot survive audits, breaks portability.

## Cloud Impact

Applied via Supabase migration tooling.

## On-Premise Impact

Applied via `psql` or `supabase migration up` against customer DB.

## Security Considerations

RLS + GRANT statements always in the same migration as the CREATE TABLE.

## Migration Considerations

Migration linter arrives in BE-0.4.
