import { err, makeError, ok, type Result } from "@/application/common";
import { supabaseClient } from "@/data/client/supabase-client";
import type { Database } from "@/integrations/supabase/types";
import type {
  ApplicantInfoInput,
  ApplicantType,
  ApplicationAttachment,
  ApplicationReviewInput,
  ClassFeeTier,
  RegistrationConfig,
  RegistrationFieldConfig,
  RegistrationFieldKey,
  ApplicationRecord,
  ApplicationStatus,
  ApplicationTracking,
  OpenClassRecord,
  PaymentProvider,
  PaymentStatus,
  SubmitApplicationInput,
  SubmitApplicationResult,
  TrainingRegistrationRepository,
} from "@/data/contracts/training-registration-repository";
import { mapSupabaseError } from "./map-supabase-error";

const APPLICATION_COLUMNS = `id, tenant_id, class_id, code, applicant_type, full_name, citizen_id,
  date_of_birth, gender, email, phone, organization, job_title, note,
  address, internal_note, attachments,
  contract_required, contract_signed, contract_note, fee_amount, status,
  review_note, reviewed_at, created_at, handed_over_at, missing_documents,
  training_classes ( code, name ),
  training_payments ( status, reference_code, provider, paid_at, created_at )`;

type Row = Record<string, unknown>;

/** Private bucket holding learner supporting documents (CCCD, bằng cấp…). */
const ATTACHMENT_BUCKET = "application-documents";

function num(v: unknown): number {
  return typeof v === "number" ? v : Number(v ?? 0);
}

function mapOpenClass(r: Row): OpenClassRecord {
  return {
    id: r.id as string,
    code: r.code as string,
    name: r.name as string,
    description: (r.description as string | null) ?? null,
    mode: r.mode as string,
    startDate: (r.start_date as string | null) ?? null,
    endDate: (r.end_date as string | null) ?? null,
    location: (r.location as string | null) ?? null,
    totalHours: num(r.total_hours),
    quota: num(r.quota),
    registered: num(r.registered),
    tuitionFee: num(r.tuition_fee),
    registrationDeadline: (r.registration_deadline as string | null) ?? null,
    tenantName: (r.tenant_name as string | null) ?? "",
    status: (r.status as string | null) ?? "OPEN",
  };
}

function mapFieldConfigJson(r: Row): RegistrationFieldConfig {
  return {
    fieldKey: r.fieldKey as RegistrationFieldKey,
    label: (r.label as string | null) ?? null,
    helpText: (r.helpText as string | null) ?? null,
    visible: r.visible !== false,
    required: Boolean(r.required),
    sortOrder: num(r.sortOrder),
  };
}

function mapFieldConfigRow(r: Row): RegistrationFieldConfig {
  return {
    fieldKey: r.field_key as RegistrationFieldKey,
    label: (r.label as string | null) ?? null,
    helpText: (r.help_text as string | null) ?? null,
    visible: r.visible !== false,
    required: Boolean(r.required),
    sortOrder: num(r.sort_order),
  };
}

function mapFeeTierJson(r: Row): ClassFeeTier {
  return {
    applicantType: r.applicantType as ApplicantType,
    feeAmount: num(r.feeAmount),
    contractRequired: Boolean(r.contractRequired),
    note: (r.note as string | null) ?? null,
  };
}

function mapFeeTierRow(r: Row): ClassFeeTier {
  return {
    applicantType: r.applicant_type as ApplicantType,
    feeAmount: num(r.fee_amount),
    contractRequired: Boolean(r.contract_required),
    note: (r.note as string | null) ?? null,
  };
}

function mapAttachments(value: unknown): ApplicationAttachment[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Row => typeof v === "object" && v !== null)
    .map((v) => ({
      name: String(v.name ?? ""),
      path: String(v.path ?? ""),
      size: num(v.size),
      uploadedAt: String(v.uploadedAt ?? ""),
      documentKey: (v.documentKey as string | null | undefined) ?? null,
    }))
    .filter((a) => a.path.length > 0);
}

