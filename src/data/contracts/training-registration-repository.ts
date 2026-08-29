/**
 * Repository contract for the "Course registration" bounded context:
 * training_applications + training_payments and their public RPC surface
 * (open-class catalogue, application submission, status tracking) plus the
 * staff-side review flow (confirm payment, approve, reject).
 */

import type { Result } from "@/application/common";

export type ApplicantType = "STAFF_FEE" | "FINAL_YEAR_STUDENT" | "INTERN" | "OTHER";

export type ApplicationStatus =
  "SUBMITTED" | "PENDING_PAYMENT" | "PAID" | "APPROVED" | "REJECTED" | "CANCELLED";

export type PaymentProvider = "VIETQR" | "STRIPE";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "CANCELLED";

export interface OpenClassRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  mode: string;
  startDate: string | null;
  endDate: string | null;
  location: string | null;
  totalHours: number;
  quota: number;
  registered: number;
  tuitionFee: number;
  registrationDeadline: string | null;
  tenantName: string;
  /** Trạng thái lớp: OPEN | IN_PROGRESS … */
  status: string;
}

export interface SubmitApplicationInput {
  classId: string;
  applicantType: ApplicantType;
  fullName: string;
  /** Optional since the intake form no longer asks for it; phone is the lookup credential. */
  citizenId?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  email?: string | null;
  /** Required — applicants track their file with code + phone. */
  phone: string;
  organization?: string | null;
  jobTitle?: string | null;
  address?: string | null;
  note?: string | null;
  /** Ngày cấp CCCD (ISO yyyy-mm-dd). */
  citizenIssuedOn?: string | null;
  /** Nơi cấp CCCD. */
  citizenIssuedAt?: string | null;
}

export interface SubmitApplicationResult {
  applicationCode: string;
  status: ApplicationStatus;
  feeAmount: number;
  paymentReference: string | null;
  provider: PaymentProvider;
}

export interface ApplicationTracking {
  code: string;
  status: ApplicationStatus;
  fullName: string;
  classCode: string;
  className: string;
  feeAmount: number;
  contractRequired: boolean;
  contractSigned: boolean;
  paymentStatus: PaymentStatus | null;
  paymentReference: string | null;
  paidAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  tenantName: string;
}

/** One uploaded supporting document stored in the application-documents bucket. */
export interface ApplicationAttachment {
  name: string;
  path: string;
  size: number;
  uploadedAt: string;
  /** Checklist entry this file answers, when known. */
  documentKey?: string | null;
}

export interface ApplicationRecord {
  id: string;
  tenantId: string;
  classId: string;
  code: string;
  applicantType: ApplicantType;
  fullName: string;
  citizenId: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  email: string | null;
  phone: string | null;
  organization: string | null;
  jobTitle: string | null;
  address: string | null;
  note: string | null;
  /** Staff-only remark, never shown on the learner portal. */
  internalNote: string | null;
  attachments: ApplicationAttachment[];
  contractRequired: boolean;
  contractSigned: boolean;
  contractNote: string | null;
  feeAmount: number;
  status: ApplicationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  /** Timestamp the intake desk handed the file over to the training office. */
  handedOverAt: string | null;
  /** Checklist of documents the applicant still owes (intake stage). */
  missingDocuments: string[];
  className: string | null;
  classCode: string | null;
  paymentStatus: PaymentStatus | null;
  paymentReference: string | null;
  paymentProvider: PaymentProvider | null;
  paidAt: string | null;
}

/** Configurable standard fields of the learner-facing registration form. */
export type RegistrationFieldKey =
  | "dateOfBirth"
  | "gender"
  | "email"
  | "phone"
  | "organization"
  | "jobTitle"
  | "address"
  | "note";

export interface RegistrationFieldConfig {
  fieldKey: RegistrationFieldKey;
  label: string | null;
  helpText: string | null;
  visible: boolean;
  required: boolean;
  sortOrder: number;
}

