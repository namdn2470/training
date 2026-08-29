#!/usr/bin/env node
/**
 * check-architecture-docs.mjs
 * Verifies required BE-0.1 architecture documents exist.
 * Exits non-zero when any required file is missing.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const required = [
  "docs/architecture/deployment-topology.md",
  "docs/architecture/environment-contract.md",
  "docs/architecture/portability-rules.md",
  "docs/architecture/backend-roadmap.md",
  "docs/architecture/audit-observability-strategy.md",
  "docs/architecture/guardrails.md",
  "docs/architecture/current-portability-assessment.md",
  "docs/security/trust-boundaries.md",
  "docs/deployment/on-premise-readiness-checklist.md",
  "deploy/docker/README.md",
  "deploy/docker/docker-compose.example.yml",
  "deploy/docker/env.example",
  "supabase/migrations",
];

const adrs = [
  "ADR-001-cloud-to-on-premise-portability.md",
  "ADR-002-postgresql-as-system-of-record.md",
  "ADR-003-supabase-compatible-mvp-backend.md",
  "ADR-004-repository-pattern.md",
  "ADR-005-multi-tenant-data-model.md",
  "ADR-006-rls-as-security-boundary.md",
  "ADR-007-authentication-abstraction.md",
  "ADR-008-object-storage-abstraction.md",
  "ADR-009-migration-governance.md",
  "ADR-010-business-logic-placement.md",
  "ADR-011-audit-and-observability.md",
  "ADR-012-deployment-with-containers.md",
];

const missing = [];
for (const f of required) if (!existsSync(resolve(ROOT, f))) missing.push(f);
for (const a of adrs) {
  const p = `docs/architecture/adr/${a}`;
  if (!existsSync(resolve(ROOT, p))) missing.push(p);
}

if (missing.length) {
  console.error("[architecture:check] Missing required docs:");
  for (const m of missing) console.error("  - " + m);
  process.exit(1);
}
console.log(`[architecture:check] docs OK (${required.length + adrs.length} paths).`);
