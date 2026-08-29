# Deployment Topology

**Status:** Accepted · **Stage:** BE-0.1

The Hospital Training & Referral Support System supports two deployment modes with the same frontend, domain code, and database schema. Only infrastructure adapters and environment variables differ.

## 1. Cloud MVP

```
User
  ↓ HTTPS
Lovable-hosted Frontend (TanStack Start)
  ↓ HTTPS + JWT
Supabase-compatible Cloud
  ├── Auth (GoTrue)
  ├── PostgreSQL (system of record)
  ├── PostgREST / RPC
  └── Object Storage
```

- **Trust boundary:** browser ↔ Supabase API gateway (JWT bearer).
- **Secrets:** service-role key never leaves cloud; frontend uses publishable key.
- **Backups:** managed by cloud provider.
- **Logs:** cloud dashboard.

## 2. On-Premise

```
Users (internal network / VPN)
  ↓ HTTPS
Reverse Proxy (Nginx / Traefik) — TLS termination
  ↓
Frontend container (static build served by proxy)
  ↓
API / Auth Gateway
  ├── PostgreSQL (primary)
  ├── Self-hosted Auth (GoTrue or Keycloak/OIDC bridge)
  ├── PostgREST / RPC
  ├── Object Storage (MinIO or customer S3-compatible)
  ├── SMTP relay
  ├── Backup service (pg_dump + object versioning)
  └── Monitoring / log collector (Loki / ELK / customer stack)
```

- **Trust boundaries:** public → reverse proxy → internal service network → database subnet.
- **Secret boundary:** service-role and database credentials only inside the API/Auth tier.
- **Database access boundary:** direct psql only from ops bastion; app traffic uses PostgREST + RPC.
- **Storage access boundary:** application requests signed URLs; browsers never receive service credentials.
- **Backup target:** encrypted volume + offsite copy on customer schedule.
- **Logging path:** containers → local log driver → customer SIEM.
- **Health checks:** `/healthz` on frontend, API, and database probe.

## 3. Common Contract

| Concern    | Cloud                              | On-Premise                            |
| ---------- | ---------------------------------- | ------------------------------------- |
| Auth       | Supabase Auth                      | Self-hosted GoTrue or Keycloak bridge |
| DB         | Supabase PostgreSQL                | PostgreSQL 15+                        |
| API        | PostgREST / RPC                    | PostgREST / RPC                       |
| Storage    | Supabase Storage                   | MinIO / S3-compatible                 |
| Migrations | Same SQL in `supabase/migrations/` | Same SQL                              |
| Env vars   | Same names, different values       | Same names                            |
