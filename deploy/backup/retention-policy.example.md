# Retention Policy — Example

Adapt to customer SLAs and regulatory requirements. This is an example only.

| Tier    | Frequency | Retention          | Location                        |
| ------- | --------- | ------------------ | ------------------------------- |
| Hourly  | 1 hour    | 24 hours           | Local disk on host              |
| Daily   | 1 day     | 14 days            | Local disk + off-host encrypted |
| Weekly  | 1 week    | 12 weeks           | Off-host encrypted              |
| Monthly | 1 month   | 12 months          | Off-host encrypted, air-gapped  |
| Yearly  | 1 year    | 7 years or per law | Off-host encrypted, air-gapped  |

## Verification

- Weekly checksum verification (SHA-256).
- Monthly restore drill in a non-production environment.
- Annual full disaster-recovery drill.

## Encryption

- At rest: AES-256 via customer-managed key.
- In transit: TLS 1.2+ for all off-host transfers.
