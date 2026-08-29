# Production bootstrap

Minimum data required to boot a production database. Rules:

- No demo users, no fake tenants, no seed passwords.
- No `CHANGE_ME` placeholders remain after operator preparation.
- Idempotent where reasonable.
- Operator supplies real values via environment or an out-of-band process.

Validated by `npm run db:seed:validate`.
