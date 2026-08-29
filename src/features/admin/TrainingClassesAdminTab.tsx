import { useMemo, useState } from "react";
import { CalendarRange, GraduationCap, Plus, ChevronRight, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { EditButton, DeleteButton } from "@/components/app/RowActions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { formatCurrencyVnd } from "@/features/registration/format";
import { getRepositories } from "@/data/repository-provider";
import {
  useClasses,
  useCreateClass,
  useUpdateClass,
  useDeleteClass,
  useCourses,
  useCreateCourse,
  useUpdateCourse,
  useDeleteCourse,
  type TrainingClass,
  type TrainingCourse,
  type ClassStatus,
  type ClassMode,
} from "@/features/training/use-training";
import {
  FeePolicyConfigDialog,
  useFeePolicyTiers,
  type FeePolicyTier,
} from "./FeePolicyConfigDialog";

export const SAMPLE_COURSES_DATA = [
  {
    code: "K-BS-2026",
    name: "Khóa đào tạo Bác sĩ chuyên khoa & Lâm sàng",
    status: "OPEN" as const,
    start_date: "2026-09-01",
    end_date: "2027-05-31",
    description: "Chương trình đào tạo Bác sĩ chuyên khoa thực hành lâm sàng (Đơn giá chuẩn: 3.000.000 đ/tháng).",
    classes: [
      {
        code: "BS-NHIETDOI-09T",
        name: "Bác sĩ thực hành chuyên khoa Bệnh Nhiệt đới (09 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-05-31",
        registration_deadline: "2026-08-30",
        total_sessions: 108,
        total_hours: 324,
        min_quota: 10,
        quota: 25,
        tuition_fee: 27000000, // 3.000.000 x 9
        location: "Khoa Bệnh Nhiệt đới & Lâm sàng chuyên sâu",
        schedule_note: "Thực hành toàn thời gian các ngày trong tuần",
        public_registration: true,
      },
      {
        code: "BS-SABUNG-06T",
        name: "Siêu âm bụng tổng quát thực hành cho Bác sĩ (06 tháng)",
        status: "OPEN" as const,
        mode: "HYBRID" as const,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        registration_deadline: "2026-08-30",
        total_sessions: 80,
        total_hours: 240,
        min_quota: 10,
        quota: 25,
        tuition_fee: 18000000, // 3.000.000 x 6
        location: "Khoa Chẩn đoán hình ảnh & Trung tâm mô phỏng",
        schedule_note: "Lý thuyết Online (Thứ 3, 5) & Thực hành Trực tiếp (Chủ nhật)",
        public_registration: true,
      },
      {
        code: "BS-NOISOIKHOP-03T",
        name: "Phẫu thuật nội soi khớp cơ bản cho Bác sĩ (03 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2026-11-30",
        registration_deadline: "2026-08-30",
        total_sessions: 36,
        total_hours: 108,
        min_quota: 8,
        quota: 20,
        tuition_fee: 9000000, // 3.000.000 x 3
        location: "Phòng mổ Thực nghiệm Chấn thương Chỉnh hình",
        schedule_note: "Thứ 6 & Thứ 7 hàng tuần (08:00 - 17:00)",
        public_registration: true,
      },
    ],
  },
  {
    code: "K-DD-2026",
    name: "Khóa đào tạo Điều dưỡng, Y sĩ & Kỹ thuật viên",
    status: "OPEN" as const,
    start_date: "2026-09-01",
    end_date: "2027-05-31",
    description: "Chương trình đào tạo kỹ thuật chuyên khoa cho Điều dưỡng, Y sĩ, KTV (Đơn giá chuẩn: 2.000.000 đ/tháng).",
    classes: [
      {
        code: "DD-GMHS-06T",
        name: "Kỹ thuật Gây mê hồi sức chuyên khoa Điều dưỡng (06 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        registration_deadline: "2026-08-30",
        total_sessions: 72,
        total_hours: 216,
        min_quota: 15,
        quota: 30,
        tuition_fee: 12000000, // 2.000.000 x 6
        location: "Khoa Phẫu thuật - Gây mê hồi sức",
        schedule_note: "Các ngày trong tuần theo ca kíp bệnh viện",
        public_registration: true,
      },
      {
        code: "DD-GMHS-09T",
        name: "Gây mê hồi sức chuyên sâu cho Điều dưỡng đa khoa (09 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-05-31",
        registration_deadline: "2026-08-30",
        total_sessions: 108,
        total_hours: 324,
        min_quota: 10,
        quota: 20,
        tuition_fee: 18000000, // 2.000.000 x 9
        location: "Trung tâm Gây mê Hồi sức & Cấp cứu",
        schedule_note: "Thực hành luân phiên các chuyên khoa ngoại",
        public_registration: true,
      },
      {
        code: "DD-BOBOT-03T",
        name: "Kỹ thuật bó bột & Bất động gãy xương cho Điều dưỡng (03 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2026-11-30",
        registration_deadline: "2026-08-30",
        total_sessions: 36,
        total_hours: 108,
        min_quota: 15,
        quota: 35,
        tuition_fee: 6000000, // 2.000.000 x 3
        location: "Phòng Bột - Khoa Khám bệnh & Cấp cứu",
        schedule_note: "Tối Thứ 2, 4, 6 (18:00 - 20:30)",
        public_registration: true,
      },
      {
        code: "DD-RESIN-01T",
        name: "Kỹ thuật lọc máu hấp phụ bằng quả lọc Resin (01 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2026-09-30",
        registration_deadline: "2026-08-25",
        total_sessions: 12,
        total_hours: 36,
        min_quota: 10,
        quota: 20,
        tuition_fee: 2000000, // 2.000.000 x 1
        location: "Khoa Thận nhân tạo & Lọc máu",
        schedule_note: "Thứ 7 & Chủ nhật (08:00 - 16:30)",
        public_registration: true,
      },
    ],
  },
  {
    code: "K-TH-2026",
    name: "Khóa đào tạo Thực hành lâm sàng & Can thiệp đa chuyên khoa",
    status: "OPEN" as const,
    start_date: "2026-09-01",
    end_date: "2027-08-31",
    description: "Chương trình thực hành lâm sàng cấp chứng chỉ (Bác sĩ 3tr/tháng - Điều dưỡng 2tr/tháng).",
    classes: [
      {
        code: "BS-TIMMACH-12T",
        name: "Can thiệp tim mạch & Hồi sức tim mạch cơ bản (12 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-08-31",
        registration_deadline: "2026-08-30",
        total_sessions: 144,
        total_hours: 432,
        min_quota: 5,
        quota: 15,
        tuition_fee: 36000000, // 3.000.000 x 12
        location: "Phòng Can thiệp Tim mạch (Cathlab) & Hồi sức Tim mạch",
        schedule_note: "Trực ca và can thiệp thực tế tại phòng Cathlab",
        public_registration: true,
      },
      {
        code: "BS-NGOAITQ-06T",
        name: "Bác sĩ thực hành chuyên khoa Ngoại Tổng quát (06 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        registration_deadline: "2026-08-30",
        total_sessions: 80,
        total_hours: 240,
        min_quota: 8,
        quota: 20,
        tuition_fee: 18000000, // 3.000.000 x 6
        location: "Khoa Ngoại Tổng quát & Nhà mổ",
        schedule_note: "Thực hành phụ mổ và chăm sóc hậu phẫu",
        public_registration: true,
      },
      {
        code: "DD-PHCN-06T",
        name: "Kỹ thuật vật lý trị liệu & Phục hồi chức năng (06 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        registration_deadline: "2026-08-30",
        total_sessions: 72,
        total_hours: 216,
        min_quota: 15,
        quota: 30,
        tuition_fee: 12000000, // 2.000.000 x 6
        location: "Khoa Phục hồi chức năng & Y học cổ truyền",
        schedule_note: "Thực hành kỹ thuật kéo giãn, điện trị liệu và vận động",
        public_registration: true,
      },
    ],
  },
];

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

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  OPEN: "bg-info/10 text-info",
  CLOSED: "bg-warning/10 text-warning",
  IN_PROGRESS: "bg-primary/10 text-primary",
  COMPLETED: "bg-success/10 text-success",
  CANCELLED: "bg-destructive/10 text-destructive",
};

