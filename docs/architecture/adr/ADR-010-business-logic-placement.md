# ADR-010 — Business Logic Placement

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

MVP feature code holds mutation logic in React state. That is acceptable for pre-DB prototypes but must not remain the authoritative implementation of business rules.

## Decision

Layered responsibilities:

- **Frontend** — presentation, input capture, UX validation, call application services.
- **Domain / Application** — DTOs, mapping, shared policies, query orchestration, error normalisation.
- **Database / Backend** — authorization, RLS, state transitions, transactions, integrity, uniqueness, audit, concurrency, idempotency, server timestamps, actor attribution.

State-transition security lives in the DB (RLS + RPC), never only in the UI.

## Consequences

- Every non-trivial mutation gets a server function or PostgreSQL RPC.
- Frontend enforcement is UX only.

## Alternatives Considered

- **Thick frontend, thin backend.** Rejected — bypassable and unauditable.
- **Stored procedures for everything.** Rejected — degrades DX; use for transactional pieces only.

## Cloud Impact

Server functions (`createServerFn`) or PostgREST RPC.

## On-Premise Impact

Identical, since server functions and RPC are portable.

## Security Considerations

Actor identity from session, never client payload.

## Migration Considerations

Reference feature migrated in BE-0.2.
