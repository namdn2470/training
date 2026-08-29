import { ok, type Result } from "@/application/common";
import type {
  CertificateVerification,
  CertificateVerificationRepository,
} from "@/data/contracts/certificate-verification-repository";

const SEED: ReadonlyArray<CertificateVerification> = Object.freeze([
  {
    code: "CERT-DEMO-20260719-A1B2C3D4",
    status: "ACTIVE",
    issuedAt: "2026-07-19T00:00:00.000Z",
    expireAt: "2029-07-19T00:00:00.000Z",
    revokedAt: null,
    verificationHash: "demohash",
    studentName: "An Nguyễn",
    studentCode: "HV001",
    classCode: "DT260701",
    className: "Hồi sức Cấp cứu Cơ bản",
    tenantName: "Bệnh viện MobiFone",
  },
]);

export interface MockCertificateVerificationRepositoryOptions {
  readonly items?: ReadonlyArray<CertificateVerification>;
}

export function createMockCertificateVerificationRepository(
  options: MockCertificateVerificationRepositoryOptions = {},
): CertificateVerificationRepository {
  const source: ReadonlyArray<CertificateVerification> = Object.freeze(
    (options.items ?? SEED).map((i) => ({ ...i })),
  );

  async function verifyByCode(code: string): Promise<Result<CertificateVerification | null>> {
    const found = source.find((i) => i.code === code) ?? null;
    return ok(found);
  }

  async function searchCertificates(query: string): Promise<Result<CertificateVerification[]>> {
    const q = query.trim().toLowerCase();
    if (!q) return ok([]);
    return ok(
      source
        .filter(
          (i) =>
            i.code.toLowerCase() === q ||
            i.studentCode.toLowerCase() === q ||
            i.studentName.toLowerCase().includes(q),
        )
        .slice(0, 20),
    );
  }

  return { verifyByCode, searchCertificates };
}
