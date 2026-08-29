# Environment Reference — BE-0.3

Every variable defined in `deploy/docker/env.example`. Values marked
"server-only" MUST NOT be exposed to the browser.

## Application

| Variable       | Scope       | Description                                 |
| -------------- | ----------- | ------------------------------------------- |
| `APP_ENV`      | server-only | `development` \| `staging` \| `production`. |
| `APP_HOST`     | server-only | Public hostname the reverse proxy serves.   |
| `APP_PORT`     | server-only | Host TCP port for the reverse proxy.        |
| `APP_BASE_URL` | server-only | Absolute base URL of the app.               |
| `TZ`           | server-only | Container timezone.                         |

## Frontend runtime

| Variable                 | Scope       | Description                             |
| ------------------------ | ----------- | --------------------------------------- |
| `FRONTEND_INTERNAL_PORT` | server-only | Port the frontend container listens on. |

## PostgreSQL (server-only)

| Variable            | Description                                     |
| ------------------- | ----------------------------------------------- |
| `POSTGRES_HOST`     | Hostname inside the `backend` network.          |
| `POSTGRES_PORT`     | Port inside the network. Not published to host. |
| `POSTGRES_DB`       | Database name.                                  |
| `POSTGRES_USER`     | Application role.                               |
| `POSTGRES_PASSWORD` | ≥ 12 chars, not a known-weak value.             |

## Object Storage — MinIO (server-only)

| Variable              | Description                                       |
| --------------------- | ------------------------------------------------- |
| `MINIO_ENDPOINT`      | `http://minio:9000` inside the `backend` network. |
| `MINIO_ROOT_USER`     | Root access key.                                  |
| `MINIO_ROOT_PASSWORD` | ≥ 12 chars, not a known-weak value.               |
| `MINIO_BUCKET`        | Bucket name created by `minio-init`.              |
| `STORAGE_PROVIDER`    | `minio` for on-prem trials.                       |

## Public frontend build args (`VITE_*`, browser-safe)

| Variable                        | Description                                           |
| ------------------------------- | ----------------------------------------------------- |
| `VITE_APP_ENV`                  | Mirrors `APP_ENV` for the browser build.              |
| `VITE_APP_URL`                  | Public URL of the app.                                |
| `VITE_SUPABASE_URL`             | Public API URL (optional in BE-0.3).                  |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable / anon key. Never the service-role key.   |
| `VITE_DATA_ADAPTER`             | `supabase` in production, `mock` allowed in dev only. |

## Validation guarantees

`npm run deploy:validate` rejects:

- Missing required variables.
- `CHANGE_ME` placeholders.
- Passwords shorter than 12 characters or matching a known-weak default.
- Invalid ports or URLs.
- `VITE_DATA_ADAPTER=mock` while `APP_ENV=production`.
- Localhost in `APP_BASE_URL` / `VITE_APP_URL` while `APP_ENV=production`.
- Any `VITE_*SERVICE_ROLE*`, `VITE_*SECRET*`, `VITE_*SERVICE_KEY*` variable.

## Never commit

- `deploy/docker/.env` (git-ignored).
- Real secrets in `env.example`.
- Service-role keys anywhere in a `VITE_*` variable or frontend build arg.
