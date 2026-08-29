import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, Calendar } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { FormDialogScaffold } from "@/components/app/FormDialogScaffold";
import { DateTimePicker } from "@/components/app/DateTimePicker";
import { formatDateTimeDisplay, parseDateValue } from "@/lib/date-input";
import { DataTable, type Column } from "@/components/app/DataTable";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { useClasses, useLecturers } from "@/features/training/use-training";
import {
  useSessions,
  useUpsertSession,
  useDeleteSession,
  type TrainingSessionRow,
  type SessionStatus,
} from "@/features/training/use-sessions";

export const Route = createFileRoute("/_authenticated/dao-tao/buoi-hoc")({
  head: () => ({ meta: [{ title: "Buổi học đào tạo" }] }),
  component: Page,
});

const STATUS_OPTS: { value: SessionStatus; label: string }[] = [
  { value: "DRAFT", label: "Nháp" },
  { value: "SCHEDULED", label: "Đã lên lịch" },
  { value: "COMPLETED", label: "Đã diễn ra" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const statusColor: Record<SessionStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SCHEDULED: "bg-info/10 text-info",
  COMPLETED: "bg-success/10 text-success",
  CANCELLED: "bg-destructive/10 text-destructive",
};

type FormState = {
  id?: string;
  class_id: string;
  lecturer_id: string;
  session_no: string;
  title: string;
  location: string;
  start_at: string;
  end_at: string;
  status: SessionStatus;
  notes: string;
};

const emptyForm: FormState = {
  class_id: "",
  lecturer_id: "",
  session_no: "1",
  title: "",
  location: "",
  start_at: "",
  end_at: "",
  status: "SCHEDULED",
  notes: "",
};

function formatDT(iso: string) {
  const d = parseDateValue(iso);
  return d ? formatDateTimeDisplay(d) : iso;
}

function Page() {
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const [classFilter, setClassFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"ALL" | SessionStatus>("ALL");
  const [q, setQ] = useState("");

  const classes = useClasses(tenantId);
  const lecturers = useLecturers(tenantId);
  const sessions = useSessions(tenantId, classFilter === "all" ? null : classFilter);
  const upsert = useUpsertSession(tenantId);
  const del = useDeleteSession(tenantId);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);

  const rows = useMemo(() => {
    const src = sessions.data ?? [];
    const ql = q.trim().toLowerCase();
    return src.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!ql) return true;
      return (
        r.title.toLowerCase().includes(ql) ||
        (r.location ?? "").toLowerCase().includes(ql) ||
        (r.class?.name ?? "").toLowerCase().includes(ql) ||
        (r.lecturer?.full_name ?? "").toLowerCase().includes(ql)
      );
    });
  }, [sessions.data, q, statusFilter]);

  const openCreate = () => {
    setForm({
      ...emptyForm,
      class_id: classFilter !== "all" ? classFilter : "",
    });
    setOpen(true);
  };

  const openEdit = (r: TrainingSessionRow) => {
    setForm({
      id: r.id,
      class_id: r.class_id,
      lecturer_id: r.lecturer_id ?? "",
      session_no: String(r.session_no),
      title: r.title,
      location: r.location ?? "",
      start_at: r.start_at,
      end_at: r.end_at,
      status: r.status,
      notes: r.notes ?? "",
    });
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.class_id) return toast.error("Chọn lớp đào tạo");
    if (!form.title.trim()) return toast.error("Nhập tiêu đề buổi học");
    if (!form.start_at || !form.end_at) return toast.error("Nhập khung thời gian");
    const start = form.start_at;
    const end = form.end_at;
    if (new Date(end) <= new Date(start)) return toast.error("Giờ kết thúc phải sau giờ bắt đầu");

    try {
      await upsert.mutateAsync({
        id: form.id,
        class_id: form.class_id,
        lecturer_id: form.lecturer_id || null,
        session_no: Number(form.session_no) || 1,
        title: form.title,
        location: form.location || null,
        start_at: start,
        end_at: end,
        status: form.status,
        notes: form.notes || null,
      });
      toast.success(form.id ? "Đã cập nhật buổi học" : "Đã tạo buổi học");
      setOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const cols: Column<TrainingSessionRow>[] = [
    {
      key: "session_no",
      header: "Buổi",
      cell: (r) => <span className="font-mono text-xs">#{r.session_no}</span>,
      className: "w-14",
    },
    {
      key: "title",
      header: "Tiêu đề",
      cell: (r) => (
        <div className="flex flex-col">
          <span className="font-medium">{r.title}</span>
          {r.class && (
            <span className="text-xs text-muted-foreground">
              {r.class.code} · {r.class.name}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "time",
      header: "Khung thời gian",
      cell: (r) => (
        <div className="flex flex-col text-sm">
          <span>{formatDT(r.start_at)}</span>
          <span className="text-muted-foreground">→ {formatDT(r.end_at)}</span>
        </div>
      ),
    },
    {
      key: "lecturer",
      header: "Giảng viên",
      cell: (r) =>
        r.lecturer ? `${r.lecturer.full_name}` : <span className="text-muted-foreground">—</span>,
    },
    {
      key: "location",
      header: "Địa điểm",
      cell: (r) => r.location ?? <span className="text-muted-foreground">—</span>,
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge className={statusColor[r.status]}>
          {STATUS_OPTS.find((s) => s.value === r.status)?.label ?? r.status}
        </Badge>
      ),
    },
    {
      key: "__actions",
      header: <span className="sr-only">Thao tác</span>,
      className: "text-right w-24",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" title="Sửa" onClick={() => openEdit(r)}>
            <Pencil className="size-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" title="Xoá">
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xoá buổi học?</AlertDialogTitle>
                <AlertDialogDescription>
                  Buổi "{r.title}" sẽ bị xoá vĩnh viễn.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Huỷ</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    try {
                      await del.mutateAsync(r.id);
                      toast.success("Đã xoá");
                    } catch (e) {
                      toast.error((e as Error).message);
                    }
                  }}
                >
                  Xoá
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  const classOptions = classes.data ?? [];
  const lecturerOptions = lecturers.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Buổi học đào tạo" crumbs={[{ label: "Đào tạo" }, { label: "Buổi học" }]} />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm theo tiêu đề, lớp, giảng viên, địa điểm"
                className="pl-9"
              />
            </div>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Tất cả lớp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả lớp</SelectItem>
                {classOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                {STATUS_OPTS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="md:ml-auto">
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-2" onClick={openCreate}>
                    <Plus className="size-4" /> Thêm buổi học
                  </Button>
                </DialogTrigger>
                <FormDialogScaffold
                  className="max-w-2xl"
                  title={form.id ? "Sửa buổi học" : "Thêm buổi học"}
                  onSubmit={submit}
                  footer={
                    <>
                      <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Huỷ
                      </Button>
                      <Button type="submit" disabled={upsert.isPending}>
                        {form.id ? "Lưu" : "Tạo"}
                      </Button>
                    </>
                  }
                >
                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Lớp đào tạo *</Label>
                      <Select
                        value={form.class_id}
                        onValueChange={(v) => setForm({ ...form, class_id: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn lớp" />
                        </SelectTrigger>
                        <SelectContent>
                          {classOptions.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.code} · {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Số thứ tự buổi</Label>
                      <Input
                        type="number"
                        min={1}
                        value={form.session_no}
                        onChange={(e) => setForm({ ...form, session_no: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Trạng thái</Label>
                      <Select
                        value={form.status}
                        onValueChange={(v) => setForm({ ...form, status: v as SessionStatus })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTS.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Tiêu đề *</Label>
                      <Input
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="VD: Buổi 1 - Tổng quan"
                        required
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <Label>Bắt đầu *</Label>
                      <DateTimePicker
                        value={form.start_at}
                        onChange={(v) => setForm({ ...form, start_at: v })}
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <Label>Kết thúc *</Label>
                      <DateTimePicker
                        value={form.end_at}
                        onChange={(v) => setForm({ ...form, end_at: v })}
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Giảng viên</Label>
                      <Select
                        value={form.lecturer_id || "none"}
                        onValueChange={(v) =>
                          setForm({ ...form, lecturer_id: v === "none" ? "" : v })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn giảng viên" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— Chưa phân công —</SelectItem>
                          {lecturerOptions.map((l) => (
                            <SelectItem key={l.id} value={l.id}>
                              {l.code} · {l.full_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Địa điểm</Label>
                      <Input
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        placeholder="Phòng / địa chỉ / link online"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Ghi chú</Label>
                      <Textarea
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        rows={2}
                      />
                    </div>
                  </div>
                </FormDialogScaffold>
              </Dialog>
            </div>
          </div>

          {sessions.isLoading ? (
            <p className="text-sm text-muted-foreground">Đang tải…</p>
          ) : (
            <DataTable
              columns={cols as unknown as Column<Record<string, unknown>>[]}
              rows={rows as unknown as Record<string, unknown>[]}
            />
          )}
          <div className="text-xs text-muted-foreground">{rows.length} buổi học</div>
        </CardContent>
      </Card>
    </div>
  );
}
