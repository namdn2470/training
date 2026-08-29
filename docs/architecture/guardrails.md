# Architecture Guardrails

**Status:** Accepted · **Stage:** BE-0.1

## Allowed

- PostgreSQL migrations in `supabase/migrations/`.
- RLS policies as security boundary.
- PostgreSQL RPC / functions for transactional business logic.
- Repository adapters under `src/data/adapters/supabase/`.
- Environment-driven configuration.
- S3-compatible object storage behind an abstraction.
- Docker packaging for On-Premise.
- Explicit audit events for state transitions.

## Prohibited

- UI code calling `supabase.from` / `supabase.rpc` / `supabase.storage` scattered across components.
- Hard-coded `tenant_id`, cloud URLs, project IDs, or bucket domains.
- Service-role key referenced in any client-reachable module.
- Manual-only database change (no migration).
- Frontend-only authorization for state transitions.
- Production mock data / mock authorization fallback.
- Persisting absolute signed URLs.
- Business-critical logic that only lives in an Edge Function runtime.

## Enforcement

- `npm run architecture:check` runs on CI.
- PR review checklist in `docs/architecture/portability-rules.md`.
- Any deviation MUST be recorded as an ADR extension or technical debt entry.
