# On-Premise Readiness Checklist

**Last reviewed:** 2026-07-22 · **Stage:** BE-1.7 · **Status:** Accepted

Status legend: `READY`, `PARTIAL`, `NOT READY`, `NOT APPLICABLE`.

> ⚠️ **Notification providers (email/SMS/push) hiện là NOOP** — không gửi thông báo thật.
> Cần đăng ký và cấu hình provider thật (SMTP/SMS gateway/Push service) trước khi go-live
> nếu nghiệp vụ yêu cầu gửi thông báo ra ngoài hệ thống.

## Architecture

| Item                                           | Status                                                       |
| ---------------------------------------------- | ------------------------------------------------------------ |
| No hard-coded Lovable / Supabase cloud domains | READY                                                        |
| No business logic bound to Lovable runtime     | READY                                                        |
| Data access routed through contract / adapter  | READY (ADR-004 repository pattern enforced across BE-1.1..7) |
| PostgreSQL is system of record                 | READY                                                        |
| Migrations in Git                              | READY                                                        |
| Auth abstraction documented                    | READY                                                        |
| Storage abstraction documented                 | READY                                                        |

## Infrastructure

| Item                             | Status                                              |
| -------------------------------- | --------------------------------------------------- |
| Docker deployment skeleton       | READY (deploy/docker + compose + healthchecks)      |
| Reverse proxy config placeholder | READY (deploy/nginx templates)                      |
| TLS termination strategy         | READY (documented; certbot script)                  |
| Health check strategy            | READY (frontend/postgres/minio healthcheck scripts) |
| Environment contract             | READY                                               |
| Startup env validation           | READY (deploy/docker/scripts/validate-env.sh)       |
| Backup target                    | PARTIAL (skeleton scripts; production target TBD)   |
| Restore procedure outline        | READY (deploy/backup/README + restore-skeleton.sh)  |
| Log collection strategy          | READY (documented)                                  |
| Monitoring strategy              | READY (documented)                                  |

## Security

| Item                                   | Status                              |
| -------------------------------------- | ----------------------------------- |
| No service-role key in frontend        | READY                               |
| Production mock authorization disabled | READY (fail-closed)                 |
| Tenant / actor not from client payload | READY (RLS + tenant guard enforced) |
| RLS as security boundary               | READY (regression SQL suite in CI)  |
| Secrets not committed                  | READY (.env ignored, .env.example)  |
| Least privilege                        | READY (GRANT audit per migration)   |
| Audit strategy documented              | READY                               |
| Incident logging strategy              | READY                               |

## Database

| Item                              | Status                                              |
| --------------------------------- | --------------------------------------------------- |
| Migration governance              | READY (BE-0.4 lint + integrity + drift + manifest)  |
| Naming convention                 | READY (docs/database/naming-conventions.md)         |
| Tenant-aware constraint rules     | READY                                               |
| Cross-tenant reference prevention | READY (regression tests)                            |
| Backup/restore verification       | PARTIAL (skeleton exists; restore drill pending)    |
| Data migration verification       | READY (schema fingerprint + determinism check)      |
| Seed dev/prod split               | READY (supabase/seed/{development,test,production}) |

## Operations

| Item                 | Status                                                                   |
| -------------------- | ------------------------------------------------------------------------ |
| Install runbook      | READY (docs/deployment/local-onprem-installation.md)                     |
| Upgrade runbook      | READY (docs/deployment/upgrade-and-rollback.md)                          |
| Rollback runbook     | READY (docs/deployment/upgrade-and-rollback.md + forward-fix doc)        |
| Backup runbook       | PARTIAL (deploy/backup/README; scheduled backup + restore drill pending) |
| Restore runbook      | PARTIAL (docs/operations/database-rebuild-and-recovery.md)               |
| Incident runbook     | PARTIAL (docs/operations/troubleshooting.md)                             |
| Release checklist    | READY (docs/migration/release-checklist.md)                              |
| Smoke test checklist | READY (docs/deployment/smoke-test-runbook.md + /quan-tri/smoke-test)     |

## Go-Live Blockers (remaining)

1. **Notification providers**: kết nối provider thật (email/SMS/push) — hiện đang NOOP.
2. **Backup drill**: lập lịch backup định kỳ + diễn tập restore end-to-end trên môi trường staging.
3. **Auth hardening**: bật HIBP password check + cấu hình CORS production allow-list.
4. **Production data bootstrap**: hoàn chỉnh `supabase/seed/production/bootstrap.sql` cho danh mục thật.
