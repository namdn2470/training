/**
 * Repository contract for training certificates (issue/list/revoke/history)
 * and certificate templates. RPC parameter names / order / types are locked
 * to supabase/migrations/*.sql — do not rename.
 */

export type CertificateStatus = "ACTIVE" | "REVOKED" | "EXPIRED";

export interface CertificateWithJoin {
  readonly id: string;
  readonly code: string;
  readonly status: string;
  readonly issued_at: string;
  readonly expire_at: string | null;
  readonly verification_hash: string;
  readonly student_name: string;
  readonly student_code: string;
  readonly class_code: string;
  readonly class_name: string;
}

export interface CertificateForEnrollment {
  readonly id: string;
  readonly enrollment_id: string;
  readonly code: string;
  readonly status: string;
}

export interface IssueCertificateInput {
  readonly enrollmentId: string;
  readonly expireAt?: string | null;
}

export interface RevokeCertificateInput {
  readonly id: string;
  readonly reason: string;
}

export interface CertificateHistoryRecord {
  readonly id: string;
  readonly certificate_id: string;
  readonly event_type: string;
  readonly from_status: string | null;
  readonly to_status: string | null;
  readonly reason: string | null;
  readonly changed_by: string | null;
  readonly changed_at: string;
  readonly snapshot: Record<string, unknown>;
}

export interface CertTemplateRecord {
  readonly id: string;
  readonly tenant_id: string;
  readonly name: string;
  readonly is_default: boolean;
  readonly logo_url: string | null;
  readonly header_title: string;
  readonly subtitle: string;
  readonly intro_text: string;
  readonly body_text: string;
  readonly footer_note: string | null;
  readonly issuer_name: string | null;
  readonly issuer_title: string | null;
  readonly signer_name: string | null;
  readonly signer_title: string | null;
  readonly signer_location: string | null;
  readonly primary_color: string;

  // Extended hospital certificate fields (BVĐK Trung ương Cần Thơ)
  readonly agency_name?: string | null;
  readonly hospital_name?: string | null;
  readonly center_name?: string | null;
  readonly facility_code?: string | null;
  readonly national_title?: string | null;
  readonly national_motto?: string | null;
  readonly show_national_header?: boolean;
  readonly student_info_format?: string | null;
  readonly course_detail_format?: string | null;
  readonly second_signer_enabled?: boolean;
  readonly second_signer_title?: string | null;
  readonly second_signer_name?: string | null;
  readonly show_red_seal?: boolean;
  readonly seal_text?: string | null;
  readonly show_qr_code?: boolean;
  readonly qr_note?: string | null;
  readonly cert_number_prefix?: string | null;
  readonly log_book_prefix?: string | null;
  readonly secondary_color?: string | null;
  readonly border_style?: string | null;
  readonly bg_pattern?: string | null;

  readonly created_at: string;
  readonly updated_at: string;
}

export type CertTemplateValues = Omit<
  CertTemplateRecord,
  "id" | "tenant_id" | "created_at" | "updated_at"
>;

export interface SaveCertTemplateInput {
  readonly tenantId: string;
  readonly id?: string;
  readonly values: CertTemplateValues;
}

export interface TrainingCertificateRepository {
  listByTenant(tenantId: string): Promise<CertificateWithJoin[]>;
  listByEnrollments(enrollmentIds: readonly string[]): Promise<CertificateForEnrollment[]>;
  issueCertificate(input: IssueCertificateInput): Promise<string>;
  revokeCertificate(input: RevokeCertificateInput): Promise<void>;
  listHistory(certificateId: string): Promise<CertificateHistoryRecord[]>;

  listTemplates(tenantId: string): Promise<CertTemplateRecord[]>;
  getDefaultTemplate(tenantId: string): Promise<CertTemplateRecord | null>;
  saveTemplate(input: SaveCertTemplateInput): Promise<string>;
  deleteTemplate(id: string): Promise<void>;
  setDefaultTemplate(id: string): Promise<void>;
}
