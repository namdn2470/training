import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { CrudListPage } from "@/features/referral/CrudListPage";
import type { Column } from "@/components/app/DataTable";
import type { FieldDef } from "@/components/app/EntityFormDialog";
import { Badge } from "@/components/ui/badge";
import { AssignLecturersDialog } from "@/features/training/AssignLecturersDialog";
import { EnrollStudentsDialog } from "@/features/training/EnrollStudentsDialog";

import { useReferenceItems } from "@/features/reference/use-reference-items";
import { useCertTemplates } from "@/features/training/use-cert-templates";
import { formatCurrencyVnd } from "@/features/registration/format";
import {
  useClasses,
  useCreateClass,
  useUpdateClass,
  useDeleteClass,
  useLecturers,
  useCourses,
  type TrainingClass,
  type ClassStatus,
  type ClassMode,
} from "@/features/training/use-training";

export const Route = createFileRoute("/_authenticated/dao-tao/lop")({
  head: () => ({
    meta: [
      { title: "Danh sách lớp đào tạo" },
      {
        name: "description",
        content:
          "Phòng đào tạo mở lớp học cụ thể: thời gian, hình thức, sĩ số và học phí.",
      },
    ],
  }),
  component: Page,
});

const STATUS_OPTS: { value: ClassStatus; label: string }[] = [
  { value: "DRAFT", label: "Nháp" },
  { value: "OPEN", label: "Mở đăng ký" },
  { value: "CLOSED", label: "Đóng đăng ký" },
  { value: "IN_PROGRESS", label: "Đang diễn ra" },
  { value: "COMPLETED", label: "Kết thúc" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const MODE_OPTS: { value: ClassMode; label: string }[] = [
  { value: "IN_PERSON", label: "Trực tiếp" },
  { value: "ONLINE", label: "Trực tuyến" },
  { value: "HYBRID", label: "Kết hợp" },
];

const statusColor: Record<ClassStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  OPEN: "bg-info/10 text-info",
  CLOSED: "bg-warning/10 text-warning",
  IN_PROGRESS: "bg-primary/10 text-primary",
  COMPLETED: "bg-success/10 text-success",
  CANCELLED: "bg-destructive/10 text-destructive",
};

/** Row shape enriched with string mirrors so the generic form dialog can edit them. */
type ClassRow = TrainingClass & {
  status: string;
  required_documents_text: string;
  public_registration_text: string;
};

function toRow(c: TrainingClass): ClassRow {
  return {
    ...c,
    required_documents_text: (c.required_documents ?? []).join("\n"),
    public_registration_text: c.public_registration ? "1" : "0",
  };
}

function parseValues(v: Record<string, string>): Partial<TrainingClass> {
  const patch: Partial<TrainingClass> = {};
  const copy = <K extends keyof TrainingClass>(key: K, value: TrainingClass[K]) => {
    patch[key] = value;
  };
  if (v.code !== undefined) copy("code", v.code);
  if (v.name !== undefined) copy("name", v.name);
  if (v.description !== undefined) copy("description", v.description || null);
  if (v.specialty_code !== undefined) copy("specialty_code", v.specialty_code || null);
  if (v.mode !== undefined) copy("mode", (v.mode || "IN_PERSON") as ClassMode);
  if (v.status !== undefined) copy("status", (v.status || "DRAFT") as ClassStatus);
  if (v.start_date !== undefined) copy("start_date", v.start_date || null);
  if (v.end_date !== undefined) copy("end_date", v.end_date || null);
  if (v.registration_deadline !== undefined)
    copy("registration_deadline", v.registration_deadline || null);
  if (v.total_sessions !== undefined) copy("total_sessions", Number(v.total_sessions || 0));
  if (v.total_hours !== undefined) copy("total_hours", Number(v.total_hours || 0));
  if (v.quota !== undefined) copy("quota", Number(v.quota || 0));
  if (v.min_quota !== undefined) copy("min_quota", Number(v.min_quota || 0));
  if (v.tuition_fee !== undefined) copy("tuition_fee", Number(v.tuition_fee || 0));
  if (v.location !== undefined) copy("location", v.location || null);
  if (v.schedule_note !== undefined) copy("schedule_note", v.schedule_note || null);
  if (v.lead_lecturer_id !== undefined) copy("lead_lecturer_id", v.lead_lecturer_id || null);
  if (v.contract_template_id !== undefined)
    copy("contract_template_id", v.contract_template_id || null);
  if (v.certificate_template_id !== undefined)
    copy("certificate_template_id", v.certificate_template_id || null);
  if (v.public_registration_text !== undefined)
    copy("public_registration", v.public_registration_text === "1");
  if (v.required_documents_text !== undefined) {
    copy(
      "required_documents",
      v.required_documents_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    );
  }
  return patch;
}

/** Kiểm tra logic ngày: kết thúc ≥ khai giảng; hạn đăng ký ≤ khai giảng; sĩ số tối thiểu ≤ tối đa. */
function validateClassDates(v: Record<string, string>) {
  // Ném lỗi — CrudListPage/EntityFormDialog sẽ bắt và hiển thị toast.
  const fail = (msg: string): never => {
    throw new Error(msg);
  };
  if (v.start_date && v.end_date && v.end_date < v.start_date) {
    fail("Ngày kết thúc phải sau hoặc bằng ngày khai giảng.");
  }
  if (v.start_date && v.registration_deadline && v.registration_deadline > v.start_date) {
    fail("Hạn chót đăng ký phải trước hoặc bằng ngày khai giảng.");
  }
  const minQ = Number(v.min_quota || 0);
  const maxQ = Number(v.quota || 0);
  if (minQ > 0 && maxQ > 0 && minQ > maxQ) {
    fail("Sĩ số tối thiểu không được lớn hơn sĩ số tối đa.");
  }
}

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const list = useClasses(tenantId);
  const createM = useCreateClass(tenantId);
  const updateM = useUpdateClass(tenantId);
  const deleteM = useDeleteClass(tenantId);
  const lecturers = useLecturers(tenantId);
  const courses = useCourses(tenantId);
  const templates = useCertTemplates(tenantId);
  const specialties = useReferenceItems("specialty");
  const checklistCatalog = useReferenceItems("documentChecklist");

  const courseMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of courses.data ?? []) m.set(c.id, `${c.code} · ${c.name}`);
    return m;
  }, [courses.data]);

  const rows = useMemo(() => (list.data ?? []).map(toRow), [list.data]);

  const specialtyOptions = useMemo(
    () => [
      { value: "", label: "— Không chọn —" },
      ...(specialties.data ?? []).map((i) => ({ value: i.code, label: i.name })),
    ],
    [specialties.data],
  );
  const lecturerOptions = useMemo(
    () => [
      { value: "", label: "— Chưa phân công —" },
      ...(lecturers.data ?? []).map((l) => ({ value: l.id, label: `${l.code} · ${l.full_name}` })),
    ],
    [lecturers.data],
  );
  const templateOptions = useMemo(
    () => [
      { value: "", label: "— Dùng mẫu mặc định —" },
      ...(templates.data ?? []).map((tpl) => ({ value: tpl.id, label: tpl.name })),
    ],
    [templates.data],
  );

  const checklistHint = (checklistCatalog.data ?? []).map((i) => i.name).join(" · ");

  const cols: Column<ClassRow>[] = [
    {
      key: "code",
      header: t("table.code"),
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "course",
      header: "Khóa đào tạo",
      cell: (r) =>
        r.course_id ? (
          <span className="text-xs text-muted-foreground">
            {courseMap.get(r.course_id) ?? r.course_id}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">— Chưa gán khóa —</span>
        ),
    },
    {
      key: "name",
      header: t("table.name"),
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-medium">{r.name}</div>
          {r.specialty_code && (
            <div className="text-xs text-muted-foreground">
              {specialtyOptions.find((o) => o.value === r.specialty_code)?.label ??
                r.specialty_code}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "mode",
      header: "Hình thức",
      cell: (r) => (
        <Badge variant="secondary">
          {MODE_OPTS.find((o) => o.value === r.mode)?.label ?? r.mode}
        </Badge>
      ),
    },
    {
      key: "date",
      header: t("table.date"),
      cell: (r) => (
        <div className="text-xs">
          <div>
            {r.start_date ?? "—"} → {r.end_date ?? "—"}
          </div>
          <div className="text-muted-foreground">
            Hạn ĐK: {r.registration_deadline ?? "không giới hạn"}
          </div>
        </div>
      ),
    },
    {
      key: "quota",
      header: "Sĩ số",
      cell: (r) => (
        <span className="tabular-nums text-xs">
          {r.min_quota > 0 ? `${r.min_quota}–` : ""}
          {r.quota}
        </span>
      ),
    },
    {
      key: "tuition_fee",
      header: "Học phí gốc",
      cell: (r) => <span className="tabular-nums text-xs">{formatCurrencyVnd(r.tuition_fee)}</span>,
    },
    {
      key: "status",
      header: t("table.status"),
      cell: (r) => (
        <div className="space-y-1">
          <Badge className={statusColor[r.status as ClassStatus]}>
            {STATUS_OPTS.find((s) => s.value === r.status)?.label ?? r.status}
          </Badge>
          {r.public_registration && (
            <div className="text-[11px] text-muted-foreground">Cổng đăng ký công khai</div>
          )}
        </div>
      ),
    },
  ];

  const fields: FieldDef[] = [
    { name: "sec_general", label: "Thông tin chung", type: "section" },
    { name: "code", label: t("form.fields.code"), required: true, colSpan: 1, placeholder: "DT250701" },
    { name: "name", label: t("form.fields.name"), required: true, colSpan: 1 },
    { name: "specialty_code", label: "Chuyên ngành đào tạo", type: "select", colSpan: 1, options: specialtyOptions },
    { name: "status", label: "Trạng thái lớp", type: "select", colSpan: 1, defaultValue: "DRAFT", options: STATUS_OPTS },
    { name: "sec_time", label: "Thời gian đào tạo", type: "section" },
    { name: "start_date", label: "Ngày khai giảng", type: "date", colSpan: 1 },
    { name: "end_date", label: "Ngày kết thúc", type: "date", colSpan: 1 },
    { name: "total_sessions", label: "Số buổi", type: "number", colSpan: 1, defaultValue: 0 },
    { name: "total_hours", label: "Tổng giờ", type: "number", colSpan: 1, defaultValue: 0 },
    {
      name: "schedule_note",
      label: "Lịch học (VD: Thứ 2-4-6, 18:00–21:00)",
      type: "textarea",
      colSpan: 2,
    },
    { name: "sec_fee", label: "Học phí & sĩ số", type: "section" },
    { name: "mode", label: "Hình thức đào tạo", type: "select", colSpan: 1, defaultValue: "IN_PERSON", options: MODE_OPTS },
    { name: "tuition_fee", label: "Học phí gốc (VNĐ)", type: "number", colSpan: 1, defaultValue: 0 },
    { name: "min_quota", label: "Sĩ số tối thiểu", type: "number", colSpan: 1, defaultValue: 0 },
    { name: "quota", label: "Sĩ số tối đa", type: "number", colSpan: 1, defaultValue: 0 },
    { name: "sec_registration", label: "Thời gian mở lớp / đăng ký", type: "section" },
    { name: "registration_deadline", label: "Hạn chót đăng ký", type: "date", colSpan: 1 },
    {
      name: "public_registration_text",
      label: "Cho phép đăng ký công khai",
      type: "select",
      colSpan: 1,
      defaultValue: "0",
      options: [
        { value: "0", label: "Không (chỉ nội bộ)" },
        { value: "1", label: "Có (hiện trên cổng đăng ký)" },
      ],
    },
    { name: "sec_other", label: "Giảng viên & tài liệu", type: "section" },
    { name: "lead_lecturer_id", label: "Giảng viên phụ trách", type: "select", colSpan: 1, options: lecturerOptions },
    { name: "location", label: "Địa điểm", colSpan: 1 },
    { name: "certificate_template_id", label: "Mẫu giấy chứng nhận", type: "select", colSpan: 1, options: templateOptions },
    { name: "contract_template_id", label: "Mẫu hợp đồng đào tạo", type: "select", colSpan: 1, options: templateOptions },
    {
      name: "required_documents_text",
      label: "Checklist giấy tờ theo lớp (mỗi dòng 1 giấy tờ)",
      type: "textarea",
      colSpan: 2,
      placeholder: checklistHint || "Đơn đăng ký\nBản sao CCCD\nBằng tốt nghiệp",
    },
    { name: "description", label: "Mô tả", type: "textarea", colSpan: 2 },
  ];

  return (
    <CrudListPage<ClassRow>
      title={t("nav.classes")}
      crumbs={[{ label: t("nav.training") }, { label: t("nav.classes") }]}
      columns={cols}
      rows={rows}
      isLoading={list.isLoading}
      searchKeys={["code", "name", "location", "specialty_code"]}
      statusOptions={STATUS_OPTS}
      tenantId={tenantId}
      addFields={fields}
      onCreate={async (v) => {
        validateClassDates(v);
        await createM.mutateAsync(parseValues(v));
      }}
      onUpdate={async (id, v) => {
        validateClassDates(v);
        await updateM.mutateAsync({ id, values: parseValues(v) });
      }}
      onDelete={async (id) => {
        await deleteM.mutateAsync(id);
      }}
      rowExtraActions={(r) => (
        <>
          <EnrollStudentsDialog
            tenantId={tenantId}
            classId={r.id}
            className={r.name}
            quota={r.quota}
            classStatus={r.status}
          />
          <AssignLecturersDialog tenantId={tenantId} classId={r.id} className={r.name} />
        </>
      )}
    />
  );
}
