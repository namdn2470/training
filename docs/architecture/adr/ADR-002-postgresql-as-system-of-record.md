# ADR-002 — PostgreSQL as System of Record

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

The hospital domain (training programs, attendance, results, certificates, referral activities) requires strong relational integrity, auditability, and tenant isolation. It also needs to run in both Cloud and On-Prem.

## Decision

**PostgreSQL** is the sole system of record. All business state, permissions, and audit data live in PostgreSQL. Other stores (object storage, cache) are auxiliary.

## Consequences

- Cross-store transactions are avoided; complex flows use PostgreSQL functions/RPC.
- Referential integrity, unique constraints, and RLS are enforced by the DB, not the app.
- Portable across Cloud and On-Prem PostgreSQL 15+ instances.

## Alternatives Considered

- **NoSQL primary.** Rejected — unfit for the domain's relational nature and audit needs.
- **PostgreSQL + auxiliary relational cache.** Deferred — introduce only if measured.

## Cloud Impact

Supabase-managed PostgreSQL, same SQL, same migrations.

## On-Premise Impact

Any PostgreSQL 15+ instance, self-hosted or managed by customer.

## Security Considerations

RLS is the authorization boundary of last resort. Frontend and API permissions are UX / defense-in-depth.

## Migration Considerations

Every schema change ships as a numbered SQL migration under `supabase/migrations/`.
