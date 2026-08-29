# BE-0.3 Deployment Limitations

The BE-0.3 deployment skeleton is **not production-ready**. The following
capabilities are explicitly out of scope and remain for later stages.

- No production HA. Single-node compose only.
- No full self-hosted Supabase stack (GoTrue / PostgREST / Realtime / Storage
  server). BE-0.3 ships PostgreSQL and MinIO as the only backend services.
- No tenant schema. Multi-tenant data model is deferred (see ADR-005).
- No RLS runtime policies applied. Security boundary lives in ADR-006 only.
- No audit or outbox tables at runtime.
- No production backup automation, scheduler, or off-host replication.
- No centralized logging or monitoring stack.
- No TLS automation. TLS termination is a documented placeholder.
- No tested disaster-recovery drill.
- No customer-specific sizing guidance.
- No security-hardening benchmark (CIS Docker, CIS Postgres) applied.
- No Kubernetes / Helm / operators.
- No blue-green or zero-downtime deploy.
- No WAF, no rate limiting beyond default Nginx.
- Restore path is skeletal and requires manual verification per environment.

Advance to BE-0.4 for database migration governance and a verification
harness before layering any of the above.
