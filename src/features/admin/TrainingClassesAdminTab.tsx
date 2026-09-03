import { useMemo, useState } from "react";
import {
  CalendarRange,
  GraduationCap,
  Plus,
  ChevronRight,
  ChevronDown,
  Settings2,
  FolderOpen,
  Layers,
  BookOpen,
  Sparkles,
  Users,
  Coins,
  MapPin,
  Calendar,
  Clock,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { EditButton, DeleteButton } from "@/components/app/RowActions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { formatCurrencyVnd } from "@/features/registration/format";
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
        tuition_fee: 27000000,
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
        tuition_fee: 18000000,
        location: "Khoa Chẩn đoán hình ảnh & Trung tâm mô phỏng",
        schedule_note: "Lý thuyết Online & Thực hành Trực tiếp",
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
        tuition_fee: 9000000,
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
        tuition_fee: 12000000,
        location: "Khoa Phẫu thuật - Gây mê hồi sức",
        schedule_note: "Các ngày trong tuần theo ca kíp bệnh viện",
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
        tuition_fee: 6000000,
        location: "Phòng Bột - Khoa Khám bệnh & Cấp cứu",
        schedule_note: "Tối Thứ 2, 4, 6 (18:00 - 20:30)",
        public_registration: true,
      },
    ],
  },
  {
    code: "K-SV-2026",
    name: "Khóa thực tập Sinh viên Y Dược & Học viên nội trú",
    status: "OPEN" as const,
    start_date: "2026-09-01",
    end_date: "2027-02-28",
    description: "Chương trình thực tập lâm sàng tốt nghiệp và định hướng chuyên khoa (Đơn giá chuẩn: 1.500.000 đ/tháng).",
    classes: [
      {
        code: "SV-NOIKHOA-06T",
        name: "Thực hành Lâm sàng Nội khoa toàn diện (06 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        registration_deadline: "2026-08-30",
        total_sessions: 80,
        total_hours: 240,
        min_quota: 20,
        quota: 50,
        tuition_fee: 9000000,
        location: "Khối Nội Tim mạch, Hô hấp, Tiêu hóa",
        schedule_note: "Luân phiên theo các khoa phòng nội",
        public_registration: true,
      },
    ],
  },
  {
    code: "K-1816-2026",
    name: "Khóa đào tạo Chuyên sâu & Chuyển giao gói kỹ thuật (Đề án 1816)",
    status: "OPEN" as const,
    start_date: "2026-10-01",
    end_date: "2027-06-30",
    description: "Chương trình chỉ đạo tuyến và chuyển giao gói kỹ thuật cao (Đơn giá chuẩn: 5.000.000 đ/tháng).",
    classes: [
      {
        code: "1816-TIMMACH-06T",
        name: "Chuyển giao kỹ thuật Can thiệp Tim mạch & Đặt Stent (06 tháng)",
        status: "OPEN" as const,
        mode: "IN_PERSON" as const,
        start_date: "2026-10-01",
        end_date: "2027-03-31",
        registration_deadline: "2026-09-20",
        total_sessions: 90,
        total_hours: 270,
        min_quota: 4,
        quota: 10,
        tuition_fee: 30000000,
        location: "Phòng Can thiệp Tim mạch (Cathlab)",
        schedule_note: "Cầm tay chỉ việc trực tiếp trong phòng mổ",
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
  OPEN: "bg-info/10 text-info border-info/30",
  CLOSED: "bg-warning/10 text-warning border-warning/30",
  IN_PROGRESS: "bg-primary/10 text-primary border-primary/30",
  COMPLETED: "bg-success/10 text-success border-success/30",
  CANCELLED: "bg-destructive/10 text-destructive border-destructive/30",
};

const statusLabel = (s: string) => STATUS_OPTS.find((o) => o.value === s)?.label ?? s;

/* ---------------- Fields Khóa Đào Tạo ---------------- */

const COURSE_FIELDS: FieldDef[] = [
  { name: "sec_general", label: "1. Thông tin khoá đào tạo", type: "section" },
  { name: "code", label: "Mã khoá đào tạo *", required: true, colSpan: 1, placeholder: "K-BS-2026" },
  { name: "name", label: "Tên khoá đào tạo *", required: true, colSpan: 1, placeholder: "Khóa đào tạo Bác sĩ chuyên khoa" },
  {
    name: "status",
    label: "Trạng thái",
    type: "select",
    colSpan: 1,
    defaultValue: "OPEN",
    options: STATUS_OPTS,
  },
  { name: "sec_time", label: "2. Thời gian diễn ra khoá học", type: "section" },
  { name: "start_date", label: "Từ ngày (Khai giảng khóa)", type: "date", colSpan: 1 },
  { name: "end_date", label: "Đến ngày (Kết thúc khóa)", type: "date", colSpan: 1 },
  { name: "description", label: "Mô tả / Mục tiêu khoá học", type: "textarea", colSpan: 2, placeholder: "Nhập mục tiêu đào tạo, đối tượng học viên và yêu cầu chuyên môn..." },
];

function courseToValues(c: TrainingCourse): Record<string, string> {
  return {
    code: c.code ?? "",
    name: c.name ?? "",
    status: c.status ?? "OPEN",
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
    status: (v.status || "OPEN") as ClassStatus,
    start_date: v.start_date || null,
    end_date: v.end_date || null,
    description: v.description || null,
  };
}

/* ---------------- Fields Lớp Trong Khóa ---------------- */

function classToValues(c: TrainingClass): Record<string, string> {
  return {
    course_id: c.course_id ?? "",
    code: c.code ?? "",
    name: c.name ?? "",
    status: c.status ?? "OPEN",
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

function parseClass(v: Record<string, string>, fallbackCourseId?: string): Partial<TrainingClass> {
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
    status: (v.status || "OPEN") as ClassStatus,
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

function classFields(courses: TrainingCourse[], preselectedCourseId?: string | null): FieldDef[] {
  return [
    { name: "sec_general", label: "1. Khóa đào tạo & Thông tin lớp học", type: "section" },
    {
      name: "course_id",
      label: "Gán vào khoá đào tạo *",
      type: "select",
      colSpan: 2,
      required: true,
      defaultValue: preselectedCourseId ?? (courses[0]?.id || ""),
      options: [
        { value: "", label: "— Chọn khoá đào tạo —" },
        ...courses.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` })),
      ],
    },
    { name: "code", label: "Mã lớp học *", required: true, colSpan: 1, placeholder: "VD: BS-NHIETDOI-09T" },
    { name: "name", label: "Tên lớp học chuyên môn *", required: true, colSpan: 1, placeholder: "VD: Bác sĩ thực hành Bệnh Nhiệt đới" },
    {
      name: "status",
      label: "Trạng thái",
      type: "select",
      colSpan: 1,
      defaultValue: "OPEN",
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
    { name: "sec_time", label: "2. Thời gian đào tạo & Lịch học", type: "section" },
    { name: "start_date", label: "Ngày khai giảng", type: "date", colSpan: 1 },
    { name: "end_date", label: "Ngày kết thúc", type: "date", colSpan: 1 },
    { name: "registration_deadline", label: "Hạn chót đăng ký", type: "date", colSpan: 1 },
    { name: "location", label: "Địa điểm / Khoa phòng thực hành", colSpan: 1, placeholder: "VD: Khoa Cấp cứu & Trung tâm Mô phỏng" },
    { name: "total_sessions", label: "Số buổi học", type: "number", colSpan: 1, defaultValue: 0 },
    { name: "total_hours", label: "Tổng số giờ (Tiết CME)", type: "number", colSpan: 1, defaultValue: 0 },
    {
      name: "schedule_note",
      label: "Lịch học chi tiết",
      type: "textarea",
      colSpan: 2,
      placeholder: "VD: Thứ 2-4-6 (18:00–21:00) hoặc thực hành toàn thời gian",
    },
    { name: "sec_fee", label: "3. Học phí & Định mức sĩ số", type: "section" },
    { name: "tuition_fee", label: "Học phí toàn khóa (VNĐ) *", type: "number", colSpan: 1, defaultValue: 0, placeholder: "VD: 18000000" },
    { name: "min_quota", label: "Sĩ số tối thiểu", type: "number", colSpan: 1, defaultValue: 10 },
    { name: "quota", label: "Sĩ số tối đa *", type: "number", colSpan: 1, defaultValue: 30 },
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
  const [activeTab, setActiveTab] = useState<"courses" | "all_classes">("courses");
  const [expandedCourses, setExpandedCourses] = useState<Set<string>>(new Set());
  
  const [openCourse, setOpenCourse] = useState(false);
  const [editingCourse, setEditingCourse] = useState<TrainingCourse | null>(null);
  
  const [openClass, setOpenClass] = useState(false);
  const [preselectedCourseIdForClass, setPreselectedCourseIdForClass] = useState<string | null>(null);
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

  const toggleExpand = (courseId: string) => {
    setExpandedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedCourses(new Set(courses.map((c) => c.id)));
  };

  const collapseAll = () => {
    setExpandedCourses(new Set());
  };

  const handleOpenAddClass = (courseId?: string) => {
    setPreselectedCourseIdForClass(courseId ?? (courseList.data?.[0]?.id || null));
    setOpenClass(true);
  };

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

      {/* THANH ĐIỀU HƯỚNG VÀ 2 NÚT THÊM KHÓA / THÊM LỚP */}
      <Card className="shadow-xs">
        <CardContent className="p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
              <BookOpen className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Quản lý Khóa Đào Tạo & Các Lớp Học Chuyên Môn
              </h3>
              <p className="text-xs text-muted-foreground">
                Tổng cộng: <strong className="text-foreground">{courseList.data?.length ?? 0} khóa</strong> · <strong className="text-foreground">{classList.data?.length ?? 0} lớp học</strong>
              </p>
            </div>
          </div>

          {/* Công cụ tìm kiếm và 2 nút Thêm khóa + Thêm lớp */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm mã khoá, tên khoá, tên lớp…"
                className="pl-8 h-9 text-xs"
              />
            </div>

            {/* Nút THÊM KHÓA */}
            <Button
              onClick={() => setOpenCourse(true)}
              variant="outline"
              size="sm"
              className="h-9 text-xs font-semibold gap-1.5 border-primary/40 text-primary hover:bg-primary/10"
            >
              <Plus className="size-3.5" /> Thêm khoá đào tạo
            </Button>

            {/* Nút THÊM LỚP HỌC */}
            <Button
              onClick={() => handleOpenAddClass()}
              size="sm"
              className="h-9 text-xs font-bold gap-1.5 bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
            >
              <Plus className="size-3.5" /> Thêm lớp học
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* TABS CHUYỂN ĐỔI CHẾ ĐỘ XEM */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "courses" | "all_classes")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="h-9 p-1 bg-muted/60">
            <TabsTrigger value="courses" className="text-xs gap-1.5 py-1">
              <FolderOpen className="size-3.5" /> Cấu trúc Phân cấp Khóa & Lớp ({courses.length})
            </TabsTrigger>
            <TabsTrigger value="all_classes" className="text-xs gap-1.5 py-1">
              <Layers className="size-3.5" /> Tất cả danh sách Lớp ({classList.data?.length ?? 0})
            </TabsTrigger>
          </TabsList>

          {activeTab === "courses" && courses.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <Button variant="ghost" size="sm" onClick={expandAll} className="h-7 text-xs px-2 text-muted-foreground">
                Mở rộng tất cả
              </Button>
              <span className="text-muted-foreground">·</span>
              <Button variant="ghost" size="sm" onClick={collapseAll} className="h-7 text-xs px-2 text-muted-foreground">
                Thu gọn
              </Button>
            </div>
          )}
        </div>

        {/* ================= CHẾ ĐỘ 1: CÂY PHÂN CẤP KHÓA & LỚP ================= */}
        <TabsContent value="courses" className="space-y-4 pt-2">
          {courseList.isLoading && (
            <div className="p-8 text-center text-sm text-muted-foreground">Đang tải danh sách khóa đào tạo...</div>
          )}

          {courses.length === 0 && !courseList.isLoading && (
            <Card className="p-8 text-center space-y-3">
              <BookOpen className="size-10 text-muted-foreground/40 mx-auto" />
              <div className="text-sm font-semibold text-foreground">Chưa có khóa đào tạo nào</div>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Bấm vào nút “Thêm khóa đào tạo” để tạo khóa học mới, sau đó cấu hình các lớp học chuyên môn thuộc khóa.
              </p>
              <Button onClick={() => setOpenCourse(true)} size="sm" className="gap-1.5 text-xs">
                <Plus className="size-3.5" /> Thêm khóa đào tạo đầu tiên
              </Button>
            </Card>
          )}

          {/* DANH SÁCH TỪNG KHÓA ĐÀO TẠO & CÁC LỚP THUỘC KHÓA */}
          {courses.map((course) => {
            const courseClasses = classesByCourse.get(course.id) ?? [];
            const isExpanded = expandedCourses.has(course.id) || courses.length <= 3;

            return (
              <Card key={course.id} className="overflow-hidden border shadow-2xs transition-all hover:border-primary/40">
                {/* Header Card Khóa */}
                <CardHeader className="p-4 bg-muted/20 border-b">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    {/* Thông tin khóa */}
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleExpand(course.id)}
                        className="p-1 rounded-md hover:bg-muted text-muted-foreground mt-0.5"
                        title={isExpanded ? "Thu gọn" : "Mở rộng"}
                      >
                        {isExpanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                      </button>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-md">
                            {course.code}
                          </span>
                          <span className="text-sm font-bold text-foreground truncate">{course.name}</span>
                          <Badge variant="outline" className={`${statusColor[course.status]} text-[10px] font-semibold`}>
                            {statusLabel(course.status)}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] font-medium bg-muted">
                            {courseClasses.length} lớp học
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3 text-muted-foreground" />
                            {course.start_date ?? "—"} → {course.end_date ?? "—"}
                          </span>
                          {course.description && (
                            <span className="truncate max-w-md italic">{course.description}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Nút thao tác của Khóa */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      {/* NÚT THÊM LỚP VÀO KHÓA NÀY */}
                      <Button
                        size="sm"
                        onClick={() => handleOpenAddClass(course.id)}
                        className="h-8 text-xs font-semibold gap-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                      >
                        <Plus className="size-3" /> Thêm lớp vào khoá này
                      </Button>

                      <EditButton onClick={() => setEditingCourse(course)} />
                      <DeleteButton
                        onConfirm={async () => {
                          await deleteCourse.mutateAsync(course.id);
                          toast.success("Đã xoá khoá đào tạo");
                        }}
                      />
                    </div>
                  </div>
                </CardHeader>

                {/* Bảng Danh Sách Lớp Thuộc Khóa Này */}
                {isExpanded && (
                  <CardContent className="p-0">
                    {courseClasses.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground space-y-2 bg-muted/5">
                        <div>Khóa này chưa có lớp học nào.</div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenAddClass(course.id)}
                          className="h-7 text-xs gap-1 border-dashed"
                        >
                          <Plus className="size-3" /> Tạo lớp học đầu tiên cho khóa {course.code}
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] uppercase tracking-wider">
                            <tr>
                              <th className="text-left px-4 py-2.5 font-bold">Mã lớp</th>
                              <th className="text-left px-4 py-2.5 font-bold">Tên lớp học & Địa điểm</th>
                              <th className="text-left px-4 py-2.5 font-bold">Thời gian đào tạo</th>
                              <th className="text-left px-4 py-2.5 font-bold">Học phí (VNĐ)</th>
                              <th className="text-left px-4 py-2.5 font-bold">Sĩ số</th>
                              <th className="text-left px-4 py-2.5 font-bold">Trạng thái</th>
                              <th className="text-right px-4 py-2.5 font-bold">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {courseClasses.map((cls) => (
                              <tr key={cls.id} className="hover:bg-muted/20 transition-colors">
                                <td className="px-4 py-3 font-mono font-bold text-foreground">
                                  {cls.code}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-foreground">{cls.name}</div>
                                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                    <Badge variant="outline" className="text-[9px] h-4 px-1 py-0 bg-muted">
                                      {MODE_OPTS.find((m) => m.value === cls.mode)?.label ?? cls.mode}
                                    </Badge>
                                    {cls.location && (
                                      <span className="flex items-center gap-0.5 truncate">
                                        <MapPin className="size-2.5" /> {cls.location}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground">
                                  <div>{cls.start_date ?? "—"} → {cls.end_date ?? "—"}</div>
                                  <div className="text-[10.5px] text-muted-foreground/80">
                                    {cls.total_sessions || 0} buổi · {cls.total_hours || 0} giờ CME
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-semibold text-primary">
                                  {formatCurrencyVnd(cls.tuition_fee)}
                                </td>
                                <td className="px-4 py-3">
                                  <span className="tabular-nums font-medium">
                                    {cls.min_quota > 0 ? `${cls.min_quota}–` : ""}{cls.quota} học viên
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <Badge variant="outline" className={`${statusColor[cls.status]} text-[10px] font-semibold`}>
                                    {statusLabel(cls.status)}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="flex justify-end gap-1">
                                    <EditButton onClick={() => setEditingClass(cls)} />
                                    <DeleteButton
                                      onConfirm={async () => {
                                        await deleteClass.mutateAsync(cls.id);
                                        toast.success("Đã xoá lớp học");
                                      }}
                                    />
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}

          {/* Lớp chưa gán khóa */}
          {unassigned.length > 0 && (
            <Card className="border-dashed border-amber-400 bg-amber-50/20">
              <CardHeader className="p-3 pb-2">
                <CardTitle className="text-xs font-bold text-amber-700 flex items-center gap-2">
                  <Layers className="size-3.5" /> Các lớp học chưa được gán vào khóa ({unassigned.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="divide-y text-xs">
                  {unassigned.map((cls) => (
                    <div key={cls.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold mr-2">{cls.code}</span>
                        <span className="font-medium">{cls.name}</span>
                        <span className="text-muted-foreground text-[11px] ml-2">({formatCurrencyVnd(cls.tuition_fee)})</span>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEditingClass(cls)}>
                          Gán vào khóa
                        </Button>
                        <DeleteButton
                          onConfirm={async () => {
                            await deleteClass.mutateAsync(cls.id);
                            toast.success("Đã xoá lớp");
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ================= CHẾ ĐỘ 2: BẢNG TẤT CẢ DANH SÁCH LỚP ================= */}
        <TabsContent value="all_classes" className="space-y-4 pt-2">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-bold">Mã lớp</th>
                      <th className="text-left px-4 py-2.5 font-bold">Thuộc Khóa Đào Tạo</th>
                      <th className="text-left px-4 py-2.5 font-bold">Tên lớp học & Địa điểm</th>
                      <th className="text-left px-4 py-2.5 font-bold">Thời gian</th>
                      <th className="text-left px-4 py-2.5 font-bold">Học phí</th>
                      <th className="text-left px-4 py-2.5 font-bold">Sĩ số</th>
                      <th className="text-left px-4 py-2.5 font-bold">Trạng thái</th>
                      <th className="text-right px-4 py-2.5 font-bold">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(classList.data ?? []).map((cls) => {
                      const parentCourse = (courseList.data ?? []).find((c) => c.id === cls.course_id);
                      return (
                        <tr key={cls.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-foreground">
                            {cls.code}
                          </td>
                          <td className="px-4 py-3">
                            {parentCourse ? (
                              <span className="font-semibold text-primary">
                                {parentCourse.code} — {parentCourse.name}
                              </span>
                            ) : (
                              <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px]">
                                Chưa gán khóa
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-foreground">{cls.name}</div>
                            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                              <Badge variant="outline" className="text-[9px] h-4 px-1 py-0 bg-muted">
                                {MODE_OPTS.find((m) => m.value === cls.mode)?.label ?? cls.mode}
                              </Badge>
                              {cls.location && <span>· {cls.location}</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            <div>{cls.start_date ?? "—"} → {cls.end_date ?? "—"}</div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-primary">
                            {formatCurrencyVnd(cls.tuition_fee)}
                          </td>
                          <td className="px-4 py-3">
                            {cls.quota} học viên
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`${statusColor[cls.status]} text-[10px] font-semibold`}>
                              {statusLabel(cls.status)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1">
                              <EditButton onClick={() => setEditingClass(cls)} />
                              <DeleteButton
                                onConfirm={async () => {
                                  await deleteClass.mutateAsync(cls.id);
                                  toast.success("Đã xoá lớp học");
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* DIALOG THÊM KHÓA ĐÀO TẠO */}
      <EntityFormDialog
        open={openCourse}
        onOpenChange={setOpenCourse}
        title="Thêm Khóa Đào Tạo Mới"
        hideTrigger
        fields={COURSE_FIELDS}
        onSubmit={async (v) => {
          await createCourse.mutateAsync(parseCourse(v));
          toast.success("✅ Đã tạo khoá đào tạo thành công!");
        }}
      />

      {/* DIALOG SỬA KHÓA ĐÀO TẠO */}
      <EntityFormDialog
        open={editingCourse !== null}
        onOpenChange={(o) => !o && setEditingCourse(null)}
        title={`Chỉnh Sửa Khóa Đào Tạo: ${editingCourse?.code ?? ""}`}
        hideTrigger
        fields={COURSE_FIELDS}
        initialValues={editingCourse ? courseToValues(editingCourse) : undefined}
        onSubmit={async (v) => {
          if (!editingCourse) return;
          await updateCourse.mutateAsync({ id: editingCourse.id, values: parseCourse(v) });
          toast.success("✅ Đã cập nhật khoá đào tạo thành công!");
          setEditingCourse(null);
        }}
      />

      {/* DIALOG THÊM LỚP HỌC VÀO KHÓA */}
      <EntityFormDialog
        open={openClass}
        onOpenChange={setOpenClass}
        title="Thêm Lớp Học Mới Thuộc Khóa Đào Tạo"
        hideTrigger
        fields={classFields(courseList.data ?? [], preselectedCourseIdForClass)}
        onSubmit={async (v) => {
          await createClass.mutateAsync(parseClass(v, preselectedCourseIdForClass ?? ""));
          toast.success("✅ Đã tạo lớp học thành công!");
        }}
      />

      {/* DIALOG SỬA LỚP HỌC */}
      <EntityFormDialog
        open={editingClass !== null}
        onOpenChange={(o) => !o && setEditingClass(null)}
        title={`Cấu Hình Lớp Học: ${editingClass?.code ?? ""}`}
        hideTrigger
        fields={classFields(courseList.data ?? [], editingClass?.course_id)}
        initialValues={editingClass ? classToValues(editingClass) : undefined}
        onSubmit={async (v) => {
          if (!editingClass) return;
          await updateClass.mutateAsync({
            id: editingClass.id,
            values: parseClass(v, editingClass.course_id ?? preselectedCourseIdForClass ?? ""),
          });
          toast.success("✅ Đã cập nhật lớp học thành công!");
          setEditingClass(null);
        }}
      />
    </div>
  );
}

export default TrainingClassesAdminTab;
