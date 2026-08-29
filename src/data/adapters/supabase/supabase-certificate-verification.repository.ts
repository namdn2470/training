import { err, ok, type Result } from "@/application/common";
import type {
  CertificateVerification,
  CertificateVerificationRepository,
} from "@/data/contracts/certificate-verification-repository";
import { supabaseClient } from "@/data/client/supabase-client";
import { mapSupabaseError } from "./map-supabase-error";

interface VerifyRow {
  code: string;
  status: string;
  issued_at: string;
  expire_at: string | null;
  revoked_at: string | null;
  verification_hash: string;
  student_name: string;
  student_code: string;
  class_code: string;
  class_name: string;
  tenant_name: string;
}

function mapRow(row: VerifyRow): CertificateVerification {
  return {
    code: row.code,
    status: row.status,
    issuedAt: row.issued_at,
    expireAt: row.expire_at,
    revokedAt: row.revoked_at,
    verificationHash: row.verification_hash,
    studentName: row.student_name,
    studentCode: row.student_code,
    classCode: row.class_code,
    className: row.class_name,
    tenantName: row.tenant_name,
  };
}

/**
 * Supabase-backed adapter for the public certificate-verification slice.
 * Calls the read-only `training_verify_certificate` RPC. RLS/permission
 * behaviour is preserved: the RPC itself is what authorizes anonymous callers.
 */
export function createSupabaseCertificateVerificationRepository(): CertificateVerificationRepository {
  async function verifyByCode(code: string): Promise<Result<CertificateVerification | null>> {
    try {
      const { data, error } = await supabaseClient.rpc("training_verify_certificate", {
        _code: code,
      });
      if (error) return err(mapSupabaseError(error));
      const rows = (data ?? []) as VerifyRow[];
      const first = rows[0];
      return ok(first ? mapRow(first) : null);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function searchCertificates(query: string): Promise<Result<CertificateVerification[]>> {
    try {
      const { data, error } = await supabaseClient.rpc("training_search_certificates", {
        _q: query,
      });
      if (error) return err(mapSupabaseError(error));
      const rows = (data ?? []) as VerifyRow[];
      return ok(rows.map(mapRow));
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  return { verifyByCode, searchCertificates };
}