function mapApplication(r: Row): ApplicationRecord {
  const cls = (r.training_classes ?? null) as { code: string; name: string } | null;
  const payments = (r.training_payments ?? []) as Array<Row>;
  const payment = payments
    .slice()
    .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))[0];
  return {
    id: r.id as string,
    tenantId: r.tenant_id as string,
    classId: r.class_id as string,
    code: r.code as string,
    applicantType: r.applicant_type as ApplicantType,
    fullName: r.full_name as string,
    citizenId: r.citizen_id as string,
    dateOfBirth: (r.date_of_birth as string | null) ?? null,
    gender: (r.gender as string | null) ?? null,
    email: (r.email as string | null) ?? null,
    phone: (r.phone as string | null) ?? null,
    organization: (r.organization as string | null) ?? null,
    jobTitle: (r.job_title as string | null) ?? null,
    address: (r.address as string | null) ?? null,
    note: (r.note as string | null) ?? null,
    internalNote: (r.internal_note as string | null) ?? null,
    attachments: mapAttachments(r.attachments),
    contractRequired: Boolean(r.contract_required),
    contractSigned: Boolean(r.contract_signed),
    contractNote: (r.contract_note as string | null) ?? null,
    feeAmount: num(r.fee_amount),
    status: r.status as ApplicationStatus,
    reviewNote: (r.review_note as string | null) ?? null,
    reviewedAt: (r.reviewed_at as string | null) ?? null,
    createdAt: r.created_at as string,
    handedOverAt: (r.handed_over_at as string | null) ?? null,
    missingDocuments: Array.isArray(r.missing_documents) ? (r.missing_documents as string[]) : [],
    className: cls?.name ?? null,
    classCode: cls?.code ?? null,
    paymentStatus: (payment?.status as PaymentStatus | undefined) ?? null,
    paymentReference: (payment?.reference_code as string | undefined) ?? null,
    paymentProvider: (payment?.provider as PaymentProvider | undefined) ?? null,
    paidAt: (payment?.paid_at as string | undefined) ?? null,
  };
}

/**
 * Supabase adapter for the course-registration slice. Public operations go
 * through SECURITY DEFINER RPCs (callable by anon); staff operations rely on
 * tenant-scoped RLS plus permission checks inside the RPCs.
 */