const statusLabel = (s: string) => STATUS_OPTS.find((o) => o.value === s)?.label ?? s;

/* ---------------- Khoá đào tạo ---------------- */

const COURSE_FIELDS: FieldDef[] = [
  { name: "sec_general", label: "Thông tin khoá đào tạo", type: "section" },
  { name: "code", label: "Mã khoá", required: true, colSpan: 1, placeholder: "K2026-01" },
  { name: "name", label: "Tên khoá đào tạo", required: true, colSpan: 1 },
  {
    name: "status",
    label: "Trạng thái",
    type: "select",
    colSpan: 1,
    defaultValue: "DRAFT",
    options: STATUS_OPTS,
  },
  { name: "sec_time", label: "Thời gian đào tạo của khoá", type: "section" },
  { name: "start_date", label: "Từ ngày", type: "date", colSpan: 1 },
  { name: "end_date", label: "Đến ngày", type: "date", colSpan: 1 },
  { name: "description", label: "Mô tả", type: "textarea", colSpan: 2 },
];

function courseToValues(c: TrainingCourse): Record<string, string> {
  return {
    code: c.code ?? "",
    name: c.name ?? "",
    status: c.status ?? "DRAFT",
    start_date: c.start_date ?? "",
    end_date: c.end_date ?? "",
    description: c.description ?? "",
  };
}

