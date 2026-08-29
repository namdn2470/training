import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Award, Loader2, Save, Trash2, Search, CheckCircle2, History } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DatePicker } from "@/components/app/DatePicker";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { useTrainingClasses } from "@/features/training/use-attendance";
import {
  useClassResults,
  useSaveResult,
  useDeleteResult,
  useIssueCertificate,
  useResultsHistory,
  type ClassResultRow,
  type ResultGrade,
  type ResultsHistoryRow,
} from "@/features/training/use-training";

export const Route = createFileRoute("/_authenticated/dao-tao/ket-qua")({
  head: () => ({ meta: [{ title: "Kết quả đào tạo" }] }),
  component: Page,
});

const GRADE_OPTS: { value: ResultGrade; label: string }[] = [
  { value: "EXCELLENT", label: "Xuất sắc" },
  { value: "GOOD", label: "Giỏi" },
  { value: "AVERAGE", label: "Khá" },
  { value: "PASS", label: "Trung bình" },
  { value: "FAIL", label: "Không đạt" },
];

const PASS_MIN = 5; // điểm >= 5 và tỷ lệ điểm danh >= 80% → đạt (mặc định)
const ATTENDANCE_MIN = 80;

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

  const rowsQ = useClassResults(tenantId, classId);
  const rows = useMemo(() => rowsQ.data ?? [], [rowsQ.data]);
  const saveM = useSaveResult(tenantId, classId, actor);
  const deleteM = useDeleteResult(tenantId, classId, actor);
  const issueM = useIssueCertificate(tenantId, classId);

  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) => r.student_code.toLowerCase().includes(q) || r.student_name.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const [edit, setEdit] = useState<ClassResultRow | null>(null);
  const [issueRow, setIssueRow] = useState<ClassResultRow | null>(null);
  const [expireAt, setExpireAt] = useState("");
  const [rowHistory, setRowHistory] = useState<ClassResultRow | null>(null);
  const [classHistoryOpen, setClassHistoryOpen] = useState(false);
  const rowHistoryQ = useResultsHistory({
    classId,
    enrollmentId: rowHistory?.enrollment_id ?? null,
  });
  const classHistoryQ = useResultsHistory({ classId, enrollmentId: null });

  const summary = useMemo(() => {
    let pass = 0,
      fail = 0,
      finalized = 0,
      certs = 0;
    for (const r of rows) {
      if (r.finalized_at) finalized++;
      if (r.passed) pass++;
      else if (r.result_id) fail++;
      if (r.certificate_id && (r.certificate_status === "ISSUED" || r.certificate_status === "ACTIVE"))
        certs++;
    }
    return { pass, fail, finalized, certs, total: rows.length };
  }, [rows]);

  const onQuickIssue = async (r: ClassResultRow) => {
    setIssueRow(r);
    setExpireAt("");
  };

  const submitIssue = async () => {
    if (!issueRow) return;
    try {
      await issueM.mutateAsync({
        enrollment_id: issueRow.enrollment_id,
        expire_at: expireAt || null,
      });
      toast.success("Đã cấp chứng nhận");
      setIssueRow(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.results")}
        crumbs={[{ label: t("nav.training") }, { label: t("nav.results") }]}
        actions={
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => setClassHistoryOpen(true)}
            disabled={!classId}
          >
            <History className="size-4" /> Lịch sử lớp
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label>Lớp</Label>
            <Select value={classId ?? ""} onValueChange={setClassId}>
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
          <div className="space-y-1.5 md:col-span-2">
            <Label>Tìm học viên</Label>
            <div className="relative">
              <Search className="size-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Mã / tên"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">Tổng: {summary.total}</Badge>
        <Badge variant="outline" className="bg-success/10 text-success">
          Đạt: {summary.pass}
        </Badge>
        <Badge variant="outline" className="bg-destructive/10 text-destructive">
          Không đạt: {summary.fail}
        </Badge>
        <Badge variant="outline" className="bg-info/10 text-info">
          Đã chốt: {summary.finalized}
        </Badge>
        <Badge variant="outline" className="bg-primary/10 text-primary">
          Đã cấp CN: {summary.certs}
        </Badge>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Kết quả học tập</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2.5">Học viên</th>
                <th className="text-right px-4 py-2.5">Điểm</th>
                <th className="text-left px-4 py-2.5">Xếp loại</th>
                <th className="text-right px-4 py-2.5">Điểm danh</th>
                <th className="text-left px-4 py-2.5">Kết quả</th>
                <th className="text-left px-4 py-2.5">Chốt</th>
                <th className="text-left px-4 py-2.5">Chứng nhận</th>
                <th className="text-right px-4 py-2.5 w-40">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rowsQ.isLoading && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!rowsQ.isLoading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                    Chưa có dữ liệu
                  </td>
                </tr>
              )}
              {filtered.map((r) => {
                const eligible =
                  !!r.finalized_at &&
                  r.passed &&
                  !(r.certificate_id && (r.certificate_status === "ISSUED" || r.certificate_status === "ACTIVE"));
                return (
                  <tr key={r.enrollment_id} className="border-t border-border">
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-xs text-muted-foreground mr-2">
                        {r.student_code}
                      </span>
                      <span className="font-medium">{r.student_name}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.score ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      {GRADE_OPTS.find((g) => g.value === r.grade)?.label ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {r.attendance_rate != null ? (
                        `${r.attendance_rate}%`
                      ) : r.attendance_computed != null ? (
                        <span className="text-muted-foreground italic">
                          ≈{r.attendance_computed}%
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {r.result_id ? (
                        <Badge
                          variant={r.passed ? "default" : "secondary"}
                          className={
                            r.passed
                              ? "bg-success/10 text-success"
                              : "bg-destructive/10 text-destructive"
                          }
                        >
                          {r.passed ? "Đạt" : "Không đạt"}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">Chưa nhập</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {r.finalized_at ? (
                        <Badge variant="outline" className="bg-info/10 text-info">
                          Đã chốt
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {r.certificate_code ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-xs">{r.certificate_code}</span>
                          <Badge variant="outline" className="w-fit">
                            {r.certificate_status}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="outline" onClick={() => setEdit(r)}>
                          Nhập
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Lịch sử"
                          onClick={() => setRowHistory(r)}
                        >
                          <History className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Cấp chứng nhận"
                          disabled={!eligible || issueM.isPending}
                          onClick={() => onQuickIssue(r)}
                        >
                          <Award className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Edit result dialog */}
      {edit && (
        <EditResultDialog
          row={edit}
          open={!!edit}
          onOpenChange={(v) => !v && setEdit(null)}
          onSave={async (values) => {
            try {
              const out = await saveM.mutateAsync({
                enrollment_id: edit.enrollment_id,
                student_id: edit.student_id,
                result_id: edit.result_id,
                score: values.score,
                grade: values.grade,
                attendance_rate: values.attendance_rate,
                passed: values.passed,
                note: values.note,
                finalize: values.finalize,
                previous: {
                  score: edit.score,
                  grade: edit.grade,
                  attendance_rate: edit.attendance_rate,
                  passed: edit.passed,
                  note: edit.note,
                  finalized_at: edit.finalized_at,
                },
              });
              if (out.certificateId) toast.success("Đã lưu kết quả và cấp chứng nhận");
              else toast.success("Đã lưu kết quả");
              setEdit(null);
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
          onDelete={
            edit.result_id
              ? async () => {
                  if (!window.confirm("Xoá kết quả học viên này?")) return;
                  try {
                    await deleteM.mutateAsync({
                      result_id: edit.result_id!,
                      enrollment_id: edit.enrollment_id,
                      student_id: edit.student_id,
                      previous: {
                        score: edit.score,
                        grade: edit.grade,
                        attendance_rate: edit.attendance_rate,
                        passed: edit.passed,
                        note: edit.note,
                        finalized_at: edit.finalized_at,
                      },
                    });
                    toast.success("Đã xoá");
                    setEdit(null);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }
              : undefined
          }
          saving={saveM.isPending}
        />
      )}

      {/* Issue certificate dialog */}
      <Dialog open={!!issueRow} onOpenChange={(v) => !v && setIssueRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cấp chứng nhận</DialogTitle>
            <DialogDescription>
              {issueRow?.student_code} — {issueRow?.student_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Ngày hết hạn (tuỳ chọn)</Label>
            <DatePicker value={expireAt} onChange={setExpireAt} />
            <p className="text-xs text-muted-foreground">
              Chứng nhận sẽ được sinh với mã và mã băm SHA-256 để xác minh.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIssueRow(null)}>
              Huỷ
            </Button>
            <Button onClick={submitIssue} disabled={issueM.isPending}>
              {issueM.isPending ? (
                <Loader2 className="size-4 animate-spin mr-2" />
              ) : (
                <CheckCircle2 className="size-4 mr-2" />
              )}
              Cấp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rowHistory} onOpenChange={(v) => !v && setRowHistory(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lịch sử kết quả — {rowHistory?.student_name}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <ResultsHistoryList rows={rowHistoryQ.data ?? []} loading={rowHistoryQ.isLoading} />
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <Dialog open={classHistoryOpen} onOpenChange={setClassHistoryOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Lịch sử kết quả — lớp (200 bản ghi gần nhất)</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <ResultsHistoryList
              rows={classHistoryQ.data ?? []}
              loading={classHistoryQ.isLoading}
              showStudent
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResultsHistoryList({
  rows,
  loading,
  showStudent,
}: {
  rows: ResultsHistoryRow[];
  loading: boolean;
  showStudent?: boolean;
}) {
  if (loading) return <div className="p-6 text-center text-muted-foreground">Đang tải...</div>;
  if (!rows.length)
    return <div className="p-6 text-center text-muted-foreground">Chưa có lịch sử</div>;
  const fmt = (v: unknown) => (v == null || v === "" ? "—" : String(v));
  return (
    <div className="divide-y">
      {rows.map((h) => (
        <div key={h.id} className="py-3 px-1 flex flex-col gap-1 text-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="uppercase text-[10px]">
              {h.action}
            </Badge>
            {showStudent && (
              <span className="text-xs font-mono text-muted-foreground">
                {h.enrollment_id.slice(0, 8)}
              </span>
            )}
            <span className="ml-auto text-xs text-muted-foreground">
              {new Date(h.created_at).toLocaleString("vi-VN")}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
            <div>
              <span className="text-muted-foreground">Điểm:</span> {fmt(h.previous_score)} →{" "}
              <b>{fmt(h.new_score)}</b>
            </div>
            <div>
              <span className="text-muted-foreground">Xếp loại:</span> {fmt(h.previous_grade)} →{" "}
              <b>{fmt(h.new_grade)}</b>
            </div>
            <div>
              <span className="text-muted-foreground">Điểm danh:</span>{" "}
              {fmt(h.previous_attendance_rate)}% → <b>{fmt(h.new_attendance_rate)}%</b>
            </div>
            <div>
              <span className="text-muted-foreground">Đạt:</span>{" "}
              {h.previous_passed == null ? "—" : h.previous_passed ? "Có" : "Không"} →{" "}
              <b>{h.new_passed == null ? "—" : h.new_passed ? "Có" : "Không"}</b>
            </div>
            {(h.previous_note || h.new_note) && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Ghi chú:</span> {fmt(h.previous_note)} →{" "}
                <b>{fmt(h.new_note)}</b>
              </div>
            )}
          </div>
          <div className="text-xs text-muted-foreground">bởi {h.actor_email ?? "hệ thống"}</div>
        </div>
      ))}
    </div>
  );
}

function EditResultDialog({
  row,
  open,
  onOpenChange,
  onSave,
  onDelete,
  saving,
}: {
  row: ClassResultRow;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (v: {
    score: number | null;
    grade: ResultGrade | null;
    attendance_rate: number | null;
    passed: boolean;
    note: string | null;
    finalize: boolean;
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
  saving: boolean;
}) {
  const [score, setScore] = useState(row.score?.toString() ?? "");
  const [grade, setGrade] = useState<ResultGrade | "">(row.grade ?? "");
  const [attRate, setAttRate] = useState(
    row.attendance_rate?.toString() ?? row.attendance_computed?.toString() ?? "",
  );
  const [passed, setPassed] = useState(row.passed);
  const [note, setNote] = useState(row.note ?? "");
  const [finalize, setFinalize] = useState(!!row.finalized_at || row.passed);

  // Auto-suggest pass based on score + attendance
  const scoreNum = score ? Number(score) : null;
  const attNum = attRate ? Number(attRate) : null;
  const autoPass =
    scoreNum != null && attNum != null && scoreNum >= PASS_MIN && attNum >= ATTENDANCE_MIN;

  useEffect(() => {
    if (scoreNum != null && attNum != null) {
      setPassed(autoPass);
      if (autoPass) setFinalize(true);
    }
  }, [scoreNum, attNum, autoPass]);

  const submit = () =>
    onSave({
      score: scoreNum,
      grade: (grade || null) as ResultGrade | null,
      attendance_rate: attNum,
      passed,
      note: note.trim() || null,
      finalize,
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kết quả — {row.student_name}</DialogTitle>
          <DialogDescription>
            {row.student_code} · Điểm danh thực tế:{" "}
            {row.attendance_computed != null ? `${row.attendance_computed}%` : "chưa có"}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Điểm (0–100)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Xếp loại</Label>
            <Select value={grade} onValueChange={(v) => setGrade(v as ResultGrade)}>
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {GRADE_OPTS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tỷ lệ điểm danh %</Label>
            <Input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={attRate}
              onChange={(e) => setAttRate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Kết quả</Label>
            <div className="flex items-center gap-2 h-10">
              <Checkbox checked={passed} onCheckedChange={(v) => setPassed(!!v)} />
              <span className="text-sm">
                Đạt{" "}
                {autoPass && !passed && (
                  <span className="text-xs text-muted-foreground">(gợi ý)</span>
                )}
              </span>
            </div>
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Ghi chú</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <Checkbox checked={finalize} onCheckedChange={(v) => setFinalize(!!v)} />
            <span className="text-sm">Chốt kết quả (cho phép cấp chứng nhận)</span>
          </div>
        </div>
        <DialogFooter className="gap-2">
          {onDelete && (
            <Button variant="ghost" onClick={onDelete} className="mr-auto text-destructive">
              <Trash2 className="size-4 mr-2" /> Xoá
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? (
              <Loader2 className="size-4 animate-spin mr-2" />
            ) : (
              <Save className="size-4 mr-2" />
            )}
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
