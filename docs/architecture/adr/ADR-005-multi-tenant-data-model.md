# ADR-005 — Multi-Tenant Data Model

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

Initial customers are single hospitals, but the platform must support additional customers (each a tenant) and multiple facilities per tenant (main hospital + commune stations + ward clinics per the updated 2-tier model).

## Decision

Three scope layers on every business table where applicable:

- `tenant_id` — organization owning the data. Required on every business table.
- `facility_id` — hospital or medical facility. Required when the data is facility-scoped.
- `department_id` — department or center. Required when scoped to a department.

Rules:

- No nullable `tenant_id` on business tables.
- Unique constraints are tenant-aware (`unique (tenant_id, ...)`).
- Foreign keys never cross tenants; checked in policy and constraint.
- RLS evaluates tenant first, then facility/department/permission.
- Tenant is derived from the authenticated session, never from the request payload.

## Consequences

- Every migration must include tenant columns and policies.
- Query keys and adapters carry tenant context.
- Slightly larger indexes; acceptable trade-off.

## Alternatives Considered

- **Schema-per-tenant.** Rejected — operational cost too high for hospital deployments.
- **Database-per-tenant.** Considered for very large tenants; can co-exist later.

## Cloud Impact

Same schema; tenant identity from JWT claims.

## On-Premise Impact

Single-tenant deployments still carry `tenant_id`, populated with a fixed value at seed time.

## Security Considerations

Tenant spoofing is the highest-impact risk; mitigated by session-derived tenant and RLS policies.

## Migration Considerations

BE-1.1 introduces `tenants`, `facilities`, `departments`.