function parseCourse(v: Record<string, string>): Partial<TrainingCourse> {
  if (v.start_date && v.end_date && v.end_date < v.start_date)
    throw new Error("Ngày kết thúc khoá phải sau hoặc bằng ngày bắt đầu.");
  return {
    code: v.code,
    name: v.name,
    status: (v.status || "DRAFT") as ClassStatus,
    start_date: v.start_date || null,
    end_date: v.end_date || null,
    description: v.description || null,
  };
}

/* ---------------- Lớp trong khoá ---------------- */

function classToValues(c: TrainingClass): Record<string, string> {
  return {
    course_id: c.course_id ?? "",
    code: c.code ?? "",
    name: c.name ?? "",
    status: c.status ?? "DRAFT",
    mode: c.mode ?? "IN_PERSON",
    start_date: c.start_date ?? "",
    end_date: c.end_date ?? "",
    registration_deadline: c.registration_deadline ?? "",
    total_sessions: String(c.total_sessions ?? 0),
    total_hours: String(c.total_hours ?? 0),
    min_quota: String(c.min_quota ?? 0),
    quota: String(c.quota ?? 0),
    tuition_fee: String(c.tuition_fee ?? 0),
    schedule_note: c.schedule_note ?? "",
    location: c.location ?? "",
  };
}

function parseClass(v: Record<string, string>, fallbackCourseId: string): Partial<TrainingClass> {
  if (v.start_date && v.end_date && v.end_date < v.start_date)
    throw new Error("Ngày kết thúc phải sau hoặc bằng ngày khai giảng.");
  if (v.start_date && v.registration_deadline && v.registration_deadline > v.start_date)
    throw new Error("Hạn chót đăng ký phải trước hoặc bằng ngày khai giảng.");
  const minQ = Number(v.min_quota || 0);
  const maxQ = Number(v.quota || 0);
  if (minQ > 0 && maxQ > 0 && minQ > maxQ)
    throw new Error("Sĩ số tối thiểu không được lớn hơn sĩ số tối đa.");
  return {
    course_id: v.course_id || fallbackCourseId || null,
    code: v.code,
    name: v.name,
    status: (v.status || "DRAFT") as ClassStatus,
    mode: (v.mode || "IN_PERSON") as ClassMode,
    start_date: v.start_date || null,
    end_date: v.end_date || null,
    registration_deadline: v.registration_deadline || null,
    total_sessions: Number(v.total_sessions || 0),
    total_hours: Number(v.total_hours || 0),
    min_quota: Number(v.min_quota || 0),
    quota: Number(v.quota || 0),
    tuition_fee: Number(v.tuition_fee || 0),
    schedule_note: v.schedule_note || null,
    location: v.location || null,
  };
}

