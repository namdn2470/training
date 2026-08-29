# ADR-003 — Supabase-Compatible MVP Backend

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

The MVP needs to ship quickly on Lovable Cloud while remaining portable to On-Prem. The Supabase stack (Auth / PostgREST / Storage) provides a proven, open-source-friendly toolkit with viable self-hosted deployments.

## Decision

The MVP backend is the **Supabase-compatible stack**: GoTrue for auth, PostgREST + RPC for data, Supabase Storage (or S3-compatible substitute) for objects. The frontend consumes it via the generated `supabase-js` client behind repository adapters.

## Consequences

- Fast iteration on Cloud.
- On-Premise deploys a self-hosted equivalent stack without changing frontend code.
- Any vendor-specific extras (Realtime, Vault) are consumed only through wrappers so alternatives remain possible.

## Alternatives Considered

- **Custom Node/Go API.** Rejected for MVP scope; can be introduced later behind the same contracts if needed.
- **Firebase / other BaaS.** Rejected — closed source, not deployable On-Prem.

## Cloud Impact

Lovable Cloud provides the managed stack.

## On-Premise Impact

Customer deploys the self-hosted stack via Docker (BE-0.3, BE-7.x).

## Security Considerations

Publishable key in browser; service-role only in server-only modules. RLS mandatory.

## Migration Considerations

`supabase/migrations/` remains the authoritative folder.
