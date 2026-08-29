# ADR-012 — Deployment with Containers

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

Hospitals request reproducible, sandboxed deployments on their own Linux servers with minimum external dependencies.

## Decision

On-Premise deployments ship as **Docker containers orchestrated by Docker Compose**, fronted by a reverse proxy (Nginx or Traefik). Kubernetes is not required; Compose is sufficient for a single-node hospital deployment and can be lifted to Kubernetes later without code change.

Service boundary (skeleton in `deploy/docker/`, full stack in BE-0.3 / BE-7.x):

- frontend (static assets served by proxy)
- reverse proxy (TLS termination)
- postgres (system of record)
- auth (self-hosted GoTrue / OIDC bridge)
- api (PostgREST + RPC)
- object storage (MinIO)
- backup service
- monitoring / log collector

## Consequences

- Predictable install and upgrade.
- Portable image manifests.
- Customer can substitute their preferred TLS/observability tooling.

## Alternatives Considered

- **Bare-metal install scripts.** Rejected — brittle across distros.
- **Kubernetes default.** Rejected for MVP; overhead too high per single-site deployment.

## Cloud Impact

None (Cloud uses managed services).

## On-Premise Impact

Standardises the deployment artefact.

## Security Considerations

Secrets from env / vault, not baked into images. Images pinned by digest for releases.

## Migration Considerations

Full compose stack lands in BE-0.3; production hardening in BE-7.x.