function classFields(courses: TrainingCourse[], currentCourseId?: string | null): FieldDef[] {
  return [
  { name: "sec_general", label: "Thông tin lớp", type: "section" },
  {
    name: "course_id",
    label: "Thuộc khoá đào tạo",
    type: "select",
    colSpan: 2,
    required: true,
    defaultValue: currentCourseId ?? "",
    options: [
      { value: "", label: "— Chọn khoá đào tạo —" },
      ...courses.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` })),
    ],
  },
  { name: "code", label: "Mã lớp", required: true, colSpan: 1, placeholder: "DT250701" },
  { name: "name", label: "Tên lớp", required: true, colSpan: 1 },
  {
    name: "status",
    label: "Trạng thái",
    type: "select",
    colSpan: 1,
    defaultValue: "DRAFT",
    options: STATUS_OPTS,
  },
  {
    name: "mode",
    label: "Hình thức đào tạo",
    type: "select",
    colSpan: 1,
    defaultValue: "IN_PERSON",
    options: MODE_OPTS,
  },
  { name: "sec_time", label: "Thời gian đào tạo", type: "section" },
  { name: "start_date", label: "Ngày khai giảng", type: "date", colSpan: 1 },
  { name: "end_date", label: "Ngày kết thúc", type: "date", colSpan: 1 },
  { name: "total_sessions", label: "Số buổi học", type: "number", colSpan: 1, defaultValue: 0 },
  { name: "total_hours", label: "Tổng số giờ", type: "number", colSpan: 1, defaultValue: 0 },
  {
    name: "schedule_note",
    label: "Lịch học (VD: Thứ 2-4-6, 18:00–21:00)",
    type: "textarea",
    colSpan: 2,
  },
  { name: "sec_fee", label: "Học phí & sĩ số", type: "section" },
  { name: "tuition_fee", label: "Học phí (VNĐ)", type: "number", colSpan: 1, defaultValue: 0 },
  { name: "location", label: "Địa điểm", colSpan: 1 },
  { name: "min_quota", label: "Sĩ số tối thiểu", type: "number", colSpan: 1, defaultValue: 0 },
  { name: "quota", label: "Sĩ số tối đa", type: "number", colSpan: 1, defaultValue: 0 },
  { name: "sec_reg", label: "Thời gian mở đăng ký", type: "section" },
  { name: "registration_deadline", label: "Hạn chót đăng ký", type: "date", colSpan: 1 },
  ];
}

export function TrainingClassesAdminTab() {
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const courseList = useCourses(tenantId);
  const createCourse = useCreateCourse(tenantId);
  const updateCourse = useUpdateCourse(tenantId);
  const deleteCourse = useDeleteCourse(tenantId);

  const classList = useClasses(tenantId);
  const createClass = useCreateClass(tenantId);
  const updateClass = useUpdateClass(tenantId);
  const deleteClass = useDeleteClass(tenantId);

  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openCourse, setOpenCourse] = useState(false);
  const [editingCourse, setEditingCourse] = useState<TrainingCourse | null>(null);
  const [openClass, setOpenClass] = useState(false);
  const [editingClass, setEditingClass] = useState<TrainingClass | null>(null);

  const classesByCourse = useMemo(() => {
    const map = new Map<string, TrainingClass[]>();
    for (const c of classList.data ?? []) {
      const key = c.course_id ?? "";
      const arr = map.get(key) ?? [];
      arr.push(c);
      map.set(key, arr);
    }
    return map;
  }, [classList.data]);

  const courses = useMemo(() => {
    const term = q.trim().toLowerCase();
    const all = courseList.data ?? [];
    if (!term) return all;
    return all.filter((c) => [c.code, c.name].some((f) => (f ?? "").toLowerCase().includes(term)));
  }, [courseList.data, q]);

  const selected = (courseList.data ?? []).find((c) => c.id === selectedId) ?? null;
  const selectedClasses = selectedId ? (classesByCourse.get(selectedId) ?? []) : [];

  const courseCols: Column<TrainingCourse>[] = [
    {
      key: "code",
      header: "Mã khoá",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "name",
      header: "Tên khoá đào tạo",
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-medium">{r.name}</div>
          {r.description && (
            <div className="truncate text-xs text-muted-foreground">{r.description}</div>
          )}
        </div>
      ),
    },
    {
      key: "period",
      header: "Thời gian đào tạo",
      cell: (r) => (
        <span className="text-xs">
          {r.start_date ?? "—"} → {r.end_date ?? "—"}
        </span>
      ),
    },
    {
      key: "classes",
      header: "Số lớp",
      cell: (r) => (
        <span className="tabular-nums text-xs font-medium">
          {(classesByCourse.get(r.id) ?? []).length} lớp
        </span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => <Badge className={statusColor[r.status] ?? ""}>{statusLabel(r.status)}</Badge>,
    },
    {
      key: "actions",
      header: "",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" className="gap-1" onClick={() => setSelectedId(r.id)}>
            Lớp <ChevronRight className="size-3.5" />
          </Button>
          <EditButton onClick={() => setEditingCourse(r)} />
          <DeleteButton
            onConfirm={async () => {
              await deleteCourse.mutateAsync(r.id);
              if (selectedId === r.id) setSelectedId(null);
              toast.success("Đã xoá khoá đào tạo");
            }}
          />
        </div>
      ),
    },
  ];

  const classCols: Column<TrainingClass>[] = [
    {
      key: "code",
      header: "Mã lớp",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "name",
      header: "Tên lớp",
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-muted-foreground">
            {MODE_OPTS.find((m) => m.value === r.mode)?.label ?? r.mode}
            {r.location ? ` · ${r.location}` : ""}
          </div>
        </div>
      ),
    },
    {
      key: "duration",
      header: "Thời gian đào tạo",
      cell: (r) => (
        <div className="text-xs">
          <div>
            {r.start_date ?? "—"} → {r.end_date ?? "—"}
          </div>
          <div className="text-muted-foreground">
            {r.total_sessions || 0} buổi · {r.total_hours || 0} giờ
          </div>
          {r.schedule_note && <div className="text-muted-foreground">{r.schedule_note}</div>}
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
      header: "Học phí",
      cell: (r) => <span className="tabular-nums text-xs">{formatCurrencyVnd(r.tuition_fee)}</span>,
    },
    {
      key: "registration_deadline",
      header: "Hạn đăng ký",
      cell: (r) => <span className="text-xs">{r.registration_deadline ?? "không giới hạn"}</span>,
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => <Badge className={statusColor[r.status] ?? ""}>{statusLabel(r.status)}</Badge>,
    },
    {
      key: "actions",
      header: "",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <EditButton onClick={() => setEditingClass(r)} />
          <DeleteButton
            onConfirm={async () => {
              await deleteClass.mutateAsync(r.id);
              toast.success("Đã xoá lớp học");
            }}
          />
        </div>
      ),
    },
  ];

  const { tiers } = useFeePolicyTiers();
  const unassigned = classesByCourse.get("") ?? [];

  return (
    <div className="space-y-4">
      {/* Banner cấu hình biểu phí quy chuẩn */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 pb-2.5">
          <div className="flex items-center gap-2">
            <GraduationCap className="size-4 text-primary" />
            <span className="font-bold uppercase tracking-wider text-primary text-xs">
              Định mức biểu phí học phí theo đối tượng ({tiers.length} nhóm cấu hình)
            </span>
          </div>
          <FeePolicyConfigDialog
            trigger={
              <Button size="sm" className="h-8 gap-1.5 text-xs bg-primary text-primary-foreground font-semibold shadow-xs hover:bg-primary/90">
                <Settings2 className="size-3.5" />
                Quản lý biểu phí đào tạo
              </Button>
            }
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
          {tiers.map((t) => {
            const colorClass =
              t.color === "emerald"
                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                : t.color === "amber"
                  ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                  : t.color === "purple"
                    ? "bg-purple-500/10 text-purple-600 border-purple-500/30"
                    : t.color === "rose"
                      ? "bg-rose-500/10 text-rose-600 border-rose-500/30"
                      : t.color === "indigo"
                        ? "bg-indigo-500/10 text-indigo-600 border-indigo-500/30"
                        : "bg-blue-500/10 text-blue-600 border-blue-500/30";

            return (
              <div key={t.id} className="space-y-1 rounded-lg border border-border/60 bg-card/60 p-2.5">
                <div className="font-semibold text-foreground flex items-center justify-between gap-1.5">
                  <Badge variant="outline" className={`${colorClass} font-semibold text-[11px]`}>
                    {t.name}
                  </Badge>
                  <span className="text-[11px] font-bold text-primary">
                    {formatCurrencyVnd(t.ratePerMonth)} / tháng
                  </span>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed pt-0.5">
                  {t.durations.map((d, i) => (
                    <span key={d}>
                      {i > 0 && " · "}
                      {d < 10 ? `0${d}` : d} tháng:{" "}
                      <strong className="text-foreground">
                        {formatCurrencyVnd(t.ratePerMonth * d)}
                      </strong>
                    </span>
                  ))}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <GraduationCap className="size-4" />
            Cấu hình theo khoá đào tạo: thời gian khoá (từ ngày – đến ngày) và các lớp thuộc khoá.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm mã khoá, tên khoá…"
              className="sm:w-60"
            />
            <Button onClick={() => setOpenCourse(true)} className="shrink-0 gap-2">
              <Plus className="size-4" /> Thêm khoá
            </Button>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={courseCols}
        rows={courses}
        empty={courseList.isLoading ? "Đang tải…" : "Chưa có khoá đào tạo nào"}
      />

      {selected && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm">
                <CalendarRange className="size-4 text-muted-foreground" />
                <span className="font-medium">
                  Lớp thuộc khoá {selected.code} — {selected.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({selected.start_date ?? "—"} → {selected.end_date ?? "—"})
                </span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
                  Đóng
                </Button>
                <Button size="sm" className="gap-2" onClick={() => setOpenClass(true)}>
                  <Plus className="size-4" /> Thêm lớp
                </Button>
              </div>
            </div>
            <DataTable
              columns={classCols}
              rows={selectedClasses}
              empty={classList.isLoading ? "Đang tải…" : "Khoá này chưa có lớp nào"}
            />
          </CardContent>
        </Card>
      )}

      {unassigned.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="text-sm font-medium">Lớp chưa gán khoá ({unassigned.length})</div>
            <DataTable columns={classCols} rows={unassigned} empty="—" />
          </CardContent>
        </Card>
      )}

      <EntityFormDialog
        open={openCourse}
        onOpenChange={setOpenCourse}
        title="Thêm khoá đào tạo"
        hideTrigger
        fields={COURSE_FIELDS}
        onSubmit={async (v) => {
          await createCourse.mutateAsync(parseCourse(v));
          toast.success("Đã tạo khoá đào tạo");
        }}
      />

      <EntityFormDialog
        open={editingCourse !== null}
        onOpenChange={(o) => !o && setEditingCourse(null)}
        title="Cấu hình khoá đào tạo"
        hideTrigger
        fields={COURSE_FIELDS}
        initialValues={editingCourse ? courseToValues(editingCourse) : undefined}
        onSubmit={async (v) => {
          if (!editingCourse) return;
          await updateCourse.mutateAsync({ id: editingCourse.id, values: parseCourse(v) });
          toast.success("Đã cập nhật khoá đào tạo");
          setEditingCourse(null);
        }}
      />

      <EntityFormDialog
        open={openClass}
        onOpenChange={setOpenClass}
        title={`Thêm lớp vào khoá ${selected?.code ?? ""}`}
        hideTrigger
        fields={classFields(courseList.data ?? [], selectedId)}
        onSubmit={async (v) => {
          if (!selectedId) return;
          await createClass.mutateAsync(parseClass(v, selectedId));
          toast.success("Đã tạo lớp học");
        }}
      />

      <EntityFormDialog
        open={editingClass !== null}
        onOpenChange={(o) => !o && setEditingClass(null)}
        title="Cấu hình lớp trong khoá"
        hideTrigger
        fields={classFields(courseList.data ?? [], editingClass?.course_id)}
        initialValues={editingClass ? classToValues(editingClass) : undefined}
        onSubmit={async (v) => {
          if (!editingClass) return;
          await updateClass.mutateAsync({
            id: editingClass.id,
            values: parseClass(v, editingClass.course_id ?? selectedId ?? ""),
          });
          toast.success("Đã cập nhật lớp học");
          setEditingClass(null);
        }}
      />
    </div>
  );
}

export default TrainingClassesAdminTab;
