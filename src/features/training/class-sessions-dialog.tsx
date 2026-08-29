import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useSessions,
  useUpsertSession,
  useDeleteSession,
  type SessionStatus,
  type TrainingSessionRow,
} from "@/features/training/use-sessions";

const STATUS_LABEL: Record<string, string> = {
  SCHEDULED: "Đã lên lịch",
  ONGOING: "Đang diễn ra",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã huỷ",
};

type SessionDraft = {
  id?: string;
  session_no: string;
  title: string;
  start_at: string;
  end_at: string;
  location: string;
  status: SessionStatus;
  notes: string;
};

const EMPTY: SessionDraft = {
  session_no: "1",
  title: "",
  start_at: "",
  end_at: "",
  location: "",
  status: "SCHEDULED",
  notes: "",
};

/** Convert ISO -> value for <input type="datetime-local"> */
function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmt(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

export function ClassSessionsDialog({
  tenantId,
  classId,
  className,
  open,
  onOpenChange,
}: {
  tenantId: string | null;
  classId: string | null;
  className: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const list = useSessions(open ? tenantId : null, classId);
  const upsertM = useUpsertSession(tenantId);
  const deleteM = useDeleteSession(tenantId);

  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<SessionDraft>(EMPTY);

  const rows = useMemo(
    () =>
      [...((list.data ?? []) as TrainingSessionRow[])].sort(
        (a, b) => (a.session_no ?? 0) - (b.session_no ?? 0),
      ),
    [list.data],
  );

  function openCreate() {
    setDraft({ ...EMPTY, session_no: String(rows.length + 1) });
    setEditorOpen(true);
  }

  function openEdit(row: TrainingSessionRow) {
    setDraft({
      id: row.id,
      session_no: String(row.session_no ?? 1),
      title: row.title ?? "",
      start_at: toLocalInput(row.start_at),
      end_at: toLocalInput(row.end_at),
      location: row.location ?? "",
      status: (row.status ?? "SCHEDULED") as SessionStatus,
      notes: row.notes ?? "",
    });
    setEditorOpen(true);
  }

  async function submit() {
    if (!classId) return;
    if (!draft.title.trim()) {
      toast.error("Vui lòng nhập tên tiết học.");
      return;
    }
    if (!draft.start_at || !draft.end_at) {
      toast.error("Vui lòng chọn thời gian bắt đầu và kết thúc.");
      return;
    }
    if (new Date(draft.end_at) <= new Date(draft.start_at)) {
      toast.error("Thời gian kết thúc phải sau thời gian bắt đầu.");
      return;
    }
    try {
      await upsertM.mutateAsync({
        id: draft.id,
        class_id: classId,
        session_no: Number(draft.session_no) || 1,
        title: draft.title,
        start_at: new Date(draft.start_at).toISOString(),
        end_at: new Date(draft.end_at).toISOString(),
        location: draft.location || null,
        status: draft.status,
        notes: draft.notes || null,
      });
      toast.success(draft.id ? "Đã cập nhật tiết học." : "Đã thêm tiết học.");
      setEditorOpen(false);
    } catch {
      toast.error("Không lưu được tiết học.");
    }
  }

  async function remove(row: TrainingSessionRow) {
    if (!window.confirm(`Xoá tiết học “${row.title}”?`)) return;
    try {
      await deleteM.mutateAsync(row.id);
      toast.success("Đã xoá tiết học.");
    } catch {
      toast.error("Không xoá được tiết học.");
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tiết học — {className}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Mỗi lớp có thể có nội dung và số tiết khác nhau. Thêm, sửa hoặc xoá từng tiết học
                tại đây.
              </p>
              <Button className="h-10 shrink-0" onClick={openCreate}>
                <Plus className="mr-2 size-4" /> Thêm tiết
              </Button>
            </div>
            {list.isLoading ? (
              <p className="text-sm text-muted-foreground">Đang tải tiết học…</p>
            ) : rows.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Lớp này chưa có tiết học nào.
              </p>
            ) : (
              <ul className="space-y-2">
                {rows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        Tiết {row.session_no ?? "-"} — {row.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {fmt(row.start_at)} → {fmt(row.end_at)}
                        {row.location ? ` · ${row.location}` : ""} ·{" "}
                        {STATUS_LABEL[row.status ?? ""] ?? row.status}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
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
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft.id ? "Sửa tiết học" : "Thêm tiết học"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ses-no">Số thứ tự tiết</Label>
              <Input
                id="ses-no"
                className="h-11"
                inputMode="numeric"
                value={draft.session_no}
                onChange={(e) => setDraft((d) => ({ ...d, session_no: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ses-status">Trạng thái</Label>
              <select
                id="ses-status"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={draft.status}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, status: e.target.value as SessionStatus }))
                }
              >
                {Object.entries(STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ses-title">Tên tiết học *</Label>
              <Input
                id="ses-title"
                className="h-11"
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ses-start">Bắt đầu *</Label>
              <Input
                id="ses-start"
                type="datetime-local"
                className="h-11"
                value={draft.start_at}
                onChange={(e) => setDraft((d) => ({ ...d, start_at: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ses-end">Kết thúc *</Label>
              <Input
                id="ses-end"
                type="datetime-local"
                className="h-11"
                value={draft.end_at}
                onChange={(e) => setDraft((d) => ({ ...d, end_at: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ses-loc">Địa điểm</Label>
              <Input
                id="ses-loc"
                className="h-11"
                value={draft.location}
                onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ses-notes">Ghi chú</Label>
              <Textarea
                id="ses-notes"
                value={draft.notes}
                onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setEditorOpen(false)}>
              Huỷ
            </Button>
            <Button className="h-11" onClick={() => void submit()} disabled={upsertM.isPending}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
