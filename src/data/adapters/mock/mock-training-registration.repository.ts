import { err, makeError, ok, type Result } from "@/application/common";
import type {
  ApplicantInfoInput,
  ApplicationAttachment,
  ApplicationRecord,
  ApplicationReviewInput,
  ClassFeeTier,
  RegistrationConfig,
  RegistrationFieldConfig,
  ApplicationTracking,
  OpenClassRecord,
  SubmitApplicationInput,
  SubmitApplicationResult,
  TrainingRegistrationRepository,
} from "@/data/contracts/training-registration-repository";

const SEED_CLASSES: ReadonlyArray<OpenClassRecord> = Object.freeze([
  {
    id: "cls-open-1",
    code: "DT260901",
    name: "Hồi sức Cấp cứu Cơ bản",
    description: "Khóa đào tạo liên tục 40 giờ, cấp giấy chứng nhận CME.",
    mode: "IN_PERSON",
    startDate: "2026-09-01",
    endDate: "2026-09-20",
    location: "Hội trường A",
    totalHours: 40,
    quota: 30,
    registered: 12,
    tuitionFee: 1500000,
    registrationDeadline: "2026-08-28",
    tenantName: "Bệnh viện ĐKTW Cần Thơ",
    status: "OPEN",
  },
  {
    id: "cls-open-2",
    code: "DT260902",
    name: "Thực tập lâm sàng sinh viên năm cuối",
    description: "Chương trình thực tập cấp giấy chứng nhận thực tập.",
    mode: "IN_PERSON",
    startDate: "2026-09-05",
    endDate: "2026-11-05",
    location: "Khoa Nội",
    totalHours: 120,
    quota: 20,
    registered: 4,
    tuitionFee: 0,
    registrationDeadline: null,
    tenantName: "Bệnh viện ĐKTW Cần Thơ",
    status: "OPEN",
  },
]);

interface MockApplication extends ApplicationRecord {
  _seq: number;
}

