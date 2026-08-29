# Supabase Seeds

Three isolated seed surfaces. Never mix them.

- `development/seed.sql` — deterministic dev fixtures. Never runs in production.
- `test/seed.sql` — minimal deterministic data for automated verification.
- `production/bootstrap.sql` — minimum system bootstrap only. No demo users, no default passwords, no CHANGE_ME left in place.

Validation: `npm run db:seed:validate`. See `../../docs/database/seed-strategy.md`.
