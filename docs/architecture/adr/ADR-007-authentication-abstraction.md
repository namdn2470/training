# ADR-007 — Authentication Abstraction

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

The MVP uses Supabase Auth. Hospitals commonly require SSO with Keycloak, LDAP, Active Directory, or SAML/OIDC providers.

## Decision

Authentication is behind a small abstraction:

- Application identity boundary: `auth.users → user_profiles → user_facilities / user_departments / user_roles`.
- Feature code depends on `AuthUser` (typed application identity), not on Supabase JWT claims.
- External identity (SAML/OIDC/LDAP) MUST map into `user_profiles` at login.
- Auth metadata is never the source of business permissions; `user_roles` in the application DB is.

## Consequences

- Adding Keycloak or LDAP is an adapter change plus a mapping step, not a rewrite.
- Email is not a business primary key; `user_profiles.id` is stable.

## Alternatives Considered

- **Direct dependence on Supabase JWT claims.** Rejected — couples business rules to vendor.
- **Custom auth from scratch.** Rejected — cost/security trade-off unfavourable for MVP.

## Cloud Impact

Supabase Auth (GoTrue).

## On-Premise Impact

Self-hosted GoTrue for MVP-like deployments; Keycloak/OIDC bridge for enterprise deployments.

## Security Considerations

Unknown users default deny. No mock authorization in production.

## Migration Considerations

BE-1.2 introduces `user_profiles`, `user_roles` and the mapping layer.