export function createMockTrainingRegistrationRepository(): TrainingRegistrationRepository {
  const classes = SEED_CLASSES.map((c) => ({ ...c }));
  const applications: MockApplication[] = [];
  let fieldConfig: RegistrationFieldConfig[] = [];
  const classFees = new Map<string, ClassFeeTier[]>();
  let seq = 0;

  function findByCode(code: string, lookupKey: string): MockApplication | undefined {
    const c = code.trim().toUpperCase();
    const key = lookupKey.replace(/\s/g, "");
    return applications.find(
      (a) =>
        a.code.toUpperCase() === c &&
        (a.citizenId === key || (a.phone ?? "").replace(/\s/g, "") === key),
    );
  }

  async function listOpenClasses(): Promise<Result<OpenClassRecord[]>> {
    return ok(classes.map((c) => ({ ...c })));
  }

  async function submitApplication(
    input: SubmitApplicationInput,
  ): Promise<Result<SubmitApplicationResult>> {
    const cls = classes.find((c) => c.id === input.classId);
    if (!cls) return err(makeError("NOT_FOUND", "registration.errors.class_not_open"));
    const cid = (input.citizenId ?? "").replace(/\s/g, "");
    if (cid && !/^[0-9]{9,12}$/.test(cid)) {
      return err(makeError("VALIDATION_ERROR", "registration.errors.invalid_citizen_id"));
    }
    const phone = input.phone.replace(/\s/g, "");
    if (!/^\+?[0-9]{8,15}$/.test(phone)) {
      return err(makeError("VALIDATION_ERROR", "registration.errors.invalid_phone"));
    }
    if (
      applications.some(
        (a) =>
          a.classId === cls.id &&
          a.status !== "REJECTED" &&
          a.status !== "CANCELLED" &&
          ((a.phone ?? "").replace(/\s/g, "") === phone || (cid !== "" && a.citizenId === cid)),
      )
    ) {
      return err(makeError("CONFLICT", "registration.errors.duplicate_application"));
    }
    seq += 1;
    const code = `APP-MOCK-${String(seq).padStart(4, "0")}`;
    const tier = (classFees.get(cls.id) ?? []).find((t) => t.applicantType === input.applicantType);
    const fee = tier ? tier.feeAmount : cls.tuitionFee;
    const contractRequired = tier ? tier.contractRequired : input.applicantType === "STAFF_FEE";
    const paid = fee > 0;
    applications.push({
      _seq: seq,
      id: `app-${seq}`,
      tenantId: "tenant-mock",
      classId: cls.id,
      code,
      applicantType: input.applicantType,
      fullName: input.fullName,
      citizenId: cid || null,
      dateOfBirth: input.dateOfBirth ?? null,
      gender: input.gender ?? null,
      email: input.email ?? null,
      phone,
      organization: input.organization ?? null,
      jobTitle: input.jobTitle ?? null,
      address: input.address ?? null,
      note: input.note ?? null,
      internalNote: null,
      attachments: [],
      contractRequired,
      contractSigned: false,
      contractNote: null,
      feeAmount: fee,
      status: paid ? "PENDING_PAYMENT" : "SUBMITTED",
      reviewNote: null,
      reviewedAt: null,
      createdAt: new Date().toISOString(),
      handedOverAt: null,
      missingDocuments: [],
      className: cls.name,
      classCode: cls.code,
      paymentStatus: paid ? "PENDING" : null,
      paymentReference: paid ? code.replace("APP-", "HP") : null,
      paymentProvider: paid ? "VIETQR" : null,
      paidAt: null,
    });
    return ok({
      applicationCode: code,
      status: paid ? "PENDING_PAYMENT" : "SUBMITTED",
      feeAmount: fee,
      paymentReference: paid ? code.replace("APP-", "HP") : null,
      provider: "VIETQR",
    });
  }

  async function trackApplication(
    code: string,
    citizenId: string,
  ): Promise<Result<ApplicationTracking | null>> {
    const a = findByCode(code, citizenId);
    if (!a) return ok(null);
    return ok({
      code: a.code,
      status: a.status,
      fullName: a.fullName,
      classCode: a.classCode ?? "",
      className: a.className ?? "",
      feeAmount: a.feeAmount,
      contractRequired: a.contractRequired,
      contractSigned: a.contractSigned,
      paymentStatus: a.paymentStatus,
      paymentReference: a.paymentReference,
      paidAt: a.paidAt,
      reviewNote: a.reviewNote,
      createdAt: a.createdAt,
      tenantName: "Bệnh viện ĐKTW Cần Thơ",
    });
  }

  async function declarePayment(
    code: string,
    citizenId: string,
    payerNote: string,
  ): Promise<Result<void>> {
    const a = findByCode(code, citizenId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    a.note = payerNote;
    a.paymentStatus = "PAID";
    a.paidAt = new Date().toISOString();
    if (a.status === "PENDING_PAYMENT" || a.status === "SUBMITTED") {
      a.status = "PAID";
    }
    return ok(undefined);
  }

  async function listApplications(): Promise<Result<ApplicationRecord[]>> {
    return ok(applications.map(({ _seq: _ignored, ...rest }) => ({ ...rest })));
  }

  async function setContractSigned(
    applicationId: string,
    signed: boolean,
    contractNote?: string | null,
  ): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    a.contractSigned = signed;
    a.contractNote = contractNote ?? null;
    return ok(undefined);
  }

  async function confirmPayment(applicationId: string): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    a.paymentStatus = "PAID";
    a.paidAt = new Date().toISOString();
    if (a.status === "PENDING_PAYMENT" || a.status === "SUBMITTED") a.status = "PAID";
    return ok(undefined);
  }

  async function approveApplication(
    applicationId: string,
    reviewNote?: string | null,
  ): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    // One-step approval: auto-confirm contract and payment (mirrors the Supabase RPC).
    if (a.contractRequired && !a.contractSigned) a.contractSigned = true;
    if (a.feeAmount > 0 && a.paymentStatus !== "PAID") {
      a.paymentStatus = "PAID";
      a.paidAt = new Date().toISOString();
    }
    a.status = "APPROVED";
    a.reviewNote = reviewNote ?? null;
    a.reviewedAt = new Date().toISOString();
    return ok(undefined);
  }

  async function rejectApplication(
    applicationId: string,
    reviewNote: string,
  ): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    a.status = "REJECTED";
    a.reviewNote = reviewNote;
    a.reviewedAt = new Date().toISOString();
    return ok(undefined);
  }

  async function updateApplicantInfo(input: ApplicantInfoInput): Promise<Result<void>> {
    const a = applications.find((x) => x.id === input.applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    if (a.status === "APPROVED" || a.status === "REJECTED" || a.status === "CANCELLED") {
      return err(makeError("VALIDATION_ERROR", "registration.errors.invalid_status"));
    }
    a.fullName = input.fullName;
    a.citizenId = input.citizenId;
    a.applicantType = input.applicantType;
    a.email = input.email ?? null;
    a.phone = input.phone ?? null;
    a.organization = input.organization ?? null;
    a.jobTitle = input.jobTitle ?? null;
    a.address = input.address ?? null;
    a.note = input.note ?? null;
    a.internalNote = input.internalNote ?? null;
    return ok(undefined);
  }

  async function cancelApplication(applicationId: string, note: string): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    if (a.status === "APPROVED") {
      return err(makeError("VALIDATION_ERROR", "registration.errors.invalid_status"));
    }
    a.status = "CANCELLED";
    a.reviewNote = note;
    a.reviewedAt = new Date().toISOString();
    return ok(undefined);
  }

  async function handoverApplication(applicationId: string): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    if (a.status === "CANCELLED") {
      return err(makeError("VALIDATION_ERROR", "registration.errors.invalid_status"));
    }
    a.handedOverAt = a.handedOverAt ?? new Date().toISOString();
    return ok(undefined);
  }

  async function setMissingDocuments(
    applicationId: string,
    documents: string[],
  ): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    a.missingDocuments = [...documents];
    return ok(undefined);
  }

  async function uploadAttachment(
    applicationId: string,
    file: File,
    documentKey?: string | null,
  ): Promise<Result<ApplicationAttachment>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    const entry: ApplicationAttachment = {
      name: file.name,
      path: `${applicationId}/${file.name}`,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      documentKey: documentKey ?? null,
    };
    a.attachments = [...a.attachments, entry];
    return ok(entry);
  }

  async function uploadPublicAttachment(
    applicationCode: string,
    _phone: string,
    file: File,
    documentKey?: string | null,
  ): Promise<Result<ApplicationAttachment>> {
    const a = applications.find((x) => x.code === applicationCode);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    const entry: ApplicationAttachment = {
      name: file.name,
      path: `public-intake/${applicationCode}/${file.name}`,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      documentKey: documentKey ?? null,
    };
    a.attachments = [...a.attachments, entry];
    return ok(entry);
  }

  async function removeAttachment(applicationId: string, path: string): Promise<Result<void>> {
    const a = applications.find((x) => x.id === applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    a.attachments = a.attachments.filter((f) => f.path !== path);
    return ok(undefined);
  }

  async function getAttachmentUrl(path: string): Promise<Result<string>> {
    return ok(`mock://attachments/${path}`);
  }

  async function getRegistrationConfig(classId: string): Promise<Result<RegistrationConfig>> {
    const cls = classes.find((c) => c.id === classId);
    return ok({
      fields: fieldConfig.map((f) => ({ ...f })),
      fees: (classFees.get(classId) ?? []).map((t) => ({ ...t })),
      defaultFee: cls?.tuitionFee ?? 0,
    });
  }

  async function listFieldConfig(): Promise<Result<RegistrationFieldConfig[]>> {
    return ok(fieldConfig.map((f) => ({ ...f })));
  }

  async function saveFieldConfig(fields: RegistrationFieldConfig[]): Promise<Result<void>> {
    fieldConfig = fields.map((f, index) => ({ ...f, sortOrder: f.sortOrder || index }));
    return ok(undefined);
  }

  async function listClassFees(classId: string): Promise<Result<ClassFeeTier[]>> {
    return ok((classFees.get(classId) ?? []).map((t) => ({ ...t })));
  }

  async function saveClassFees(classId: string, tiers: ClassFeeTier[]): Promise<Result<void>> {
    // Replace semantics match the database adapter: removed groups use the class default fee.
    classFees.set(
      classId,
      tiers.map((t) => ({ ...t })),
    );
    return ok(undefined);
  }

  async function updateApplicationReview(input: ApplicationReviewInput): Promise<Result<void>> {
    const a = applications.find((x) => x.id === input.applicationId);
    if (!a) return err(makeError("NOT_FOUND", "registration.errors.application_not_found"));
    if (a.status === "APPROVED" || a.status === "REJECTED" || a.status === "CANCELLED") {
      return err(makeError("VALIDATION_ERROR", "registration.errors.invalid_status"));
    }
    if (typeof input.feeAmount === "number") {
      if (input.feeAmount < 0) return err(makeError("VALIDATION_ERROR"));
      a.feeAmount = input.feeAmount;
      if (a.feeAmount > 0 && a.status === "SUBMITTED") a.status = "PENDING_PAYMENT";
      if (a.feeAmount === 0 && a.status === "PENDING_PAYMENT") a.status = "SUBMITTED";
    }
    if (typeof input.contractRequired === "boolean") a.contractRequired = input.contractRequired;
    if (input.contractNote !== undefined && input.contractNote !== null) {
      a.contractNote = input.contractNote;
    }
    if (input.reviewNote !== undefined && input.reviewNote !== null) {
      a.reviewNote = input.reviewNote;
    }
    return ok(undefined);
  }

  return {
    listOpenClasses,
    getRegistrationConfig,
    listFieldConfig,
    saveFieldConfig,
    listClassFees,
    saveClassFees,
    updateApplicationReview,
    submitApplication,
    trackApplication,
    declarePayment,
    listApplications,
    setContractSigned,
    confirmPayment,
    approveApplication,
    rejectApplication,
    updateApplicantInfo,
    cancelApplication,
    handoverApplication,
    setMissingDocuments,
    uploadAttachment,
    uploadPublicAttachment,
    removeAttachment,
    getAttachmentUrl,
  };
}
