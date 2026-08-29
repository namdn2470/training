# Backend Roadmap

**Status:** Accepted · **Stage:** BE-0.1

Each stage is a self-contained delivery with a stop condition.

## BE-0.1 — Architecture Freeze (this stage)

- **Objective:** freeze Cloud-to-On-Premise architecture.
- **Scope:** ADRs, docs, portability rules, skeleton, validation scripts.
- **Dependencies:** none.
- **Deliverables:** 12 ADRs, topology, environment contract, guardrails, checklist, `scripts/architecture/*`.
- **Acceptance:** all docs exist; `npm run architecture:check` runs.
- **Stop condition:** no schema, no CRUD, no full Docker stack.

## BE-0.2 — Repository & Portability Foundation

- **Objective:** introduce `src/domain/`, `src/application/`, `src/data/` boundary; migrate one feature to repository pattern as reference.
- **Scope:** contracts, adapters, mappers, query keys, error normalization.
- **Dependencies:** BE-0.1.
- **Deliverables:** reference feature refactor, contract tests.
- **Stop condition:** no schema growth.

## BE-0.3 — Deployment Skeleton

- Full `docker-compose` for On-Prem preview; Nginx config; healthchecks; env validation.

## BE-0.4 — Migration Governance

- Migration linter, seed split, verification harness.

## BE-1.1 — Tenant & Organization Foundation

- `tenants`, `facilities`, `departments`; tenant-scoped RLS baseline.

## BE-1.2 — User Profile & RBAC Database

- `user_profiles`, `user_roles`, `user_facilities`, `user_departments`, `has_role()`.

## BE-1.3 — RLS & Authorization Runtime

- Enforce tenant → facility → department → permission layering.

## BE-1.4 — Audit & Outbox Foundation

- Append-only audit table; outbox pattern for async events.

## BE-1.5 — Storage Abstraction

- `ObjectStorage` adapter for Supabase Storage and S3/MinIO.

## BE-2.x — Training Core

Classes, students, lecturers, schedules.

## BE-3.x — Attendance & Results

Attendance capture, grading, pass/fail state machine.

## BE-4.x — Certificates

Issuance, revocation, public verification gateway.

## BE-5.x — Referral Support (Chỉ đạo tuyến)

Units (tỉnh/phường/xã), plans, activities, recommendations.

## BE-6.x — Reports & Integration

Consolidated reporting, exports, HIS/EMR integration hooks.

## BE-7.x — On-Premise Release

Full self-hosted stack, backup automation, monitoring deployment, runbooks.
