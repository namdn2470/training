import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useLecturerHistory,
  useStudentHistory,
  type TrainingLecturer,
  type TrainingStudent,
  type ClassLecturerRole,
} from "@/features/training/use-training";

function OpenClassButton({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Button
      asChild
      size="sm"
      variant="ghost"
      className="h-7 px-2 text-xs gap-1"
      onClick={onNavigate}
    >
      <Link to="/dao-tao/lop">
        <ExternalLink className="size-3.5" />
        Mở
      </Link>
    </Button>
  );
}

type Field = { label: string; value: ReactNode };

function InfoGrid({ fields }: { fields: Field[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((f, i) => (
        <div key={i} className="space-y-1">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{f.label}</div>
          <div className="text-sm font-medium break-words">{f.value ?? "—"}</div>
        </div>
      ))}
    </div>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1]?.[0]?.toUpperCase() ?? "?";
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={status === "ACTIVE" ? "default" : "secondary"}>
      {status === "ACTIVE" ? "Hoạt động" : "Ngưng"}
    </Badge>
  );
}

const CLASS_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Nháp",
  OPEN: "Mở đăng ký",
  IN_PROGRESS: "Đang diễn ra",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã huỷ",
};

const ROLE_LABEL: Record<ClassLecturerRole, string> = {
  LEAD: "Giảng viên chính",
  ASSISTANT: "Trợ giảng",
  GUEST: "Khách mời",
};

function ClassStatusBadge({ status }: { status: string }) {
  const variant =
    status === "COMPLETED"
      ? "default"
      : status === "IN_PROGRESS"
        ? "secondary"
        : status === "CANCELLED"
          ? "destructive"
          : "outline";
  return <Badge variant={variant}>{CLASS_STATUS_LABEL[status] ?? status}</Badge>;
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="py-10 text-center text-sm text-muted-foreground border rounded-md">{text}</div>
  );
}

// ============ STUDENT ============

