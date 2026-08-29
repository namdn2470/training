import { useMemo, useState } from "react";
import { UserPlus, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  useEnrollments,
  useEnrollStudentsBulk,
  useUpdateEnrollmentStatus,
  useDeleteEnrollment,
  useStudents,
  type EnrollmentStatus,
} from "./use-training";

const STATUS_OPTS: { value: EnrollmentStatus; label: string; color: string }[] = [
  { value: "ENROLLED", label: "Đang học", color: "bg-info/10 text-info" },
  { value: "COMPLETED", label: "Hoàn thành", color: "bg-success/10 text-success" },
  { value: "FAILED", label: "Không đạt", color: "bg-destructive/10 text-destructive" },
  { value: "WITHDRAWN", label: "Đã rút", color: "bg-muted text-muted-foreground" },
];
const statusMeta = (s: EnrollmentStatus) => STATUS_OPTS.find((o) => o.value === s)!;

export function EnrollStudentsDialog({
  tenantId,
  classId,
  className,
  quota,
  classStatus,
}: {
  tenantId: string | null;
  classId: string;
  className: string;
  quota: number;
  classStatus: string;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"list" | "add">("list");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const enrollments = useEnrollments(tenantId, open ? classId : null);
  const students = useStudents(open && tab === "add" ? tenantId : null);
  const enrollBulk = useEnrollStudentsBulk(tenantId, classId);
  const updateStatus = useUpdateEnrollmentStatus(tenantId, classId);
  const removeM = useDeleteEnrollment(tenantId, classId);

  const activeCount = (enrollments.data ?? []).filter(
    (e) => e.status === "ENROLLED" || e.status === "COMPLETED",
  ).length;
  const enrolledIds = useMemo(
    () => new Set((enrollments.data ?? []).map((e) => e.student_id)),
    [enrollments.data],
  );
  const canEnroll = classStatus !== "CANCELLED";
  const overQuota = quota > 0 && activeCount + picked.size > quota;

  const available = (students.data ?? []).filter((s) => {
    if (s.status !== "ACTIVE" || enrolledIds.has(s.id)) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      s.code.toLowerCase().includes(q) ||
      s.full_name.toLowerCase().includes(q) ||
      (s.email ?? "").toLowerCase().includes(q) ||
      (s.phone ?? "").toLowerCase().includes(q)
    );
  });

  const toggle = (id: string) => {
    const n = new Set(picked);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setPicked(n);
  };

  const submitEnroll = async () => {
    if (!canEnroll) {
      toast.error("Lớp đã huỷ, không thể ghi danh");
      return;
    }
    if (picked.size === 0) {
      toast.error("Chọn ít nhất một học viên");
      return;
    }
    if (overQuota) {
      toast.error(`Vượt chỉ tiêu (${quota})`);
      return;
    }
    try {
      await enrollBulk.mutateAsync(Array.from(picked));
      toast.success(`Đã ghi danh ${picked.size} học viên`);
      setPicked(new Set());
      setTab("list");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setPicked(new Set());
          setTab("list");
          setSearch("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Ghi danh học viên">
          <UserPlus className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Ghi danh học viên</DialogTitle>
          <DialogDescription>
            {className} · {activeCount}/{quota > 0 ? quota : "∞"} học viên
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2 border-b">
          <button
            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "list" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
            onClick={() => setTab("list")}
          >
            Đã ghi danh ({enrollments.data?.length ?? 0})
          </button>
          <button
            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "add" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
            onClick={() => setTab("add")}
            disabled={!canEnroll}
          >
            Thêm học viên
          </button>
        </div>

        {tab === "list" && (
          <div className="max-h-[420px] overflow-auto space-y-1">
            {enrollments.isLoading && (
              <div className="text-sm text-muted-foreground p-4 text-center">Đang tải...</div>
            )}
            {!enrollments.isLoading && (enrollments.data ?? []).length === 0 && (
              <div className="text-sm text-muted-foreground p-6 text-center">
                Chưa có học viên ghi danh
              </div>
            )}
            {(enrollments.data ?? []).map((e) => {
              const meta = statusMeta(e.status);
              return (
                <div key={e.id} className="flex items-center gap-2 rounded-md border p-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      <span className="font-mono text-xs text-muted-foreground mr-2">
                        {e.student.code}
                      </span>
                      {e.student.full_name}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {[e.student.job_title, e.student.email, e.student.phone]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </div>
                  </div>
                  <Badge className={meta.color}>{meta.label}</Badge>
                  <Select
                    value={e.status}
                    onValueChange={async (v) => {
                      try {
                        await updateStatus.mutateAsync({ id: e.id, status: v as EnrollmentStatus });
                      } catch (err) {
                        toast.error((err as Error).message);
                      }
                    }}
                  >
                    <SelectTrigger className="w-[140px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Xoá ghi danh"
                    onClick={async () => {
                      if (
                        !window.confirm(
                          "Xoá ghi danh học viên này? Dữ liệu điểm danh/kết quả liên quan sẽ bị xoá.",
                        )
                      )
                        return;
                      try {
                        await removeM.mutateAsync(e.id);
                        toast.success("Đã xoá");
                      } catch (err) {
                        toast.error((err as Error).message);
                      }
                    }}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        {tab === "add" && (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo mã / tên / email / điện thoại"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="max-h-[340px] overflow-auto space-y-1 border rounded-md">
              {students.isLoading && (
                <div className="text-sm text-muted-foreground p-4 text-center">Đang tải...</div>
              )}
              {!students.isLoading && available.length === 0 && (
                <div className="text-sm text-muted-foreground p-6 text-center">
                  Không có học viên khả dụng
                </div>
              )}
              {available.map((s) => (
                <label
                  key={s.id}
                  className="flex items-center gap-3 px-2 py-1.5 hover:bg-muted/50 cursor-pointer"
                >
                  <Checkbox checked={picked.has(s.id)} onCheckedChange={() => toggle(s.id)} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      <span className="font-mono text-xs text-muted-foreground mr-2">{s.code}</span>
                      {s.full_name}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {[s.job_title, s.email, s.phone].filter(Boolean).join(" • ") || "—"}
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-muted-foreground">
                Đã chọn <b>{picked.size}</b>
                {quota > 0 && ` · Sau khi ghi danh: ${activeCount + picked.size}/${quota}`}
                {overQuota && <span className="ml-2 text-destructive">Vượt chỉ tiêu!</span>}
              </div>
              <Button
                onClick={submitEnroll}
                disabled={enrollBulk.isPending || picked.size === 0 || overQuota}
              >
                Ghi danh {picked.size > 0 ? `(${picked.size})` : ""}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
