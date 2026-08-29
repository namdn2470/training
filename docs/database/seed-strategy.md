# Seed Strategy

Three isolated seed surfaces.

| Surface     | Path                                     | Purpose                                                        |
| ----------- | ---------------------------------------- | -------------------------------------------------------------- |
| Development | `supabase/seed/development/seed.sql`     | Deterministic dev fixtures. Never runs in production.          |
| Test        | `supabase/seed/test/seed.sql`            | Minimal data used by the verification harness.                 |
| Production  | `supabase/seed/production/bootstrap.sql` | Minimum system bootstrap. No demo users, no default passwords. |

## Rules

- Deterministic — no `random()`, no time-based values.
- No real credentials, no real patient data anywhere.
- Production seed must not contain placeholder tokens, weak/default passwords, demo emails, or fixtures for `profiles`/`user_roles`.
- Idempotent where reasonable (`ON CONFLICT DO NOTHING`).

## Validation

`npm run db:seed:validate` runs `scripts/database/validate-seeds.mjs`, which enforces the rules above. It runs as part of `db:verify` and is safe to call in any environment.
