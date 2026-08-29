# Production Change Control

Structural procedure. No personal names — use roles.

## Roles

- **Author** — writes the migration.
- **Reviewer** — reviews SQL + risk classification.
- **Approver** — authorizes production apply (records `approver` in the manifest for HIGH-risk migrations).
- **Operator** — executes the apply.
- **On-call** — monitors post-deployment.

## Flow

1. **Change request** — ticket references migration filename, risk, downtime, rollback.
2. **Risk classification** — LOW / MEDIUM / HIGH per `docs/migration/authoring-runbook.md`.
3. **Review** — Reviewer runs the full static gate locally.
4. **Backup confirmation** — Operator confirms a fresh backup exists (HIGH risk requires point-in-time restore verified in the last 24h).
5. **Maintenance window** — required when the header says `Requires downtime: YES`.
6. **Pre-check** — Operator runs `npm run db:migration:integrity` against the production manifest.
7. **Apply** — migrations applied in filename order.
8. **Verification** — `supabase/tests/sql/` assertions + fingerprint compare.
9. **Rollback / forward-fix** — trigger conditions defined in the change request. Default response is a forward-fix migration; restore-from-backup is the final path.
10. **Post-deployment monitoring** — 24h minimum for MEDIUM/HIGH.
11. **Evidence retention** — logs, checksums, and approval records retained per customer policy.
