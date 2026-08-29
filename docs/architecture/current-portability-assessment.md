# Current Portability Assessment

**Status:** Accepted · **Stage:** BE-0.1 · **Generated:** initial audit

Classification legend: `COMPLIANT`, `NEEDS REFACTOR`, `SECURITY RISK`, `BLOCKER`.

## Summary counts

| Category       | Count |
| -------------- | ----- |
| COMPLIANT      | 6     |
| NEEDS REFACTOR | 3     |
| SECURITY RISK  | 0     |
| BLOCKER        | 0     |

## Findings

### 1. Direct Supabase auth calls (COMPLIANT)

Locations:

- `src/features/auth/auth-service.ts`
- `src/features/auth/auth-provider.tsx`
- `src/hooks/useTheme.ts`
- `src/routes/index.tsx`, `src/routes/_authenticated.tsx`, `src/routes/auth.tsx`
- `src/integrations/supabase/auth-*.ts`, `src/integrations/lovable/index.ts`

All calls are limited to `supabase.auth.*` inside auth adapters, auth services, and route session probes. This matches the allowed pattern (auth is an integration boundary, not scattered business data access).

### 2. Direct data access (`supabase.from` / `supabase.rpc`) (COMPLIANT)

No occurrences outside `src/integrations/supabase/*`. No feature code calls PostgREST directly. Ready to be moved behind a repository contract in BE-0.2.

### 3. Direct storage access (`supabase.storage`) (COMPLIANT)

No occurrences. Storage abstraction can be introduced fresh in BE-1.5.

### 4. Hard-coded cloud endpoints (COMPLIANT)

`.env` uses `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`. No `*.supabase.co` or `*.lovable.app` domains embedded in source.

### 5. Service-role key usage (COMPLIANT)

`SUPABASE_SERVICE_ROLE_KEY` referenced only in `src/integrations/supabase/client.server.ts`, guarded by TanStack Start server-only import protection.

### 6. Migrations (COMPLIANT)

`supabase/migrations/` exists with version-controlled SQL. No manual DB changes documented.

### 7. Mock authorization (NEEDS REFACTOR)

`src/mocks/auth/mock-authorization-adapter.ts` is the current source of role/permission resolution. It fails closed in production (Stage D.1), but production wiring to a real DB adapter is BE-1.2 work.

### 8. Business logic in UI (NEEDS REFACTOR)

Feature routes (documents versioning, referrals, plans) hold state and mutation logic in local React state. Acceptable for MVP; must move to repository + application service layer in BE-0.2 / BE-2.x.

### 9. Missing `src/domain/`, `src/application/`, `src/data/` folders (NEEDS REFACTOR)

Target layered structure not yet in place. Introduced in BE-0.2 with a reference feature.

## Blockers

None.
