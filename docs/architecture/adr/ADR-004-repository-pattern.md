# ADR-004 — Repository Pattern for Data Access

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

Feature code today calls Supabase auth directly through auth service files; data access has not yet grown. Left unchecked, features will scatter `supabase.from` / `.rpc` calls across components, coupling UI to a specific backend and making On-Prem substitution painful.

## Decision

Adopt a repository pattern:

```
Route/Component
  → React Query hook
    → Application service
      → Repository contract (TypeScript interface)
        → Supabase adapter (or future adapter)
```

Contracts live in `src/data/contracts/`; adapters in `src/data/adapters/supabase/`. Feature code depends only on contracts.

## Consequences

- One place to swap Supabase for another backend.
- Testable services with in-memory adapters.
- Small extra file count per feature.

## Alternatives Considered

- **Direct Supabase calls in features.** Rejected — creates vendor coupling and inconsistent error handling.
- **GraphQL layer.** Rejected for now — adds runtime and schema maintenance without clear win.

## Cloud Impact

No functional change; adapters call the same Supabase client.

## On-Premise Impact

Swap adapter implementation only; feature code untouched.

## Security Considerations

Adapters centralise input validation and tenant/actor derivation from session.

## Migration Considerations

BE-0.2 introduced the folders and migrated the reference feature as the pilot.
Subsequent domain-by-domain migration was tracked in the ADR-004 refactor plan
(10 domains: certificate, identity/admin, documents, referral, training,
reports, notifications, smoke-test, useTheme/profile, reference catalog).

## Completion Note

- **Completed:** 2026-07-19
- **Final state:** 0 direct-Supabase violations across `src/features/**` and
  `src/routes/**` (down from 178 at the start of the refactor).
- **Repositories delivered:** 21 contract/adapter pairs under
  `src/data/contracts/` and `src/data/adapters/supabase/` (with matching mock
  adapters under `src/data/adapters/mock/`).
- **Test suite:** 317/317 passing (up from 273 at the start).
- **Guardrail:** `scripts/architecture/check-data-access-boundaries.mjs`
  (TypeScript AST + `.bind` alias tracking) enforces the boundary in
  `npm run architecture:check` / `npm run check`. Verified end-to-end on
  2026-07-19 by inserting a temporary `supabase.from("test")` call, observing
  the check fail, then confirming clean state after removal.
- **Remaining allowed usage:** `supabase.auth.*` under ADR-007
  (auth abstraction) and adapter internals under
  `src/data/adapters/supabase/*` and `src/integrations/supabase/*`.