/** Tuition tier for one class and one applicant group. */
export interface ClassFeeTier {
  applicantType: ApplicantType;
  feeAmount: number;
  contractRequired: boolean;
  note: string | null;
}

export interface RegistrationConfig {
  fields: RegistrationFieldConfig[];
  fees: ClassFeeTier[];
  defaultFee: number;
}

export interface ApplicationReviewInput {
  applicationId: string;
  feeAmount?: number | null;
  contractRequired?: boolean | null;
  contractNote?: string | null;
  reviewNote?: string | null;
}

export interface ApplicantInfoInput {
  applicationId: string;
  fullName: string;
  citizenId: string | null;
  applicantType: ApplicantType;
  email?: string | null;
  phone?: string | null;
  organization?: string | null;
  jobTitle?: string | null;
  address?: string | null;
  note?: string | null;
  internalNote?: string | null;
}

export interface TrainingRegistrationRepository {
  listOpenClasses(): Promise<Result<OpenClassRecord[]>>;
  getRegistrationConfig(classId: string): Promise<Result<RegistrationConfig>>;
  listFieldConfig(): Promise<Result<RegistrationFieldConfig[]>>;
  saveFieldConfig(fields: RegistrationFieldConfig[]): Promise<Result<void>>;
  listClassFees(classId: string): Promise<Result<ClassFeeTier[]>>;
  /** Replaces the class fee tiers; omitted applicant groups fall back to the class default fee. */
  saveClassFees(classId: string, tiers: ClassFeeTier[]): Promise<Result<void>>;
  updateApplicationReview(input: ApplicationReviewInput): Promise<Result<void>>;
  submitApplication(input: SubmitApplicationInput): Promise<Result<SubmitApplicationResult>>;
  /** Public status lookup — the key is the applicant's phone (legacy records also match citizen ID). */
  trackApplication(code: string, lookupKey: string): Promise<Result<ApplicationTracking | null>>;
  /** Applicant declares they paid — the key is the applicant's phone (legacy also matches citizen ID). */
  declarePayment(code: string, lookupKey: string, payerNote: string): Promise<Result<void>>;
  listApplications(): Promise<Result<ApplicationRecord[]>>;
  setContractSigned(
    applicationId: string,
    signed: boolean,
    contractNote?: string | null,
  ): Promise<Result<void>>;
  confirmPayment(applicationId: string, externalId?: string | null): Promise<Result<void>>;
  approveApplication(applicationId: string, reviewNote?: string | null): Promise<Result<void>>;
  rejectApplication(applicationId: string, reviewNote: string): Promise<Result<void>>;
  /** Intake-stage edit of the applicant's own declared information. */
  updateApplicantInfo(input: ApplicantInfoInput): Promise<Result<void>>;
  /** Intake-stage cancellation (applicant withdraws / duplicate record). */
  cancelApplication(applicationId: string, note: string): Promise<Result<void>>;
  /** Intake desk marks the file complete and hands it to the training office. */
  handoverApplication(applicationId: string): Promise<Result<void>>;
  /** Replace the intake checklist of still-missing documents. */
  setMissingDocuments(applicationId: string, documents: string[]): Promise<Result<void>>;
  /**
   * Public (unauthenticated) upload: the applicant attaches a file to their own
   * application, identified by application code + declared phone number.
   */
  uploadPublicAttachment(
    applicationCode: string,
    phone: string,
    file: File,
    documentKey?: string | null,
  ): Promise<Result<ApplicationAttachment>>;
  /** Upload one supporting document and attach it to the application. */
  uploadAttachment(
    applicationId: string,
    file: File,
    documentKey?: string | null,
  ): Promise<Result<ApplicationAttachment>>;
  /** Detach (and delete) one previously uploaded supporting document. */
  removeAttachment(applicationId: string, path: string): Promise<Result<void>>;
  /** Short-lived signed URL to preview/download an attachment. */
  getAttachmentUrl(path: string): Promise<Result<string>>;
}
