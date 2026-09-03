import { useEffect, useMemo, useState } from "react";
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
  Check,
  X,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  Link as LinkIcon,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  normalizeClassOrCourseCode,
  isValidClassCode,
  generateSuggestedClassCode,
} from "@/features/training/code-formatter";
import {
  FeePolicyConfigDialog,
  useFeePolicyTiers,
} from "./FeePolicyConfigDialog";

const STATUS_OPTS: { value: ClassStatus; label: string }[] = [
  { value: "OPEN", label: "Mở đăng ký" },
  { value: "IN_PROGRESS", label: "Đang diễn ra" },
  { value: "DRAFT", label: "Nháp" },
  { value: "CLOSED", label: "Đóng đăng ký" },
  { value: "COMPLETED", label: "Kết thúc" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const MODE_OPTS: { value: ClassMode; label: string }[] = [
  { value: "IN_PERSON", label: "Trực tiếp tại Bệnh viện" },
  { value: "HYBRID", label: "Kết hợp (Lý thuyết Online + Thực hành BV)" },
  { value: "ONLINE", label: "Trực tuyến (E-learning)" },
];

const statusColor: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground border-muted-foreground/30",
  OPEN: "bg-info/10 text-info border-info/30",
  CLOSED: "bg-warning/10 text-warning border-warning/30",
  IN_PROGRESS: "bg-primary/10 text-primary border-primary/30",
  COMPLETED: "bg-success/10 text-success border-success/30",
  CANCELLED: "bg-destructive/10 text-destructive border-destructive/30",
};

const statusLabel = (s: string) => STATUS_OPTS.find((o) => o.value === s)?.label ?? s;

/* =========================================================================
   DIALOG THÊM / CHỈNH SỬA KHÓA ĐÀO TẠO
   ========================================================================= */
interface CourseFormState {
  code: string;
  name: string;
  status: ClassStatus;
  start_date: string;
  end_date: string;
  description: string;
}

function CourseModalDialog({
  open,
  onOpenChange,
  course,
  courseClasses = [],
  onEditClass,
  onAddClassForCourse,
  onSave,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  course: TrainingCourse | null;
  courseClasses?: TrainingClass[];
  onEditClass?: (cls: TrainingClass) => void;
  onAddClassForCourse?: (courseId: string) => void;
  onSave: (values: Partial<TrainingCourse>) => Promise<void>;
  isPending: boolean;
}) {
  const [form, setForm] = useState<CourseFormState>({
    code: "",
    name: "",
    status: "OPEN",
    start_date: "",
    end_date: "",
    description: "",
  });

  useEffect(() => {
    if (open) {
      if (course) {
        setForm({
          code: course.code ?? "",
          name: course.name ?? "",
          status: (course.status as ClassStatus) ?? "OPEN",
          start_date: course.start_date ?? "",
          end_date: course.end_date ?? "",
          description: course.description ?? "",
        });
      } else {
        setForm({
          code: "",
          name: "",
          status: "OPEN",
          start_date: "",
          end_date: "",
          description: "",
        });
      }
    }
  }, [open, course]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      toast.error("Vui lòng nhập Mã khoá đào tạo");
      return;
    }
    if (!form.name.trim()) {
      toast.error("Vui lòng nhập Tên khoá đào tạo");
      return;
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      toast.error("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
      return;
    }

    const cleanCode = normalizeClassOrCourseCode(form.code, "K");
    if (!isValidClassCode(cleanCode)) {
      toast.error("Mã khóa đào tạo không hợp lệ. Vui lòng nhập từ 2-32 ký tự in hoa (VD: K-KSNK-2026, K-CDHA-2026)");
      return;
    }

    await onSave({
      code: cleanCode,
      name: form.name.trim(),
      status: form.status,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      description: form.description.trim() || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <BookOpen className="size-4 text-primary" />
            {course ? `Chỉnh Sửa Khóa Đào Tạo: ${course.code}` : "Thêm Khóa Đào Tạo Mới"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Cấu hình thông tin khóa đào tạo bao quát (Mã khóa, tên khóa, thời gian đào tạo).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Mã khoá đào tạo *</Label>
              <Input
                value={form.code}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                  }))
                }
                placeholder="VD: K-BS-2026"
                className="h-8 text-xs font-mono font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Trạng thái khóa</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm((f) => ({ ...f, status: v as ClassStatus }))}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTS.map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 col-span-2">
              <Label className="text-xs font-semibold">Tên khoá đào tạo *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="VD: Khóa đào tạo Bác sĩ chuyên khoa & Thực hành lâm sàng năm 2026"
                className="h-8 text-xs font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Từ ngày (Khai giảng)</Label>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Đến ngày (Kết thúc)</Label>
              <Input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1 col-span-2">
              <Label className="text-xs font-semibold">Mô tả / Mục tiêu đào tạo</Label>
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="VD: Cập nhật kiến thức chuyên môn, thực hành lâm sàng theo chương trình chuẩn..."
                className="text-xs resize-y"
              />
            </div>
          </div>

          {/* DANH SÁCH LỚP HỌC TRỰC THUỘC KHÓA (NẾU ĐANG CHỈNH SỬA) */}
          {course && (
            <div className="p-3 rounded-lg border bg-blue-50/40 dark:bg-blue-950/20 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Layers className="size-3.5" />
                  <span>Các lớp học thuộc khóa này ({courseClasses?.length || 0})</span>
                </div>
                {onAddClassForCourse && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onOpenChange(false);
                      onAddClassForCourse(course.id);
                    }}
                    className="h-7 text-xs gap-1 border-primary/30 text-primary hover:bg-primary/10"
                  >
                    <Plus className="size-3" /> Thêm lớp vào khóa này
                  </Button>
                )}
              </div>

              {!courseClasses || courseClasses.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  Khóa học này hiện chưa có lớp học trực thuộc nào.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {courseClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-card border text-xs gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-primary">{cls.code}</span>
                          <span className="font-semibold text-foreground truncate">{cls.name}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatCurrencyVnd(cls.tuition_fee)} · {cls.quota} học viên · {statusLabel(cls.status)}
                        </div>
                      </div>

                      {onEditClass && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            onOpenChange(false);
                            onEditClass(cls);
                          }}
                          className="h-7 text-xs px-2.5 gap-1 shrink-0 bg-blue-50 dark:bg-blue-900/30 text-blue-600 hover:bg-blue-100 font-medium"
                        >
                          <Edit2 className="size-3" /> Sửa lớp này
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2 border-t">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs">
              Huỷ
            </Button>
            <Button type="submit" size="sm" disabled={isPending} className="text-xs gap-1 bg-primary text-primary-foreground font-bold">
              {isPending && <Loader2 className="size-3.5 animate-spin" />}
              {course ? "Lưu thay đổi" : "Tạo khóa đào tạo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   DIALOG THÊM / CHỈNH SỬA LỚP HỌC (HIỂN THỊ ĐẦY ĐỦ 100% DỮ LIỆU ĐÃ CHỌN)
   ========================================================================= */
interface ClassFormState {
  course_id: string;
  code: string;
  name: string;
  status: ClassStatus;
  mode: ClassMode;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  location: string;
  total_sessions: number;
  total_hours: number;
  schedule_note: string;
  tuition_fee: number;
  min_quota: number;
  quota: number;
  public_registration: boolean;
}

function ClassModalDialog({
  open,
  onOpenChange,
  classItem,
  defaultCourseId,
  courses,
  onSave,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  classItem: TrainingClass | null;
  defaultCourseId: string | null;
  courses: TrainingCourse[];
  onSave: (values: Partial<TrainingClass>) => Promise<void>;
  isPending: boolean;
}) {
  const [form, setForm] = useState<ClassFormState>({
    course_id: "",
    code: "",
    name: "",
    status: "OPEN",
    mode: "IN_PERSON",
    start_date: "",
    end_date: "",
    registration_deadline: "",
    location: "",
    total_sessions: 0,
    total_hours: 0,
    schedule_note: "",
    tuition_fee: 0,
    min_quota: 10,
    quota: 30,
    public_registration: true,
  });

  // Load đầy đủ thông tin khi mở form
  useEffect(() => {
    if (open) {
      if (classItem) {
        setForm({
          course_id: classItem.course_id ?? "__none",
          code: classItem.code ?? "",
          name: classItem.name ?? "",
          status: (classItem.status as ClassStatus) ?? "OPEN",
          mode: (classItem.mode as ClassMode) ?? "IN_PERSON",
          start_date: classItem.start_date ?? "",
          end_date: classItem.end_date ?? "",
          registration_deadline: classItem.registration_deadline ?? "",
          location: classItem.location ?? "",
          total_sessions: Number(classItem.total_sessions || 0),
          total_hours: Number(classItem.total_hours || 0),
          schedule_note: classItem.schedule_note ?? "",
          tuition_fee: Number(classItem.tuition_fee || 0),
          min_quota: Number(classItem.min_quota || 0),
          quota: Number(classItem.quota || 30),
          public_registration: Boolean(classItem.public_registration !== false),
        });
      } else {
        setForm({
          course_id: defaultCourseId || (courses[0]?.id ?? "__none"),
          code: "",
          name: "",
          status: "OPEN",
          mode: "IN_PERSON",
          start_date: "",
          end_date: "",
          registration_deadline: "",
          location: "",
          total_sessions: 0,
          total_hours: 0,
          schedule_note: "",
          tuition_fee: 0,
          min_quota: 10,
          quota: 30,
          public_registration: true,
        });
      }
    }
  }, [open, classItem, defaultCourseId, courses]);

  const handleAutoGenerateCode = () => {
    const selectedCourse = courses.find((c) => c.id === form.course_id);
    const suggested = generateSuggestedClassCode(form.name, selectedCourse?.code);
    setForm((f) => ({ ...f, code: suggested }));
    toast.info(`🪄 Đã sinh mã lớp chuẩn: ${suggested}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      toast.error("Vui lòng nhập Mã lớp học");
      return;
    }
    if (!form.name.trim()) {
      toast.error("Vui lòng nhập Tên lớp học chuyên môn");
      return;
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      toast.error("Ngày kết thúc lớp phải sau hoặc bằng ngày khai giảng");
      return;
    }
    if (form.min_quota > 0 && form.quota > 0 && form.min_quota > form.quota) {
      toast.error("Sĩ số tối thiểu không được lớn hơn sĩ số tối đa");
      return;
    }

    const cleanCode = normalizeClassOrCourseCode(form.code, "LOP");
    if (!isValidClassCode(cleanCode)) {
      toast.error(
        "Mã lớp không hợp lệ! Mã phải từ 2-32 ký tự in hoa, số và dấu '-' (VD: KSNK-K01, BS-TH-09T, LOP-123), không có khoảng trắng hoặc dấu tiếng Việt.",
      );
      return;
    }

    const assignedCourseId = form.course_id === "__none" ? null : form.course_id || null;

    await onSave({
      course_id: assignedCourseId,
      code: cleanCode,
      name: form.name.trim(),
      status: form.status,
      mode: form.mode,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      registration_deadline: form.registration_deadline || null,
      location: form.location.trim() || null,
      total_sessions: Number(form.total_sessions || 0),
      total_hours: Number(form.total_hours || 0),
      schedule_note: form.schedule_note.trim() || null,
      tuition_fee: Number(form.tuition_fee || 0),
      min_quota: Number(form.min_quota || 0),
      quota: Number(form.quota || 0),
      public_registration: form.public_registration,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[95vh] overflow-y-auto p-6">
        <DialogHeader className="pb-3 border-b">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <GraduationCap className="size-5 text-primary" />
            {classItem ? `Chỉnh Sửa Chi Tiết Lớp Học: ${classItem.code}` : "Thêm Lớp Học Chuyên Môn Mới"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Cấu hình đầy đủ thông tin lớp đào tạo, gán khóa học, học phí, thời gian và sĩ số tuyển sinh.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* CỘT 1: THÔNG TIN KHÓA & NHẬN DIỆN LỚP */}
            <div className="p-4 rounded-xl border bg-muted/20 space-y-3.5 h-full">
              <div className="flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
                <BookOpen className="size-4" />
                <span>1. Khóa đào tạo & Thông tin chung</span>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold flex items-center justify-between">
                  <span>Gán vào Khóa đào tạo: *</span>
                  {form.course_id === "__none" && (
                    <span className="text-[10px] text-amber-600 font-normal">Chưa gán vào khóa nào (Lớp độc lập)</span>
                  )}
                </Label>
                <Select
                  value={form.course_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, course_id: v }))}
                >
                  <SelectTrigger className="h-9 text-xs font-semibold">
                    <SelectValue placeholder="— Chọn khóa đào tạo —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none" className="text-xs text-muted-foreground italic">
                      — Chưa gán vào khóa nào (Lớp độc lập) —
                    </SelectItem>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs font-medium">
                        {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Mã lớp học *</Label>
                    <button
                      type="button"
                      onClick={handleAutoGenerateCode}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline cursor-pointer"
                      title="Tự động sinh mã lớp chuẩn"
                    >
                      <Sparkles className="size-3 text-amber-500" /> Tự sinh mã
                    </button>
                  </div>
                  <Input
                    value={form.code}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                      }))
                    }
                    placeholder="VD: KSNK-K01, BS-NHIETDOI-09T"
                    className="h-9 text-xs font-mono font-semibold"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Hình thức đào tạo *</Label>
                  <Select
                    value={form.mode}
                    onValueChange={(v) => setForm((f) => ({ ...f, mode: v as ClassMode }))}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODE_OPTS.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Tên lớp học chuyên môn *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="VD: Bác sĩ thực hành chuyên khoa Bệnh Nhiệt đới (09 tháng)"
                  className="h-9 text-xs font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Trạng thái lớp</Label>
                  <Select
                    value={form.status}
                    onValueChange={(v) => setForm((f) => ({ ...f, status: v as ClassStatus }))}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTS.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Địa điểm / Khoa phòng thực hành</Label>
                  <Input
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="VD: Khoa Bệnh Nhiệt đới & Nhà mổ"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* CỘT 2: THỜI GIAN, HỌC PHÍ & SĨ SỐ */}
            <div className="space-y-3.5">
              {/* KHỐI THỜI GIAN */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
                  <Calendar className="size-4" />
                  <span>2. Thời gian đào tạo & Lịch học</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Ngày khai giảng</Label>
                    <Input
                      type="date"
                      value={form.start_date}
                      onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Ngày kết thúc</Label>
                    <Input
                      type="date"
                      value={form.end_date}
                      onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Hạn chót đăng ký</Label>
                    <Input
                      type="date"
                      value={form.registration_deadline}
                      onChange={(e) => setForm((f) => ({ ...f, registration_deadline: e.target.value }))}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Số buổi học</Label>
                    <Input
                      type="number"
                      value={form.total_sessions || ""}
                      onChange={(e) => setForm((f) => ({ ...f, total_sessions: Number(e.target.value) }))}
                      placeholder="VD: 108"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Tổng số giờ (Tiết CME)</Label>
                    <Input
                      type="number"
                      value={form.total_hours || ""}
                      onChange={(e) => setForm((f) => ({ ...f, total_hours: Number(e.target.value) }))}
                      placeholder="VD: 324"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Lịch học chi tiết</Label>
                    <Input
                      value={form.schedule_note}
                      onChange={(e) => setForm((f) => ({ ...f, schedule_note: e.target.value }))}
                      placeholder="VD: Thứ 2-6 theo ca"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* KHỐI HỌC PHÍ & SĨ SỐ */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider">
                  <Coins className="size-4" />
                  <span>3. Học phí & Sĩ số tuyển sinh</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Học phí toàn khóa (VNĐ) *</Label>
                    <Input
                      type="number"
                      step="100000"
                      value={form.tuition_fee || ""}
                      onChange={(e) => setForm((f) => ({ ...f, tuition_fee: Number(e.target.value) }))}
                      placeholder="VD: 27000000"
                      className="h-9 text-xs font-bold text-primary"
                      required
                    />
                    {form.tuition_fee > 0 && (
                      <span className="text-[11px] font-bold text-emerald-600 block pt-0.5 truncate">
                        = {formatCurrencyVnd(form.tuition_fee)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Sĩ số tối thiểu</Label>
                    <Input
                      type="number"
                      value={form.min_quota || ""}
                      onChange={(e) => setForm((f) => ({ ...f, min_quota: Number(e.target.value) }))}
                      placeholder="VD: 10"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Sĩ số tối đa *</Label>
                    <Input
                      type="number"
                      value={form.quota || ""}
                      onChange={(e) => setForm((f) => ({ ...f, quota: Number(e.target.value) }))}
                      placeholder="VD: 25"
                      className="h-9 text-xs font-semibold"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-3 border-t">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs h-9 px-4">
              Huỷ
            </Button>
            <Button type="submit" size="sm" disabled={isPending} className="text-xs h-9 px-5 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs">
              {isPending && <Loader2 className="size-3.5 animate-spin" />}
              {classItem ? "Lưu thay đổi lớp học" : "Tạo lớp học mới"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   COMPONENT CHÍNH: TRAINING CLASSES ADMIN TAB
   ========================================================================= */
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
  const [collapsedCourses, setCollapsedCourses] = useState<Set<string>>(new Set());

  // State quản lý Course Dialog
  const [openCourseModal, setOpenCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<TrainingCourse | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<TrainingCourse | null>(null);

  // State quản lý Class Dialog
  const [openClassModal, setOpenClassModal] = useState(false);
  const [preselectedCourseId, setPreselectedCourseId] = useState<string | null>(null);
  const [editingClass, setEditingClass] = useState<TrainingClass | null>(null);
  const [deletingClass, setDeletingClass] = useState<TrainingClass | null>(null);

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
    return all.filter((c) => {
      const matchCourse = [c.code, c.name, c.description].some((f) => (f ?? "").toLowerCase().includes(term));
      const childClasses = classesByCourse.get(c.id) ?? [];
      const matchChildClass = childClasses.some((cls) =>
        [cls.code, cls.name, cls.location].some((f) => (f ?? "").toLowerCase().includes(term)),
      );
      return matchCourse || matchChildClass;
    });
  }, [courseList.data, classesByCourse, q]);

  const toggleExpand = (courseId: string) => {
    setCollapsedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      return next;
    });
  };

  const expandAll = () => {
    setCollapsedCourses(new Set());
  };

  const collapseAll = () => {
    setCollapsedCourses(new Set(courses.map((c) => c.id)));
  };

  // Mở modal thêm lớp
  const handleOpenAddClass = (courseId?: string) => {
    setEditingClass(null);
    setPreselectedCourseId(courseId ?? (courses[0]?.id || null));
    setOpenClassModal(true);
  };

  // Mở modal sửa lớp
  const handleOpenEditClass = (cls: TrainingClass) => {
    setEditingClass(cls);
    setPreselectedCourseId(cls.course_id ?? null);
    setOpenClassModal(true);
  };

  // Lưu Khóa Đào Tạo
  const handleSaveCourse = async (values: Partial<TrainingCourse>) => {
    try {
      if (editingCourse) {
        await updateCourse.mutateAsync({ id: editingCourse.id, values });
        toast.success("✅ Đã cập nhật khoá đào tạo thành công!");
      } else {
        await createCourse.mutateAsync(values);
        toast.success("✅ Đã tạo khoá đào tạo mới thành công!");
      }
      setOpenCourseModal(false);
      setEditingCourse(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Lưu Lớp Học
  const handleSaveClass = async (values: Partial<TrainingClass>) => {
    try {
      if (editingClass) {
        await updateClass.mutateAsync({ id: editingClass.id, values });
        toast.success("✅ Đã cập nhật lớp học thành công!");
      } else {
        await createClass.mutateAsync(values);
        toast.success("✅ Đã tạo lớp học mới thành công!");
      }
      setOpenClassModal(false);
      setEditingClass(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Xóa Khóa
  const handleConfirmDeleteCourse = async () => {
    if (!deletingCourse) return;
    try {
      await deleteCourse.mutateAsync(deletingCourse.id);
      toast.success("Đã xoá khoá đào tạo");
      setDeletingCourse(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Xóa Lớp
  const handleConfirmDeleteClass = async () => {
    if (!deletingClass) return;
    try {
      await deleteClass.mutateAsync(deletingClass.id);
      toast.success("Đã xoá lớp học");
      setDeletingClass(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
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
              onClick={() => {
                setEditingCourse(null);
                setOpenCourseModal(true);
              }}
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
              <Button onClick={() => setOpenCourseModal(true)} size="sm" className="gap-1.5 text-xs">
                <Plus className="size-3.5" /> Thêm khóa đào tạo đầu tiên
              </Button>
            </Card>
          )}

          {/* DANH SÁCH TỪNG KHÓA ĐÀO TẠO & CÁC LỚP THUỘC KHÓA */}
          {courses.map((course) => {
            const courseClasses = classesByCourse.get(course.id) ?? [];
            const isExpanded = !collapsedCourses.has(course.id);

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

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingCourse(course);
                          setOpenCourseModal(true);
                        }}
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        title="Chỉnh sửa khóa"
                      >
                        <Edit2 className="size-3.5" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingCourse(course)}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                        title="Xóa khóa"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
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
                                    {/* NÚT CHỈNH SỬA / XEM CHI TIẾT LỚP */}
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleOpenEditClass(cls)}
                                      className="h-7 text-xs px-2.5 gap-1 border-primary/30 text-primary hover:bg-primary/10"
                                      title="Xem & Chỉnh sửa chi tiết lớp"
                                    >
                                      <Edit2 className="size-3" /> Sửa lớp
                                    </Button>

                                    {/* NÚT XÓA LỚP */}
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      onClick={() => setDeletingClass(cls)}
                                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                      title="Xóa lớp học"
                                    >
                                      <Trash2 className="size-3" />
                                    </Button>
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
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleOpenEditClass(cls)}>
                          Gán vào khóa
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setDeletingClass(cls)}
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3" />
                        </Button>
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
                          <td className="px-4 py-3 font-medium">
                            {cls.quota} học viên
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`${statusColor[cls.status]} text-[10px] font-semibold`}>
                              {statusLabel(cls.status)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenEditClass(cls)}
                                className="h-7 text-xs px-2.5 gap-1 border-primary/30 text-primary hover:bg-primary/10"
                              >
                                <Edit2 className="size-3" /> Sửa lớp
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setDeletingClass(cls)}
                                className="h-7 w-7 text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="size-3" />
                              </Button>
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

      {/* DIALOG THÊM / SỬA KHÓA ĐÀO TẠO */}
      <CourseModalDialog
        open={openCourseModal}
        onOpenChange={setOpenCourseModal}
        course={editingCourse}
        courseClasses={editingCourse ? classesByCourse.get(editingCourse.id) ?? [] : []}
        onEditClass={handleOpenEditClass}
        onAddClassForCourse={handleOpenAddClass}
        onSave={handleSaveCourse}
        isPending={createCourse.isPending || updateCourse.isPending}
      />

      {/* DIALOG THÊM / SỬA CHI TIẾT LỚP HỌC (NẠP ĐẦY ĐỦ 100% THÔNG TIN LỚP ĐÃ CHỌN) */}
      <ClassModalDialog
        open={openClassModal}
        onOpenChange={setOpenClassModal}
        classItem={editingClass}
        defaultCourseId={preselectedCourseId}
        courses={courses}
        onSave={handleSaveClass}
        isPending={createClass.isPending || updateClass.isPending}
      />

      {/* MODAL XÁC NHẬN XÓA KHÓA */}
      <Dialog open={!!deletingCourse} onOpenChange={(v) => !v && setDeletingCourse(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
              <Trash2 className="size-4" /> Xóa Khóa Đào Tạo
            </DialogTitle>
            <DialogDescription className="text-xs">
              Bạn có chắc chắn muốn xóa khóa đào tạo <strong>{deletingCourse?.code} — {deletingCourse?.name}</strong>? Thao tác này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeletingCourse(null)} className="text-xs">
              Hủy
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmDeleteCourse}
              disabled={deleteCourse.isPending}
              className="text-xs"
            >
              {deleteCourse.isPending && <Loader2 className="size-3.5 animate-spin mr-1" />}
              Xác nhận xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL XÁC NHẬN XÓA LỚP */}
      <Dialog open={!!deletingClass} onOpenChange={(v) => !v && setDeletingClass(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
              <Trash2 className="size-4" /> Xóa Lớp Học Chuyên Môn
            </DialogTitle>
            <DialogDescription className="text-xs">
              Bạn có chắc chắn muốn xóa lớp học <strong>{deletingClass?.code} — {deletingClass?.name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeletingClass(null)} className="text-xs">
              Hủy
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmDeleteClass}
              disabled={deleteClass.isPending}
              className="text-xs"
            >
              {deleteClass.isPending && <Loader2 className="size-3.5 animate-spin mr-1" />}
              Xác nhận xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TrainingClassesAdminTab;
