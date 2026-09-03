import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Plus, Save, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useClasses,
  useCreateClass,
  useUpdateClass,
  useDeleteClass,
  type TrainingClass,
} from "@/features/training/use-training";

import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrencyVnd } from "@/features/registration/format";
import { usePermissionState } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";
import { PermissionDenied } from "@/components/shared/states/PermissionDenied";

export const Route = createFileRoute("/_authenticated/dao-tao/cau-hinh-dang-ky")({
  head: () => ({
    meta: [
      { title: "Tạo lớp đăng ký khóa học" },
      {
        name: "description",
        content:
          "Tạo, sửa, xoá lớp học và mở/đóng đăng ký hiển thị trên trang Đăng ký khóa học của học viên.",
      },
      { property: "og:title", content: "Tạo lớp đăng ký khóa học" },
      {
        property: "og:description",
        content: "Quản lý lớp học mở đăng ký trực tuyến.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { evaluator, isResolving } = usePermissionState();
  const canManage = evaluator.hasPermission(PERMISSIONS.ENROLLMENT_MANAGE);
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  if (isResolving) {
    return <p className="text-sm text-muted-foreground">Đang kiểm tra quyền truy cập…</p>;
  }
  if (!canManage) return <PermissionDenied />;

  return (
    <div className="space-y-6">
      <PageHeader title="Tạo lớp đăng ký khóa học" />
      <p className="-mt-4 text-sm text-muted-foreground">
        Tạo lớp học, thiết lập học phí, sĩ số, hạn đăng ký và mở đăng ký để lớp hiển thị trên trang
        Đăng ký khóa học của học viên.
      </p>

      <Link
        to="/dao-tao/lop"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Danh sách lớp học
      </Link>

      <ClassRegistrationCard tenantId={tenantId} />
    </div>
  );
}

const CLASS_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Nháp",
  OPEN: "Mở đăng ký",
  CLOSED: "Đóng đăng ký",
  IN_PROGRESS: "Đang diễn ra",
  COMPLETED: "Kết thúc",
  CANCELLED: "Đã huỷ",
};

const CLASS_MODE_LABEL: Record<string, string> = {
  IN_PERSON: "Trực tiếp",
  ONLINE: "Trực tuyến",
  HYBRID: "Kết hợp",
};

interface ClassDraft {
  code: string;
  name: string;
  status: string;
  mode: string;
  tuition_fee: string;
  quota: string;
  min_quota: string;
  total_sessions: string;
  total_hours: string;
  schedule_note: string;
  registration_deadline: string;
  start_date: string;
  end_date: string;
  location: string;
}

const EMPTY_CLASS: ClassDraft = {
  code: "",
  name: "",
  status: "OPEN",
  mode: "IN_PERSON",
  tuition_fee: "0",
  quota: "0",
  min_quota: "0",
  total_sessions: "0",
  total_hours: "0",
  schedule_note: "",
  registration_deadline: "",
  start_date: "",
  end_date: "",
  location: "",
};

function ClassRegistrationCard({ tenantId }: { tenantId: string | null }) {
  const list = useClasses(tenantId);
  const createM = useCreateClass(tenantId);
  const updateM = useUpdateClass(tenantId);
  const deleteM = useDeleteClass(tenantId);
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ClassDraft>(EMPTY_CLASS);
  

  const rows = list.data ?? [];

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["public-open-classes"] });
  }

  function openCreate() {
    setEditingId(null);
    setDraft(EMPTY_CLASS);
    setOpen(true);
  }

  function openEdit(row: TrainingClass) {
    setEditingId(row.id);
    setDraft({
      code: row.code ?? "",
      name: row.name ?? "",
      status: row.status ?? "DRAFT",
      mode: row.mode ?? "IN_PERSON",
      tuition_fee: String(row.tuition_fee ?? 0),
      quota: String(row.quota ?? 0),
      min_quota: String(row.min_quota ?? 0),
      total_sessions: String(row.total_sessions ?? 0),
      total_hours: String(row.total_hours ?? 0),
      schedule_note: row.schedule_note ?? "",
      registration_deadline: row.registration_deadline ?? "",
      start_date: row.start_date ?? "",
      end_date: row.end_date ?? "",
      location: row.location ?? "",
    });
    setOpen(true);
  }

  async function submit() {
    if (!tenantId) {
      toast.error("Chưa xác định được đơn vị của bạn.");
      return;
    }
    if (!draft.code.trim() || !draft.name.trim()) {
      toast.error("Vui lòng nhập mã lớp và tên lớp.");
      return;
    }
    if (draft.start_date && draft.end_date && draft.end_date < draft.start_date) {
      toast.error("Ngày kết thúc phải sau ngày khai giảng.");
      return;
    }
    if (
      draft.registration_deadline &&
      draft.start_date &&
      draft.registration_deadline > draft.start_date
    ) {
      toast.error("Hạn đăng ký phải trước hoặc bằng ngày khai giảng.");
      return;
    }
    const isOpen = draft.status === "OPEN" || draft.status === "IN_PROGRESS";
    const num = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;
    const values = {
      code: draft.code.trim(),
      name: draft.name.trim(),
      status: draft.status as TrainingClass["status"],
      mode: draft.mode as TrainingClass["mode"],
      public_registration: isOpen,
      tuition_fee: num(draft.tuition_fee),
      quota: num(draft.quota),
      min_quota: num(draft.min_quota),
      total_sessions: num(draft.total_sessions),
      total_hours: num(draft.total_hours),
      schedule_note: draft.schedule_note || null,
      registration_deadline: draft.registration_deadline || null,
      start_date: draft.start_date || null,
      end_date: draft.end_date || null,
      location: draft.location || null,
    } as Partial<TrainingClass>;
    try {
      if (editingId) await updateM.mutateAsync({ id: editingId, values });
      else await createM.mutateAsync(values);
      toast.success(editingId ? "Đã cập nhật lớp học." : "Đã thêm lớp học mới.");
      setOpen(false);
      refresh();
    } catch {
      toast.error(editingId ? "Không cập nhật được lớp học." : "Không thêm được lớp học.");
    }
  }

  async function remove(row: TrainingClass) {
    if (!window.confirm(`Xoá lớp “${row.name}”? Thao tác này không thể hoàn tác.`)) return;
    try {
      await deleteM.mutateAsync(row.id);
      toast.success("Đã xoá lớp học.");
      refresh();
    } catch {
      toast.error("Không xoá được lớp (có thể đã có học viên đăng ký).");
    }
  }

  function isPublished(row: TrainingClass) {
    return (
      (row.status === "OPEN" || row.status === "IN_PROGRESS") && Boolean(row.public_registration)
    );
  }

  async function toggleOpen(row: TrainingClass) {
    const opening = !isPublished(row);
    try {
      await updateM.mutateAsync({
        id: row.id,
        values: {
          status: (opening ? "OPEN" : "CLOSED") as TrainingClass["status"],
          public_registration: opening,
        },
      });
      toast.success(opening ? "Lớp đã mở đăng ký." : "Lớp đã đóng đăng ký.");
      refresh();
    } catch {
      toast.error("Không đổi được trạng thái lớp.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-base">Danh sách lớp học</CardTitle>
        <Button className="h-11" onClick={openCreate}>
          <Plus className="mr-2 size-4" /> Thêm lớp
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Chỉ lớp “Mở đăng ký” mới hiển thị trên trang Đăng ký khóa học của học viên.
        </p>
        {list.isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải danh sách lớp…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có lớp nào — bấm “Thêm lớp”.</p>
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {row.code} — {row.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {isPublished(row)
                      ? "Đang mở đăng ký"
                      : (CLASS_STATUS_LABEL[row.status] ?? row.status)}{" "}
                    · {CLASS_MODE_LABEL[row.mode] ?? row.mode} · học phí{" "}
                    {formatCurrencyVnd(Number(row.tuition_fee ?? 0))} · sĩ số{" "}
                    {Number(row.min_quota ?? 0) > 0 ? `${row.min_quota}–` : ""}
                    {row.quota ?? 0}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Thời gian đào tạo: {row.start_date ?? "—"} → {row.end_date ?? "—"} ·{" "}
                    {Number(row.total_sessions ?? 0)} buổi / {Number(row.total_hours ?? 0)} giờ ·
                    hạn ĐK: {row.registration_deadline ?? "không giới hạn"}
                    {row.schedule_note ? ` · ${row.schedule_note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button variant="outline" className="h-10" onClick={() => void toggleOpen(row)}>
                    {isPublished(row) ? "Đóng đăng ký" : "Mở đăng ký"}
                  </Button>
                  <Button variant="outline" className="h-10" onClick={() => openEdit(row)}>
                    <Pencil className="mr-2 size-4" /> Sửa
                  </Button>
                  <Button variant="outline" className="h-10" onClick={() => void remove(row)}>
                    <Trash2 className="mr-2 size-4" /> Xoá
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>


      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl lg:max-w-5xl w-[95vw] max-h-[92vh] overflow-y-auto p-6">
          <DialogHeader className="pb-2 border-b">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              {editingId ? "Chỉnh sửa lớp học" : "Thêm lớp học mới"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <SectionTitle>1. Thông tin chung</SectionTitle>
            <Field label="Mã lớp *" id="cls-code" colSpan="col-span-1">
              <Input
                id="cls-code"
                className="h-9 text-xs font-mono font-semibold"
                value={draft.code}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                  }))
                }
                placeholder="VD: KSNK-K01"
              />
            </Field>
            <Field label="Tên lớp *" id="cls-name" colSpan="col-span-1 sm:col-span-1 lg:col-span-1">
              <Input
                id="cls-name"
                className="h-9 text-xs font-medium"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="VD: Bác sĩ thực hành..."
              />
            </Field>
            <Field label="Trạng thái" id="cls-status" colSpan="col-span-1">
              <select
                id="cls-status"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                value={draft.status}
                onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
              >
                {Object.entries(CLASS_STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Hình thức đào tạo" id="cls-mode" colSpan="col-span-1">
              <select
                id="cls-mode"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                value={draft.mode}
                onChange={(e) => setDraft((d) => ({ ...d, mode: e.target.value }))}
              >
                {Object.entries(CLASS_MODE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>

            <SectionTitle>2. Thời gian đào tạo</SectionTitle>
            <Field label="Ngày khai giảng" id="cls-start" colSpan="col-span-1">
              <Input
                id="cls-start"
                type="date"
                className="h-9 text-xs"
                value={draft.start_date}
                onChange={(e) => setDraft((d) => ({ ...d, start_date: e.target.value }))}
              />
            </Field>
            <Field label="Ngày kết thúc" id="cls-end" colSpan="col-span-1">
              <Input
                id="cls-end"
                type="date"
                className="h-9 text-xs"
                value={draft.end_date}
                onChange={(e) => setDraft((d) => ({ ...d, end_date: e.target.value }))}
              />
            </Field>
            <Field label="Số buổi học" id="cls-sessions" colSpan="col-span-1">
              <Input
                id="cls-sessions"
                className="h-9 text-xs"
                inputMode="numeric"
                value={draft.total_sessions}
                onChange={(e) => setDraft((d) => ({ ...d, total_sessions: e.target.value }))}
                placeholder="VD: 10"
              />
            </Field>
            <Field label="Tổng số giờ (CME)" id="cls-hours" colSpan="col-span-1">
              <Input
                id="cls-hours"
                className="h-9 text-xs"
                inputMode="numeric"
                value={draft.total_hours}
                onChange={(e) => setDraft((d) => ({ ...d, total_hours: e.target.value }))}
                placeholder="VD: 24"
              />
            </Field>

            <SectionTitle>3. Học phí & Sĩ số tuyển sinh</SectionTitle>
            <Field label="Học phí (VNĐ) *" id="cls-fee" colSpan="col-span-1 sm:col-span-2 lg:col-span-2">
              <Input
                id="cls-fee"
                className="h-9 text-xs font-bold text-primary"
                inputMode="numeric"
                value={draft.tuition_fee}
                onChange={(e) => setDraft((d) => ({ ...d, tuition_fee: e.target.value }))}
                placeholder="VD: 2500000"
              />
            </Field>
            <Field label="Sĩ số tối thiểu" id="cls-minquota" colSpan="col-span-1">
              <Input
                id="cls-minquota"
                className="h-9 text-xs"
                inputMode="numeric"
                value={draft.min_quota}
                onChange={(e) => setDraft((d) => ({ ...d, min_quota: e.target.value }))}
                placeholder="VD: 10"
              />
            </Field>
            <Field label="Sĩ số tối đa *" id="cls-quota" colSpan="col-span-1">
              <Input
                id="cls-quota"
                className="h-9 text-xs font-semibold"
                inputMode="numeric"
                value={draft.quota}
                onChange={(e) => setDraft((d) => ({ ...d, quota: e.target.value }))}
                placeholder="VD: 30"
              />
            </Field>

            <SectionTitle>4. Mở lớp & Địa điểm</SectionTitle>
            <Field label="Hạn chót đăng ký" id="cls-deadline" colSpan="col-span-1 sm:col-span-2 lg:col-span-2">
              <Input
                id="cls-deadline"
                type="date"
                className="h-9 text-xs"
                value={draft.registration_deadline}
                onChange={(e) => setDraft((d) => ({ ...d, registration_deadline: e.target.value }))}
              />
            </Field>
            <Field label="Địa điểm / Khoa phòng" id="cls-location" colSpan="col-span-1 sm:col-span-2 lg:col-span-2">
              <Input
                id="cls-location"
                className="h-9 text-xs"
                value={draft.location}
                onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
                placeholder="VD: Khoa Bệnh Nhiệt đới & Nhà mổ"
              />
            </Field>
          </div>

          <DialogFooter className="gap-2 pt-3 border-t">
            <Button variant="outline" size="sm" className="h-9 px-4 text-xs" onClick={() => setOpen(false)}>
              Huỷ
            </Button>
            <Button
              size="sm"
              className="h-9 px-5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
              disabled={createM.isPending || updateM.isPending}
              onClick={() => void submit()}
            >
              <Save className="mr-1.5 size-3.5" /> Lưu lớp học
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Field({
  label,
  id,
  children,
  colSpan = "col-span-1",
}: {
  label: string;
  id: string;
  children: React.ReactNode;
  colSpan?: string;
}) {
  return (
    <div className={`space-y-1 ${colSpan}`}>
      <Label htmlFor={id} className="text-xs font-semibold">
        {label}
      </Label>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2.5 first:mt-0 border-t border-border pt-2 text-xs font-bold uppercase tracking-wider text-primary col-span-full">
      {children}
    </p>
  );
}
