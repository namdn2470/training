import { useCallback, useEffect, useMemo, useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getRepositories } from "@/data/repository-provider";
import { useQueryClient } from "@tanstack/react-query";
import { useStudents, type TrainingStudent } from "@/features/training/use-training";
import type { ApplicationRecord } from "@/data/contracts/training-registration-repository";

function norm(v: string | null | undefined) {
  return (v ?? "").replace(/\s+/g, "").toLowerCase();
}

function suggestCode(fullName: string) {
  const initials = fullName
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 4);
  return `HV${initials || "X"}${String(Date.now()).slice(-5)}`;
}

/**
 * Quy trình 2 bước: (1) tạo hồ sơ học viên chính thức từ hồ sơ đăng ký online
 * hoặc liên kết với học viên đã có; (2) sau khi đã có trong danh sách học viên
 * mới ghi danh vào lớp đã đăng ký.
 */
export function LinkStudentDialog({
  application,
  tenantId,
  trigger,
}: {
  application: ApplicationRecord;
  tenantId: string | null;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [form, setForm] = useState({
    code: "",
    full_name: application.fullName,
    email: application.email ?? "",
    phone: application.phone ?? "",
    citizen_id: application.citizenId ?? "",
    job_title: application.jobTitle ?? "",
  });

  const qc = useQueryClient();
  const students = useStudents(open ? tenantId : null);

  const matched: TrainingStudent | null = useMemo(() => {
    const list = students.data ?? [];
    const phone = norm(application.phone);
    const cid = norm(application.citizenId);
    const email = norm(application.email);
    return (
      list.find((s) => cid && norm(s.citizen_id) === cid) ??
      list.find((s) => phone && norm(s.phone) === phone) ??
      list.find((s) => email && norm(s.email) === email) ??
      null
    );
  }, [students.data, application]);

  useEffect(() => {
    if (open && !form.code) setForm((f) => ({ ...f, code: suggestCode(application.fullName) }));
  }, [open, form.code, application.fullName]);

  // Bước 2 chỉ mở khi học viên đã nằm trong danh sách: kiểm tra đã ghi danh chưa.
  const checkEnrolled = useCallback(async () => {
    if (!tenantId || !matched) return;
    try {
      const list = await getRepositories().trainingStudent.listEnrollments(
        tenantId,
        application.classId,
      );
      setEnrolled(list.some((e) => e.student_id === matched.id));
    } catch {
      /* bỏ qua: chỉ là gợi ý trạng thái */
    }
  }, [tenantId, matched, application.classId]);

  useEffect(() => {
    if (open) void checkEnrolled();
  }, [open, checkEnrolled]);

  /** Bước 1 — thêm vào danh sách học viên. */
  const createStudent = async () => {
    if (!tenantId) {
      toast.error("Chưa xác định đơn vị");
      return;
    }
    if (!form.code.trim() || !form.full_name.trim()) {
      toast.error("Nhập mã và họ tên học viên");
      return;
    }
    setBusy(true);
    try {
      await getRepositories().trainingStudent.insertStudent(tenantId, {
        code: form.code.trim(),
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        citizen_id: form.citizen_id.trim() || null,
        job_title: form.job_title.trim() || null,
        status: "ACTIVE",
      });
      await qc.invalidateQueries({ queryKey: ["training"] });
      toast.success(`Đã thêm ${form.full_name.trim()} vào danh sách học viên`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  /** Bước 2 — ghi danh học viên đã có vào lớp đã đăng ký. */
  const enrollToClass = async () => {
    if (!tenantId || !matched) return;
    setBusy(true);
    try {
      const repo = getRepositories().trainingStudent;
      const existing = await repo.listEnrollments(tenantId, application.classId);
      if (!existing.some((e) => e.student_id === matched.id)) {
        await repo.enrollStudent(tenantId, {
          classId: application.classId,
          studentId: matched.id,
          note: `Từ hồ sơ đăng ký online ${application.code}`,
        });
      }
      // Cập nhật trạng thái hồ sơ thành APPROVED (Đã ghi danh)
      await getRepositories().trainingRegistration.approveApplication(
        application.id,
        "Đã duyệt và đưa vào danh sách lớp",
      );
      setEnrolled(true);
      await qc.invalidateQueries({ queryKey: ["training"] });
      await qc.invalidateQueries({ queryKey: ["training-applications"] });
      toast.success(`Đã đưa ${matched.full_name} vào lớp ${application.classCode ?? ""}`.trim());
      setOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-semibold h-8"
            title="Thêm vào danh sách học viên / đưa vào lớp"
          >
            <UserPlus className="size-3.5" />
            Đưa vào DS lớp
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Đưa vào danh sách học viên</DialogTitle>
          <DialogDescription>
            Hồ sơ {application.code} · lớp {application.classCode ?? "—"} —{" "}
            {application.className ?? "—"}
          </DialogDescription>
        </DialogHeader>

        {/* Bước 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Badge variant={matched ? "secondary" : "default"}>Bước 1</Badge>
            Thêm vào danh sách học viên
          </div>

          {matched ? (
            <div className="rounded-md border p-3 text-sm">
              <div className="mb-1 flex items-center gap-2">
                <Badge variant="secondary">Đã có trong danh sách học viên</Badge>
                <span className="font-mono text-xs text-muted-foreground">{matched.code}</span>
              </div>
              <div className="font-medium">{matched.full_name}</div>
              <div className="text-xs text-muted-foreground">
                {[matched.phone, matched.email].filter(Boolean).join(" • ") || "—"}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="ls-code">Mã học viên *</Label>
                <Input
                  id="ls-code"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ls-name">Họ và tên *</Label>
                <Input
                  id="ls-name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ls-phone">Điện thoại</Label>
                <Input
                  id="ls-phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ls-email">Email</Label>
                <Input
                  id="ls-email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ls-cid">CCCD/CMND</Label>
                <Input
                  id="ls-cid"
                  value={form.citizen_id}
                  onChange={(e) => setForm({ ...form, citizen_id: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ls-job">Chức danh</Label>
                <Input
                  id="ls-job"
                  value={form.job_title}
                  onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Bước 2 */}
        <div className="space-y-2 border-t pt-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Badge variant={matched ? "default" : "outline"}>Bước 2</Badge>
            Ghi danh vào lớp {application.classCode ?? ""}
          </div>
          <p className="text-xs text-muted-foreground">
            {enrolled
              ? "Học viên đã có trong danh sách lớp này."
              : matched
                ? "Học viên đã nằm trong danh sách học viên, có thể ghi danh vào lớp."
                : "Hoàn tất bước 1 trước khi ghi danh vào lớp."}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            Đóng
          </Button>
          {!matched && (
            <Button onClick={createStudent} disabled={busy || students.isLoading}>
              {busy ? "Đang xử lý…" : "Thêm vào danh sách học viên"}
            </Button>
          )}
          {matched && (
            <Button onClick={enrollToClass} disabled={busy || enrolled}>
              {enrolled ? "Đã trong lớp" : busy ? "Đang xử lý…" : "Ghi danh vào lớp"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