function StudentHistory({
  tenantId,
  studentCode,
  onClose,
}: {
  tenantId: string | null;
  studentCode: string;
  onClose?: () => void;
}) {
  const q = useStudentHistory(tenantId, studentCode);
  if (q.isLoading) return <div className="text-sm text-muted-foreground py-6">Đang tải…</div>;
  const results = q.data?.results ?? [];
  const certs = q.data?.certificates ?? [];

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm font-semibold mb-2">
          Lớp đã tham gia{" "}
          <span className="text-muted-foreground font-normal">({results.length})</span>
        </div>
        {results.length === 0 ? (
          <EmptyState text="Chưa có kết quả học tập nào." />
        ) : (
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã lớp</TableHead>
                  <TableHead>Tên lớp</TableHead>
                  <TableHead className="text-right">Điểm</TableHead>
                  <TableHead>Xếp loại</TableHead>
                  <TableHead className="text-right">Điểm danh</TableHead>
                  <TableHead>Kết quả</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.class_code}</TableCell>
                    <TableCell>{r.class_name}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.score ?? "—"}</TableCell>
                    <TableCell>{r.grade ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.attendance_rate != null ? `${Math.round(r.attendance_rate)}%` : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.passed ? "default" : "destructive"}>
                        {r.passed ? "Đạt" : "Không đạt"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <OpenClassButton onNavigate={onClose} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div>
        <div className="text-sm font-semibold mb-2">
          Chứng nhận đã cấp{" "}
          <span className="text-muted-foreground font-normal">({certs.length})</span>
        </div>
        {certs.length === 0 ? (
          <EmptyState text="Chưa có chứng nhận nào." />
        ) : (
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã chứng nhận</TableHead>
                  <TableHead>Lớp</TableHead>
                  <TableHead>Ngày cấp</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {certs.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">{c.code}</TableCell>
                    <TableCell>{c.class_name}</TableCell>
                    <TableCell className="tabular-nums">
                      {c.issued_at ? new Date(c.issued_at).toLocaleDateString("vi-VN") : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={c.status === "ISSUED" ? "default" : "secondary"}>
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <OpenClassButton onNavigate={onClose} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

export function StudentDetailDialog({
  student,
  tenantId,
  open,
  onOpenChange,
}: {
  student: TrainingStudent | null;
  tenantId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  if (!student) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {initials(student.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <DialogTitle className="text-lg">{student.full_name}</DialogTitle>
              <DialogDescription className="flex items-center gap-2">
                <span className="font-mono text-xs">{student.code}</span>
                <StatusBadge status={student.status} />
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <Separator />
        <Tabs defaultValue="profile" className="w-full">
          <TabsList>
            <TabsTrigger value="profile">Thông tin</TabsTrigger>
            <TabsTrigger value="history">Lịch sử đào tạo</TabsTrigger>
          </TabsList>
          <TabsContent value="profile" className="pt-4">
            <InfoGrid
              fields={[
                {
                  label: "Mã học viên",
                  value: <span className="font-mono">{student.code}</span>,
                },
                { label: "Họ và tên", value: student.full_name },
                { label: "Chức danh", value: student.job_title },
                { label: "Email", value: student.email },
                { label: "Điện thoại", value: student.phone },
                { label: "Trạng thái", value: <StatusBadge status={student.status} /> },
              ]}
            />
          </TabsContent>
          <TabsContent value="history" className="pt-4">
            <StudentHistory
              tenantId={tenantId}
              studentCode={student.code}
              onClose={() => onOpenChange(false)}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

// ============ LECTURER ============

function LecturerHistory({
  tenantId,
  lecturerId,
  onClose,
}: {
  tenantId: string | null;
  lecturerId: string;
  onClose?: () => void;
}) {
  const q = useLecturerHistory(tenantId, lecturerId);
  if (q.isLoading) return <div className="text-sm text-muted-foreground py-6">Đang tải…</div>;
  const rows = q.data ?? [];
  const totalHours = rows.reduce((s, r) => s + (r.class.total_hours ?? 0), 0);
  const completedHours = rows
    .filter((r) => r.class.status === "COMPLETED")
    .reduce((s, r) => s + (r.class.total_hours ?? 0), 0);

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground">Tổng số lớp</div>
          <div className="text-xl font-semibold tabular-nums">{rows.length}</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground">Tổng số giờ dạy</div>
          <div className="text-xl font-semibold tabular-nums">{totalHours}h</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground">Giờ đã hoàn thành</div>
          <div className="text-xl font-semibold tabular-nums text-success">{completedHours}h</div>
        </div>
      </div>
      <div className="text-sm font-semibold mb-2">
        Lớp đã / đang giảng dạy{" "}
        <span className="text-muted-foreground font-normal">({rows.length})</span>
      </div>

      {rows.length === 0 ? (
        <EmptyState text="Chưa được phân công lớp nào." />
      ) : (
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã lớp</TableHead>
                <TableHead>Tên lớp</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead className="text-right">Số giờ</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const d = (s: string | null) => (s ? new Date(s).toLocaleDateString("vi-VN") : "—");
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.class.code}</TableCell>
                    <TableCell>{r.class.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{ROLE_LABEL[r.role]}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {d(r.class.start_date)} → {d(r.class.end_date)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.class.total_hours || "—"}
                    </TableCell>
                    <TableCell>
                      <ClassStatusBadge status={r.class.status} />
                    </TableCell>
                    <TableCell>
                      <OpenClassButton onNavigate={onClose} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export function LecturerDetailDialog({
  lecturer,
  tenantId,
  open,
  onOpenChange,
}: {
  lecturer: TrainingLecturer | null;
  tenantId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  if (!lecturer) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              <AvatarFallback className="bg-info/10 text-info font-semibold">
                {initials(lecturer.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <DialogTitle className="text-lg">{lecturer.full_name}</DialogTitle>
              <DialogDescription className="flex items-center gap-2">
                <span className="font-mono text-xs">{lecturer.code}</span>
                <StatusBadge status={lecturer.status} />
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <Separator />
        <Tabs defaultValue="profile" className="w-full">
          <TabsList>
            <TabsTrigger value="profile">Thông tin</TabsTrigger>
            <TabsTrigger value="history">Lịch sử đào tạo</TabsTrigger>
          </TabsList>
          <TabsContent value="profile" className="pt-4">
            <InfoGrid
              fields={[
                {
                  label: "Mã giảng viên",
                  value: <span className="font-mono">{lecturer.code}</span>,
                },
                { label: "Họ và tên", value: lecturer.full_name },
                { label: "Học hàm / học vị", value: lecturer.title },
                { label: "Chuyên khoa", value: lecturer.specialty },
                { label: "Email", value: lecturer.email },
                { label: "Điện thoại", value: lecturer.phone },
                { label: "Trạng thái", value: <StatusBadge status={lecturer.status} /> },
              ]}
            />
          </TabsContent>
          <TabsContent value="history" className="pt-4">
            <LecturerHistory
              tenantId={tenantId}
              lecturerId={lecturer.id}
              onClose={() => onOpenChange(false)}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
