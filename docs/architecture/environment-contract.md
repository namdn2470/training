# Environment Contract

**Status:** Accepted · **Stage:** BE-0.1

Same variable names in Cloud and On-Premise; only values differ. Startup MUST validate required variables and fail fast in production.

## Public frontend variables (safe to bundle)

```env
VITE_APP_ENV=development|staging|production
VITE_APP_URL=https://app.example.hospital
VITE_SUPABASE_URL=https://<project>.supabase.co   # or on-prem gateway
VITE_SUPABASE_PUBLISHABLE_KEY=<anon/publishable key>
VITE_STORAGE_PUBLIC_MODE=signed|public
```

## Server-only variables (never prefixed VITE_)

```env
DATABASE_URL=postgres://...
SUPABASE_SERVICE_ROLE_KEY=<secret>
STORAGE_PROVIDER=supabase|s3|minio
STORAGE_ENDPOINT=https://s3.example
STORAGE_REGION=us-east-1
STORAGE_BUCKET=training-docs
STORAGE_ACCESS_KEY=<secret>
STORAGE_SECRET_KEY=<secret>
SMTP_HOST=smtp.example
SMTP_PORT=587
SMTP_USER=<secret>
SMTP_PASSWORD=<secret>
APP_ENCRYPTION_KEY=<32-byte base64>
```

## Rules

- `VITE_` prefix is reserved for values safe in the browser bundle.
- Server-only secrets MUST NOT appear in any `VITE_*` variable.
- `.env.example` MUST list every variable with placeholder values only.
- No real secret is committed. CI enforces `check-frontend-secrets`.
- Production startup MUST fail if any required server variable is missing.
- The same variable names apply to Cloud and On-Premise so deployment scripts remain identical.

## Categories

| Purpose          | Variables                                                            |
| ---------------- | -------------------------------------------------------------------- |
| App identity     | `VITE_APP_ENV`, `VITE_APP_URL`                                       |
| Backend endpoint | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL` |
| Storage          | `STORAGE_*`, `VITE_STORAGE_PUBLIC_MODE`                              |
| Email            | `SMTP_*`                                                             |
| Crypto           | `APP_ENCRYPTION_KEY`                                                 |
| Admin escalation | `SUPABASE_SERVICE_ROLE_KEY` (server only)                            |
