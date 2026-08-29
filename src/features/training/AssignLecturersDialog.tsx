import { useState } from "react";
import { Users, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  useClassLecturers,
  useLecturers,
  useAssignLecturer,
  useUpdateClassLecturerRole,
  useUnassignLecturer,
  type ClassLecturerRole,
} from "./use-training";

const ROLE_OPTS: { value: ClassLecturerRole; label: string }[] = [
  { value: "LEAD", label: "Chủ nhiệm" },
  { value: "ASSISTANT", label: "Trợ giảng" },
  { value: "GUEST", label: "Khách mời" },
];

const roleLabel = (r: ClassLecturerRole) => ROLE_OPTS.find((o) => o.value === r)?.label ?? r;

export function AssignLecturersDialog({
  tenantId,
  classId,
  className,
}: {
  tenantId: string | null;
  classId: string;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [pickLecturer, setPickLecturer] = useState<string>("");
  const [pickRole, setPickRole] = useState<ClassLecturerRole>("LEAD");

  const assignments = useClassLecturers(tenantId, open ? classId : null);
  const allLecturers = useLecturers(open ? tenantId : null);
  const assignM = useAssignLecturer(tenantId, classId);
  const updateM = useUpdateClassLecturerRole(tenantId, classId);
  const removeM = useUnassignLecturer(tenantId, classId);

  const assignedIds = new Set((assignments.data ?? []).map((a) => a.lecturer_id));
  const available = (allLecturers.data ?? []).filter(
    (l) => l.status === "ACTIVE" && !assignedIds.has(l.id),
  );

  const submit = async () => {
    if (!pickLecturer) {
      toast.error("Chọn giảng viên");
      return;
    }
    try {
      await assignM.mutateAsync({ lecturer_id: pickLecturer, role: pickRole });
      toast.success("Đã phân công");
      setPickLecturer("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Phân công giảng viên">
          <Users className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Phân công giảng viên</DialogTitle>
          <DialogDescription>{className}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-[1fr_180px_auto] gap-2 items-end">
          <div>
            <Label className="text-xs">Giảng viên</Label>
            <Select value={pickLecturer} onValueChange={setPickLecturer}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn giảng viên..." />
              </SelectTrigger>
              <SelectContent>
                {available.length === 0 && (
                  <div className="px-2 py-1 text-xs text-muted-foreground">
                    Không còn giảng viên khả dụng
                  </div>
                )}
                {available.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.code} — {l.full_name}
                    {l.title ? ` (${l.title})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Vai trò</Label>
            <Select value={pickRole} onValueChange={(v) => setPickRole(v as ClassLecturerRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={submit} disabled={assignM.isPending}>
            Thêm
          </Button>
        </div>

        <div className="mt-3 space-y-1 max-h-[360px] overflow-auto">
          {assignments.isLoading && (
            <div className="text-sm text-muted-foreground p-4 text-center">Đang tải...</div>
          )}
          {!assignments.isLoading && (assignments.data ?? []).length === 0 && (
            <div className="text-sm text-muted-foreground p-4 text-center">
              Chưa phân công giảng viên
            </div>
          )}
          {(assignments.data ?? []).map((a) => (
            <div key={a.id} className="flex items-center gap-2 rounded-md border p-2">
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">
                  <span className="font-mono text-xs text-muted-foreground mr-2">
                    {a.lecturer.code}
                  </span>
                  {a.lecturer.full_name}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {[a.lecturer.title, a.lecturer.specialty].filter(Boolean).join(" • ") || "—"}
                </div>
              </div>
              <Select
                value={a.role}
                onValueChange={async (v) => {
                  try {
                    await updateM.mutateAsync({ id: a.id, role: v as ClassLecturerRole });
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                <SelectTrigger className="w-[140px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                {roleLabel(a.role)}
              </Badge>
              <Button
                variant="ghost"
                size="icon"
                title="Gỡ phân công"
                onClick={async () => {
                  if (!window.confirm("Gỡ phân công giảng viên này?")) return;
                  try {
                    await removeM.mutateAsync(a.id);
                    toast.success("Đã gỡ");
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
