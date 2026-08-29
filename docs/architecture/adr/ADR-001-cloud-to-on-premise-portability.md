# ADR-001 — Cloud-to-On-Premise Portability

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

The Hospital Training & Referral Support System runs its MVP on Lovable Cloud (Supabase-compatible). Customer hospitals require the option to deploy the same product on their own On-Premise Linux servers for data sovereignty, procurement, and network isolation reasons. Rewriting the frontend or core business logic per deployment is not acceptable.

## Decision

The system is designed as **deployment-neutral** from day one:

- Cloud MVP and On-Premise use the same frontend, domain code, database schema, and migrations.
- Only infrastructure adapters and environment values differ.
- No Lovable / Supabase Cloud identifiers, domains, project IDs, or bucket URLs are hard-coded.

## Consequences

- Every new feature must respect portability rules.
- Adds a small overhead per feature (adapter + contract) but eliminates rewrite cost.
- Enables staged rollout: Cloud → early customer → On-Premise.

## Alternatives Considered

- **Cloud-only MVP, rewrite for On-Prem later.** Rejected — proven to fail under real customer timelines and audit requirements.
- **On-Prem-first with Docker.** Rejected — slows early feedback, blocks Lovable Cloud iteration speed.

## Cloud Impact

Uses Lovable Cloud services (Auth, PostgreSQL, PostgREST, Storage) with publishable key in the browser and service-role key in server-only files.

## On-Premise Impact

Uses the same code path against self-hosted Supabase-compatible services, or a compatible substitute (Keycloak for auth, MinIO for storage) behind the same abstractions.

## Security Considerations

Deployment-neutral does not mean security-neutral: On-Prem inherits the same RLS, tenant isolation, and audit rules as Cloud.

## Migration Considerations

Migrations in `supabase/migrations/` are the single source of truth for both modes.
