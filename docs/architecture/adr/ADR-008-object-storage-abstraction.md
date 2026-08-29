# ADR-008 — Object Storage Abstraction

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

The system stores training materials, certificates, evidence attachments, and referral photos. Cloud uses Supabase Storage; On-Prem uses MinIO or a customer-provided S3-compatible service.

## Decision

Introduce an `ObjectStorage` contract:

```ts
export interface ObjectStorage {
  upload(input: UploadObjectInput): Promise<StoredObject>;
  createSignedDownloadUrl(input: SignedUrlInput): Promise<string>;
  remove(input: RemoveObjectInput): Promise<void>;
}
```

The database stores only metadata (`storage_provider`, `bucket`, `object_key`, `original_file_name`, `mime_type`, `size_bytes`, `checksum`, `version`, `created_at`, `created_by`). **Absolute signed URLs are never persisted.** They are generated on demand with short TTLs.

## Consequences

- Adapters implement Supabase Storage or S3/MinIO behind the same contract.
- Public read is opt-in per bucket, controlled by `VITE_STORAGE_PUBLIC_MODE`.

## Alternatives Considered

- **Store signed URL in DB.** Rejected — leaks credentials, expires unpredictably, unsafe on backups.
- **Public buckets.** Rejected for sensitive material; opt-in per bucket only.

## Cloud Impact

Supabase Storage adapter.

## On-Premise Impact

S3/MinIO adapter using standard `@aws-sdk/client-s3` interfaces.

## Security Considerations

Signed URLs short-lived; audit downloads where required.

## Migration Considerations

BE-1.5 introduces the adapter.
