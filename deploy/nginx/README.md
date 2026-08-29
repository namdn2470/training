# Nginx Reverse Proxy — BE-0.3 Skeleton

`nginx.conf` is the base configuration. `default.conf.template` is expanded by
the official `nginx` image entrypoint via `envsubst` using the environment
variables set on the `reverse-proxy` service:

- `APP_HOST` — public host (informational).
- `FRONTEND_UPSTREAM` — `host:port` of the frontend container.

## Endpoints

- `/healthz` — plain-text `ok` (used by container healthcheck and smoke test).
- `/` — reverse proxied to the frontend upstream with `X-Forwarded-*` headers.

## Baseline headers

`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy`. No CSP is set at this stage to avoid regressions before
per-app policy tuning.

## TLS

TLS termination is a documented placeholder for BE-0.3 and is expected to be
handled by a fronting load balancer or a later stage.

## Not exposed

The reverse proxy is the only service that publishes ports to the host. Do
not add public listeners for PostgreSQL or the MinIO console here.
