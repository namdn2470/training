# Portability Rules

**Status:** Accepted · **Stage:** BE-0.1

## Prohibited

- No Lovable-specific business dependency
- No hard-coded cloud domains (`*.lovable.app`, `*.supabase.co`)
- No absolute storage URL persistence in database
- No manual-only database change (must ship as migration)
- No frontend service-role key usage
- No client-trusted `tenant_id`, `actor`, `created_by`, `approved_by`
- No business-critical logic living only in UI
- No unversioned schema change
- No production mock authorization
- No secret committed to repository

## Pull Request Review Checklist

- [ ] No new `import.meta.env.VITE_SUPABASE_URL` string literal domains hard-coded.
- [ ] No new usage of `supabase.from` / `supabase.rpc` / `supabase.storage` outside `src/data/adapters/supabase/` or `src/integrations/supabase/`.
- [ ] No `SUPABASE_SERVICE_ROLE_KEY` in any file under `src/` reachable by client bundle.
- [ ] New tables have `tenant_id` (and `facility_id` where scoped).
- [ ] All new DB objects arrive as a Git-tracked migration.
- [ ] RLS enabled + at least one policy for every new table.
- [ ] `GRANT` statements exist for every new public-schema table.
- [ ] Storage writes go through `ObjectStorage` contract; no absolute URLs persisted.
- [ ] No secret committed. `.env.example` updated if a new variable is introduced.
- [ ] `npm run architecture:check` passes.
