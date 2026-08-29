import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CheckCircle2, History, Search, Trash2, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { DatePicker } from "@/components/app/DatePicker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useTrainingClasses,
  useAttendanceRoster,
  useSaveAttendance,
  useDeleteAttendance,
  useAttendanceHistory,
  type AttendanceStatus,
  type RosterRow,
} from "@/features/training/use-attendance";

export const Route = createFileRoute("/_authenticated/dao-tao/diem-danh")({
  head: () => ({ meta: [{ title: "Điểm danh" }] }),
  component: Page,
});

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; tone: string }[] = [
  {
    value: "PRESENT",
    label: "Có mặt",
    tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  {
    value: "ABSENT",
    label: "Vắng",
    tone: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
  {
    value: "LATE",
    label: "Trễ",
    tone: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  {
    value: "EXCUSED",
    label: "Có phép",
    tone: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  },
];

function statusMeta(s: AttendanceStatus | null) {
  return STATUS_OPTIONS.find((o) => o.value === s);
}

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const actor = { id: user?.id ?? null, email: user?.email ?? "system" };
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const classesQ = useTrainingClasses(tenantId);
  const classes = useMemo(() => classesQ.data ?? [], [classesQ.data]);

  const [classId, setClassId] = useState<string | null>(null);
  useEffect(() => {
    if (!classId && classes.length) setClassId(classes[0].id);
  }, [classId, classes]);
  const selectedClass = classes.find((c) => c.id === classId) ?? null;

  const [sessionNumber, setSessionNumber] = useState(1);
  const [sessionDate, setSessionDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );

  const rosterQ = useAttendanceRoster(tenantId, classId, sessionNumber);
  const saveMut = useSaveAttendance(tenantId, classId, sessionNumber, actor);
  const deleteMut = useDeleteAttendance(tenantId, classId, sessionNumber, actor);

  // Local edit buffer keyed by enrollment_id
  const [edits, setEdits] = useState<Record<string, { status: AttendanceStatus; note: string }>>(
    {},
  );
  useEffect(() => {
    // reset local buffer whenever server roster changes
    if (rosterQ.data) {
      const next: Record<string, { status: AttendanceStatus; note: string }> = {};
      for (const r of rosterQ.data) {
        next[r.enrollment_id] = {
          status: r.status ?? "PRESENT",
          note: r.note ?? "",
        };
      }
      setEdits(next);
    }
  }, [rosterQ.data]);

  const [q, setQ] = useState("");
  const filteredRoster = useMemo(() => {
    const rows = rosterQ.data ?? [];
    const qq = q.trim().toLowerCase();
    if (!qq) return rows;
    return rows.filter(
      (r) =>
        r.student_name.toLowerCase().includes(qq) ||
        r.student_code.toLowerCase().includes(qq) ||
        (r.student_unit ?? "").toLowerCase().includes(qq),
    );
  }, [rosterQ.data, q]);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyEnrollment, setHistoryEnrollment] = useState<RosterRow | null>(null);
  const historyQ = useAttendanceHistory({
    classId,
    sessionNumber: historyEnrollment ? sessionNumber : null,
    enrollmentId: historyEnrollment?.enrollment_id ?? null,
  });

  const [classHistoryOpen, setClassHistoryOpen] = useState(false);
  const classHistoryQ = useAttendanceHistory({
    classId,
    sessionNumber: null,
    enrollmentId: null,
  });

  const sessionOptions = Array.from(
    { length: Math.max(1, selectedClass?.total_sessions ?? 10) },
    (_, i) => i + 1,
  );

  const setRow = (id: string, patch: Partial<{ status: AttendanceStatus; note: string }>) =>
    setEdits((p) => ({ ...p, [id]: { ...p[id], ...patch } }));

  const bulk = (status: AttendanceStatus) => {
    setEdits((p) => {
      const next = { ...p };
      for (const r of filteredRoster) next[r.enrollment_id] = { ...next[r.enrollment_id], status };
      return next;
    });
  };

  const onSave = async () => {
    if (!tenantId || !classId) return;
    const rows = (rosterQ.data ?? []).map((r) => {
      const cur = edits[r.enrollment_id];
      return {
        enrollment_id: r.enrollment_id,
        student_id: r.student_id,
        status: cur?.status ?? "PRESENT",
        note: cur?.note?.trim() ? cur.note.trim() : null,
        previous_attendance_id: r.attendance_id,
        previous_status: r.status,
        previous_note: r.note,
      };
    });
    try {
      await saveMut.mutateAsync({ sessionDate, rows });
      toast.success("Đã lưu điểm danh");
    } catch (e) {
      toast.error((e as Error).message || "Lỗi khi lưu");
    }
  };

  const onDelete = async (r: RosterRow) => {
    if (!r.attendance_id) return;
    if (!confirm(`Xóa điểm danh của ${r.student_name} cho buổi ${sessionNumber}?`)) return;
    try {
      await deleteMut.mutateAsync(r);
      toast.success("Đã xóa điểm danh");
    } catch (e) {
      toast.error((e as Error).message || "Lỗi khi xóa");
    }
  };

  const summary = useMemo(() => {
    const s = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 } as Record<AttendanceStatus, number>;
    for (const r of rosterQ.data ?? []) {
      const cur = edits[r.enrollment_id]?.status ?? r.status ?? "PRESENT";
      s[cur]++;
    }
    return s;
  }, [rosterQ.data, edits]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.attendance")}
        crumbs={[{ label: t("nav.training") }, { label: t("nav.attendance") }]}
        actions={
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-2"
              onClick={() => setClassHistoryOpen(true)}
            >
              <History className="size-4" />
              Lịch sử lớp
            </Button>
            <Button
              size="sm"
              className="gap-2"
              onClick={onSave}
              disabled={saveMut.isPending || !classId}
            >
              {saveMut.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Lưu điểm danh
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label>Lớp</Label>
            <Select value={classId ?? ""} onValueChange={(v) => setClassId(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn lớp" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Buổi</Label>
            <Select
              value={String(sessionNumber)}
              onValueChange={(v) => setSessionNumber(parseInt(v, 10))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sessionOptions.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    Buổi {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Ngày</Label>
            <DatePicker value={sessionDate} onChange={setSessionDate} />
          </div>
          <div className="space-y-1.5">
            <Label>Tra cứu học viên</Label>
            <div className="relative">
              <Search className="size-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tên / mã / đơn vị..."
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 items-center">
        {STATUS_OPTIONS.map((o) => (
          <Badge key={o.value} variant="outline" className={o.tone}>
            {o.label}: {summary[o.value]}
          </Badge>
        ))}
        <div className="ml-auto flex gap-2">
          {STATUS_OPTIONS.map((o) => (
            <Button key={o.value} size="sm" variant="outline" onClick={() => bulk(o.value)}>
              Tất cả: {o.label}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {selectedClass ? `${selectedClass.code} — ${selectedClass.name}` : "Danh sách học viên"}
            {" · "}
            <span className="text-muted-foreground font-normal">Buổi {sessionNumber}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {rosterQ.isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Đang tải...</div>
          ) : filteredRoster.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">Chưa có học viên</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2.5">Mã HV</th>
                  <th className="text-left px-4 py-2.5">Họ tên</th>
                  <th className="text-left px-4 py-2.5">Đơn vị</th>
                  <th className="text-left px-4 py-2.5 w-40">Trạng thái</th>
                  <th className="text-left px-4 py-2.5">Ghi chú</th>
                  <th className="text-right px-4 py-2.5 w-32">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredRoster.map((r) => {
                  const cur = edits[r.enrollment_id];
                  const meta = statusMeta(cur?.status ?? r.status);
                  return (
                    <tr key={r.enrollment_id} className="border-t border-border">
                      <td className="px-4 py-2 font-mono text-xs font-semibold">
                        {r.student_code}
                      </td>
                      <td className="px-4 py-2 font-medium">
                        {r.student_name}
                        {r.attendance_id ? null : (
                          <span className="ml-2 text-[10px] uppercase text-muted-foreground">
                            chưa lưu
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">{r.student_unit ?? "—"}</td>
                      <td className="px-4 py-2">
                        <Select
                          value={cur?.status ?? "PRESENT"}
                          onValueChange={(v) =>
                            setRow(r.enrollment_id, { status: v as AttendanceStatus })
                          }
                        >
                          <SelectTrigger className={`h-8 ${meta?.tone ?? ""}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          value={cur?.note ?? ""}
                          onChange={(e) => setRow(r.enrollment_id, { note: e.target.value })}
                          placeholder="—"
                          className="h-8"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Lịch sử"
                            onClick={() => {
                              setHistoryEnrollment(r);
                              setHistoryOpen(true);
                            }}
                          >
                            <History className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Xóa điểm danh"
                            disabled={!r.attendance_id || deleteMut.isPending}
                            onClick={() => onDelete(r)}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Per-student history */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Lịch sử điểm danh — {historyEnrollment?.student_name} · Buổi {sessionNumber}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <HistoryList rows={historyQ.data ?? []} loading={historyQ.isLoading} />
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Class-wide history */}
      <Dialog open={classHistoryOpen} onOpenChange={setClassHistoryOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Lịch sử điểm danh — {selectedClass?.name ?? "Lớp"} (200 bản ghi gần nhất)
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <HistoryList
              rows={classHistoryQ.data ?? []}
              loading={classHistoryQ.isLoading}
              showSession
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function HistoryList({
  rows,
  loading,
  showSession,
}: {
  rows: Array<{
    id: string;
    action: string;
    session_number: number;
    previous_status: AttendanceStatus | null;
    new_status: AttendanceStatus | null;
    previous_note: string | null;
    new_note: string | null;
    actor_email: string | null;
    created_at: string;
  }>;
  loading: boolean;
  showSession?: boolean;
}) {
  if (loading) return <div className="p-6 text-center text-muted-foreground">Đang tải...</div>;
  if (!rows.length)
    return <div className="p-6 text-center text-muted-foreground">Chưa có lịch sử</div>;
  return (
    <div className="divide-y">
      {rows.map((h) => {
        const prev = statusMeta(h.previous_status);
        const nxt = statusMeta(h.new_status);
        return (
          <div key={h.id} className="py-3 px-1 flex flex-col gap-1 text-sm">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="uppercase text-[10px]">
                {h.action}
              </Badge>
              {showSession && (
                <span className="text-xs text-muted-foreground">Buổi {h.session_number}</span>
              )}
              {prev && (
                <Badge variant="outline" className={prev.tone}>
                  {prev.label}
                </Badge>
              )}
              {(prev || nxt) && <span className="text-muted-foreground">→</span>}
              {nxt && (
                <Badge variant="outline" className={nxt.tone}>
                  {nxt.label}
                </Badge>
              )}
              <span className="ml-auto text-xs text-muted-foreground">
                {new Date(h.created_at).toLocaleString("vi-VN")}
              </span>
            </div>
            {(h.previous_note || h.new_note) && (
              <div className="text-xs text-muted-foreground">
                {h.previous_note && <span>Cũ: "{h.previous_note}" </span>}
                {h.new_note && <span>· Mới: "{h.new_note}"</span>}
              </div>
            )}
            <div className="text-xs text-muted-foreground">bởi {h.actor_email ?? "hệ thống"}</div>
          </div>
        );
      })}
    </div>
  );
}
