import type { Result } from "@/application/common";

/**
 * Publicly verifiable certificate details. Shape mirrors the read-only
 * `training_verify_certificate` RPC exposed to anonymous callers.
 */
export interface CertificateVerification {
  readonly code: string;
  readonly status: string;
  readonly issuedAt: string;
  readonly expireAt: string | null;
  readonly revokedAt: string | null;
  readonly verificationHash: string;
  readonly studentName: string;
  readonly studentCode: string;
  readonly classCode: string;
  readonly className: string;
  readonly tenantName: string;
}

/**
 * Repository contract for the public certificate-verification slice.
 * Contains no Supabase / PostgREST / framework types.
 */
export interface CertificateVerificationRepository {
  verifyByCode(code: string): Promise<Result<CertificateVerification | null>>;
  /**
   * Public lookup: matches by exact certificate code, exact student citizen ID
   * (CCCD), or partial student full name. Returns at most 20 rows.
   */
  searchCertificates(query: string): Promise<Result<CertificateVerification[]>>;
}