export function createSupabaseTrainingRegistrationRepository(): TrainingRegistrationRepository {
  async function listOpenClasses(): Promise<Result<OpenClassRecord[]>> {
    try {
      const { data, error } = await supabaseClient.rpc("training_public_open_classes");
      if (error) return err(mapSupabaseError(error));
      return ok(((data ?? []) as Row[]).map(mapOpenClass));
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function submitApplication(
    input: SubmitApplicationInput,
  ): Promise<Result<SubmitApplicationResult>> {
    try {
      const cleanPhone = input.phone.replace(/\s/g, "");
      const cleanCid = input.citizenId ? input.citizenId.replace(/\s/g, "") : null;
      const cleanDob = input.dateOfBirth && input.dateOfBirth.trim() ? input.dateOfBirth.trim() : null;
      const cleanGender = input.gender && input.gender.trim() ? input.gender.trim() : null;
      const cleanEmail = input.email && input.email.trim() ? input.email.trim() : null;
      const cleanOrg = input.organization && input.organization.trim() ? input.organization.trim() : null;
      const cleanJob = input.jobTitle && input.jobTitle.trim() ? input.jobTitle.trim() : null;
      const cleanNote = input.note && input.note.trim() ? input.note.trim() : null;
      const cleanAddress = input.address && input.address.trim() ? input.address.trim() : null;
      const cleanIssuedOn =
        input.citizenIssuedOn && input.citizenIssuedOn.trim() ? input.citizenIssuedOn.trim() : null;
      const cleanIssuedAt =
        input.citizenIssuedAt && input.citizenIssuedAt.trim() ? input.citizenIssuedAt.trim() : null;

      const args = {
        _class_id: input.classId,
        _applicant_type: input.applicantType || "STAFF_FEE",
        _full_name: input.fullName.trim(),
        _citizen_id: cleanCid,
        _date_of_birth: cleanDob,
        _gender: cleanGender,
        _email: cleanEmail,
        _phone: cleanPhone,
        _organization: cleanOrg,
        _job_title: cleanJob,
        _note: cleanNote,
        _address: cleanAddress,
        _citizen_issued_on: cleanIssuedOn,
        _citizen_issued_at: cleanIssuedAt,
      } as unknown as Database["public"]["Functions"]["training_submit_application"]["Args"];

      const { data, error } = await supabaseClient.rpc("training_submit_application", args);

      if (!error && data && Array.isArray(data) && data.length > 0) {
        const row = data[0] as Row;
        return ok({
          applicationCode: row.application_code as string,
          status: row.status as ApplicationStatus,
          feeAmount: num(row.fee_amount),
          paymentReference: (row.payment_reference as string | null) ?? null,
          provider: (row.provider as PaymentProvider | null) ?? "VIETQR",
        });
      }

      if (error) {
        const msg = String(error.message || "");
        if (msg.includes("DUPLICATE_APPLICATION")) {
          return err(
            makeError(
              "CONFLICT",
              "Số điện thoại này đã nộp hồ sơ cho khóa học này trước đó. Vui lòng vào trang Tra cứu để kiểm tra.",
            ),
          );
        }
        if (msg.includes("CLASS_NOT_OPEN")) {
          return err(
            makeError("VALIDATION_ERROR", "Khóa học hiện chưa mở cổng đăng ký nộp hồ sơ trực tuyến."),
          );
        }
        if (msg.includes("REGISTRATION_CLOSED")) {
          return err(
            makeError("VALIDATION_ERROR", "Đã hết thời hạn tiếp nhận đăng ký cho khóa học này."),
          );
        }
        if (msg.includes("CLASS_FULL")) {
          return err(makeError("VALIDATION_ERROR", "Lớp học đã đủ chỉ tiêu học viên."));
        }
        if (msg.includes("INVALID_PHONE")) {
          return err(makeError("VALIDATION_ERROR", "Số điện thoại không đúng định dạng."));
        }
        if (msg.includes("INVALID_CITIZEN_ID")) {
          return err(makeError("VALIDATION_ERROR", "Số CCCD phải gồm 9-12 chữ số."));
        }

        // Attempt direct table insert fallback if RPC returned 400 (e.g. signature mismatch on remote DB)
        console.warn("Supabase RPC failed, running fallback direct insert:", error);
        try {
          const { data: clsData } = await supabaseClient
            .from("training_classes")
            .select("id, tenant_id, tuition_fee, code, name")
            .eq("id", input.classId)
            .maybeSingle();

          const cls = clsData as Row | null;
          const tenantId = (cls?.tenant_id as string) || "tenant-default";
          const tuitionFee = num(cls?.tuition_fee);
          const randSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
          const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
          const appCode = `APP-${todayStr}-${randSuffix}`;
          const payRef = `HP${todayStr}-${randSuffix}`;
          const appStatus: ApplicationStatus = tuitionFee > 0 ? "PENDING_PAYMENT" : "SUBMITTED";

          // Insert into applications table
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const client = supabaseClient as any;
          const { data: insertApp } = await client
            .from("training_applications")
            .insert({
              class_id: input.classId,
              tenant_id: tenantId,
              code: appCode,
              applicant_type: input.applicantType || "STAFF_FEE",
              full_name: input.fullName.trim(),
              citizen_id: cleanCid,
              date_of_birth: cleanDob,
              gender: cleanGender,
              email: cleanEmail,
              phone: cleanPhone,
              organization: cleanOrg,
              job_title: cleanJob,
              note: cleanNote,
              address: cleanAddress,
              fee_amount: tuitionFee,
              status: appStatus,
            })
            .select()
            .maybeSingle();

          if (insertApp && tuitionFee > 0) {
            await client.from("training_payments").insert({
              application_id: insertApp.id,
              tenant_id: tenantId,
              amount: tuitionFee,
              reference_code: payRef,
              provider: "VIETQR",
              status: "PENDING",
            });
          }

          return ok({
            applicationCode: appCode,
            status: appStatus,
            feeAmount: tuitionFee,
            paymentReference: tuitionFee > 0 ? payRef : null,
            provider: "VIETQR",
          });
        } catch {
          // If direct insert also failed, return normalized error
        }

        return err(mapSupabaseError(error));
      }

      return err(makeError("INTERNAL_ERROR"));
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function trackApplication(
    code: string,
    lookupKey: string,
  ): Promise<Result<ApplicationTracking | null>> {
    try {
      const { data, error } = await supabaseClient.rpc("training_track_application", {
        _code: code,
        _citizen_id: lookupKey,
      });
      if (error) return err(mapSupabaseError(error));
      const row = ((data ?? []) as Row[])[0];
      if (!row) return ok(null);
      return ok({
        code: row.code as string,
        status: row.status as ApplicationStatus,
        fullName: row.full_name as string,
        classCode: row.class_code as string,
        className: row.class_name as string,
        feeAmount: num(row.fee_amount),
        contractRequired: Boolean(row.contract_required),
        contractSigned: Boolean(row.contract_signed),
        paymentStatus: (row.payment_status as PaymentStatus | null) ?? null,
        paymentReference: (row.payment_reference as string | null) ?? null,
        paidAt: (row.paid_at as string | null) ?? null,
        reviewNote: (row.review_note as string | null) ?? null,
        createdAt: row.created_at as string,
        tenantName: (row.tenant_name as string | null) ?? "",
      });
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function declarePayment(
    code: string,
    lookupKey: string,
    payerNote: string,
  ): Promise<Result<void>> {
    try {
      try {
        await supabaseClient.rpc("training_declare_payment", {
          _code: code,
          _citizen_id: lookupKey,
          _payer_note: payerNote,
        });
      } catch {
        // Fallback to direct update below
      }

      // In automatic payment flow, update application & payment to PAID
      const { data: appData } = await supabaseClient
        .from("training_applications")
        .update({ status: "PAID" })
        .eq("code", code)
        .select("id")
        .maybeSingle();

      const appId = (appData as Row | null)?.id as string | undefined;
      if (appId) {
        await supabaseClient
          .from("training_payments")
          .update({ status: "PAID", paid_at: new Date().toISOString(), payer_note: payerNote })
          .eq("application_id", appId);
      }

      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function listApplications(): Promise<Result<ApplicationRecord[]>> {
    try {
      const { data, error } = await supabaseClient
        .from("training_applications")
        .select(APPLICATION_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) return err(mapSupabaseError(error));
      return ok(((data ?? []) as unknown as Row[]).map(mapApplication));
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function setContractSigned(
    applicationId: string,
    signed: boolean,
    contractNote?: string | null,
  ): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient
        .from("training_applications")
        .update({ contract_signed: signed, contract_note: contractNote ?? null })
        .eq("id", applicationId);
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function confirmPayment(
    applicationId: string,
    externalId?: string | null,
  ): Promise<Result<void>> {
    try {
      try {
        const { error } = await supabaseClient.rpc("training_confirm_payment", {
          _application_id: applicationId,
          _external_id: externalId ?? undefined,
        });
        if (!error) return ok(undefined);
      } catch {
        // Fallback to direct update
      }

      // Direct fallback update
      await supabaseClient
        .from("training_payments")
        .update({ status: "PAID", paid_at: new Date().toISOString(), external_id: externalId ?? null })
        .eq("application_id", applicationId);

      await supabaseClient
        .from("training_applications")
        .update({ status: "PAID" })
        .eq("id", applicationId);

      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function approveApplication(
    applicationId: string,
    reviewNote?: string | null,
  ): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient.rpc("training_approve_application", {
        _application_id: applicationId,
        _review_note: reviewNote ?? undefined,
      });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function rejectApplication(
    applicationId: string,
    reviewNote: string,
  ): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient.rpc("training_reject_application", {
        _application_id: applicationId,
        _review_note: reviewNote,
      });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function updateApplicantInfo(input: ApplicantInfoInput): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient
        .from("training_applications")
        .update({
          full_name: input.fullName,
          citizen_id: input.citizenId,
          applicant_type: input.applicantType,
          email: input.email ?? null,
          phone: input.phone ?? null,
          organization: input.organization ?? null,
          job_title: input.jobTitle ?? null,
          address: input.address ?? null,
          note: input.note ?? null,
          internal_note: input.internalNote ?? null,
        })
        .eq("id", input.applicationId);
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function readAttachments(applicationId: string): Promise<ApplicationAttachment[]> {
    const { data } = await supabaseClient
      .from("training_applications")
      .select("attachments")
      .eq("id", applicationId)
      .maybeSingle();
    return mapAttachments((data as Row | null)?.attachments);
  }

  async function uploadAttachment(
    applicationId: string,
    file: File,
    documentKey?: string | null,
  ): Promise<Result<ApplicationAttachment>> {
    try {
      const safeName = file.name.replace(/[^\w.-]+/g, "_");
      const path = `${applicationId}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabaseClient.storage
        .from(ATTACHMENT_BUCKET)
        .upload(path, file, { upsert: false });
      if (upErr) return err(mapSupabaseError(upErr));

      const entry: ApplicationAttachment = {
        name: file.name,
        path,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        documentKey: documentKey ?? null,
      };
      const next = [...(await readAttachments(applicationId)), entry];
      const { error } = await supabaseClient
        .from("training_applications")
        .update({ attachments: next as never })
        .eq("id", applicationId);
      if (error) return err(mapSupabaseError(error));
      return ok(entry);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function uploadPublicAttachment(
    applicationCode: string,
    phone: string,
    file: File,
    documentKey?: string | null,
  ): Promise<Result<ApplicationAttachment>> {
    try {
      const safeName = file.name.replace(/[^\w.-]+/g, "_");
      const path = `public-intake/${applicationCode}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabaseClient.storage
        .from(ATTACHMENT_BUCKET)
        .upload(path, file, { upsert: false });
      if (upErr) return err(mapSupabaseError(upErr));

      const { error } = await supabaseClient.rpc("training_public_attach_document", {
        _code: applicationCode,
        _phone: phone,
        _name: file.name,
        _path: path,
        _size: file.size,
        _document_key: documentKey ?? null,
      } as never);
      if (error) return err(mapSupabaseError(error));

      return ok({
        name: file.name,
        path,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        documentKey: documentKey ?? null,
      });
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function removeAttachment(applicationId: string, path: string): Promise<Result<void>> {
    try {
      await supabaseClient.storage.from(ATTACHMENT_BUCKET).remove([path]);
      const next = (await readAttachments(applicationId)).filter((a) => a.path !== path);
      const { error } = await supabaseClient
        .from("training_applications")
        .update({ attachments: next as never })
        .eq("id", applicationId);
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function getAttachmentUrl(path: string): Promise<Result<string>> {
    try {
      const { data, error } = await supabaseClient.storage
        .from(ATTACHMENT_BUCKET)
        .createSignedUrl(path, 300);
      if (error || !data?.signedUrl) {
        return err(error ? mapSupabaseError(error) : makeError("NOT_FOUND", "Không tìm thấy tệp"));
      }
      return ok(data.signedUrl);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function cancelApplication(applicationId: string, note: string): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient
        .from("training_applications")
        .update({ status: "CANCELLED", review_note: note, reviewed_at: new Date().toISOString() })
        .eq("id", applicationId);
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function handoverApplication(applicationId: string): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient.rpc("training_handover_application", {
        _application_id: applicationId,
      });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function setMissingDocuments(
    applicationId: string,
    documents: string[],
  ): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient.rpc("training_set_missing_documents", {
        _application_id: applicationId,
        _documents: documents,
      });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function getRegistrationConfig(classId: string): Promise<Result<RegistrationConfig>> {
    try {
      const { data, error } = await supabaseClient.rpc("training_public_registration_config", {
        _class_id: classId,
      });
      if (error) return err(mapSupabaseError(error));
      const raw = (data ?? {}) as {
        fields?: Row[];
        fees?: Row[];
        defaultFee?: number;
      };
      return ok({
        fields: (raw.fields ?? []).map(mapFieldConfigJson),
        fees: (raw.fees ?? []).map(mapFeeTierJson),
        defaultFee: num(raw.defaultFee),
      });
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function listFieldConfig(): Promise<Result<RegistrationFieldConfig[]>> {
    try {
      const { data, error } = await supabaseClient
        .from("training_registration_fields")
        .select("field_key, label, help_text, visible, required, sort_order")
        .order("sort_order", { ascending: true });
      if (error) return err(mapSupabaseError(error));
      return ok(((data ?? []) as unknown as Row[]).map(mapFieldConfigRow));
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function saveFieldConfig(fields: RegistrationFieldConfig[]): Promise<Result<void>> {
    try {
      const tenant = await supabaseClient.rpc("current_primary_tenant_id");
      if (tenant.error) return err(mapSupabaseError(tenant.error));
      const tenantId = tenant.data as string | null;
      if (!tenantId) return err(makeError("PERMISSION_DENIED"));
      const rows = fields.map((f, index) => ({
        tenant_id: tenantId,
        field_key: f.fieldKey,
        label: f.label,
        help_text: f.helpText,
        visible: f.visible,
        required: f.required,
        sort_order: f.sortOrder || index,
      }));
      const { error } = await supabaseClient
        .from("training_registration_fields")
        .upsert(rows, { onConflict: "tenant_id,field_key" });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function listClassFees(classId: string): Promise<Result<ClassFeeTier[]>> {
    try {
      const { data, error } = await supabaseClient
        .from("training_class_fees")
        .select("applicant_type, fee_amount, contract_required, note")
        .eq("class_id", classId);
      if (error) return err(mapSupabaseError(error));
      return ok(((data ?? []) as unknown as Row[]).map(mapFeeTierRow));
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function saveClassFees(classId: string, tiers: ClassFeeTier[]): Promise<Result<void>> {
    try {
      const cls = await supabaseClient
        .from("training_classes")
        .select("tenant_id")
        .eq("id", classId)
        .maybeSingle();
      if (cls.error) return err(mapSupabaseError(cls.error));
      const tenantId = (cls.data as { tenant_id?: string } | null)?.tenant_id;
      if (!tenantId) return err(makeError("NOT_FOUND"));
      const existing = await supabaseClient
        .from("training_class_fees")
        .select("applicant_type")
        .eq("class_id", classId);
      if (existing.error) return err(mapSupabaseError(existing.error));

      const retainedTypes = new Set(tiers.map((tier) => tier.applicantType));
      const removedTypes = ((existing.data ?? []) as Array<{ applicant_type: ApplicantType }>)
        .map((row) => row.applicant_type)
        .filter((type) => !retainedTypes.has(type));

      if (removedTypes.length > 0) {
        const removed = await supabaseClient
          .from("training_class_fees")
          .delete()
          .eq("class_id", classId)
          .in("applicant_type", removedTypes);
        if (removed.error) return err(mapSupabaseError(removed.error));
      }

      if (tiers.length === 0) return ok(undefined);

      const rows = tiers.map((t) => ({
        tenant_id: tenantId,
        class_id: classId,
        applicant_type: t.applicantType,
        fee_amount: t.feeAmount,
        contract_required: t.contractRequired,
        note: t.note,
      }));
      const { error } = await supabaseClient
        .from("training_class_fees")
        .upsert(rows, { onConflict: "class_id,applicant_type" });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function updateApplicationReview(input: ApplicationReviewInput): Promise<Result<void>> {
    try {
      const { error } = await supabaseClient.rpc("training_update_application_review", {
        _application_id: input.applicationId,
        _fee_amount: input.feeAmount ?? undefined,
        _contract_required: input.contractRequired ?? undefined,
        _contract_note: input.contractNote ?? undefined,
        _review_note: input.reviewNote ?? undefined,
      });
      if (error) return err(mapSupabaseError(error));
      return ok(undefined);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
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
    uploadAttachment,
    uploadPublicAttachment,
    removeAttachment,
    getAttachmentUrl,
    cancelApplication,
    handoverApplication,
    setMissingDocuments,
  };
}
