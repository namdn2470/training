import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Eye, Download } from "lucide-react";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { CrudListPage } from "@/features/referral/CrudListPage";
import type { Column } from "@/components/app/DataTable";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StudentDetailDialog } from "@/features/training/PersonDetailDialog";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { exportToCSV, exportToPDF, type ExportColumn } from "@/lib/export-table";
import {
  useStudents,
  useCreateStudent,
  useUpdateStudent,
  useDeleteStudent,
  useStudentLearningStats,
  type TrainingStudent,
  type PersonStatus,
} from "@/features/training/use-training";

export const Route = createFileRoute("/_authenticated/dao-tao/hoc-vien")({
  head: () => ({ meta: [{ title: "Học viên" }] }),
  component: Page,
});

const STATUS_OPTS: { value: PersonStatus; label: string }[] = [
  { value: "ACTIVE", label: "Hoạt động" },
  { value: "INACTIVE", label: "Ngưng" },
];

const COMPLETION_STATUS_OPTS = [
  { value: "completed", label: "Đã hoàn thành" },
  { value: "not_completed", label: "Chưa hoàn thành" },
  { value: "not_achieved", label: "Chưa đạt" },
];

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const list = useStudents(tenantId);
  const createM = useCreateStudent(tenantId);
  const updateM = useUpdateStudent(tenantId);
  const deleteM = useDeleteStudent(tenantId);
  const statsQ = useStudentLearningStats(tenantId);
  const statsMap = new Map((statsQ.data ?? []).map((s) => [s.student_id, s]));

  const [detailRow, setDetailRow] = useState<TrainingStudent | null>(null);

  const cols: Column<TrainingStudent & { id: string; status: string }>[] = [
    {
      key: "code",
      header: "Mã HV",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "full_name",
      header: t("table.name"),
      cell: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {r.full_name.trim().split(" ").slice(-1)[0][0]}
            </AvatarFallback>
          </Avatar>
          <span className="font-medium">{r.full_name}</span>
        </div>
      ),
    },
    { key: "job_title", header: "Chức danh", cell: (r) => r.job_title ?? "—" },
    { key: "email", header: "Email", cell: (r) => r.email ?? "—" },
    { key: "phone", header: "Điện thoại", cell: (r) => r.phone ?? "—" },
    {
      key: "learning_stats",
      header: "Học tập",
      cell: (r) => {
        const s = statsMap.get(r.id);
        if (!s) return <span className="text-muted-foreground text-xs">—</span>;
        const rate = s.total_hours > 0 ? Math.round((s.completed_hours / s.total_hours) * 100) : 0;
        return (
          <div className="text-right tabular-nums">
            <div className="font-semibold">
              {s.total_hours}h · {s.total_sessions} buổi
            </div>
            <div className="text-[11px] text-muted-foreground">
              {s.completed_class_count}/{s.class_count} lớp · {rate}% hoàn thành
            </div>
          </div>
        );
      },
    },
    {
      key: "status",
      header: t("table.status"),
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>
          {STATUS_OPTS.find((s) => s.value === r.status)?.label ?? r.status}
        </Badge>
      ),
    },
  ];

  const rows = (list.data ?? []).map((r) => {
    const s = statsMap.get(r.id);
    const total_hours = s?.total_hours ?? 0;
    const total_sessions = s?.total_sessions ?? 0;
    const completed_class_count = s?.completed_class_count ?? 0;
    const completion_rate =
      total_hours > 0 ? Math.round((s?.completed_hours ?? 0) / total_hours) : 0;
    const class_count = s?.class_count ?? 0;
    const completion_status =
      class_count === 0 || completed_class_count === 0
        ? "not_achieved"
        : completed_class_count === class_count
          ? "completed"
          : "not_completed";
    return {
      ...r,
      total_hours,
      total_sessions,
      completed_class_count,
      completion_rate,
      class_count,
      completion_status,
    };
  }) as (TrainingStudent & {
    id: string;
    status: string;
    total_hours: number;
    total_sessions: number;
    completed_class_count: number;
    completion_rate: number;
    class_count: number;
    completion_status: string;
  })[];

  const jobTitleOptions = Array.from(
    new Set(rows.map((r) => r.job_title).filter((v): v is string => !!v)),
  )
    .sort((a, b) => a.localeCompare(b, "vi"))
    .map((v) => ({ value: v, label: v }));

  type Row = TrainingStudent & {
    id: string;
    status: string;
    total_hours: number;
    total_sessions: number;
    completed_class_count: number;
    class_count: number;
    completion_rate: number;
    completion_status: string;
  };

  const exportColumns: ExportColumn<Row>[] = [
    { header: "Mã HV", value: (r) => r.code },
    { header: "Họ tên", value: (r) => r.full_name },
    { header: "Chức danh", value: (r) => r.job_title ?? "" },
    { header: "Email", value: (r) => r.email ?? "" },
    { header: "Điện thoại", value: (r) => r.phone ?? "" },
    { header: "Tổng giờ học", value: (r) => r.total_hours },
    { header: "Số buổi học", value: (r) => r.total_sessions },
    { header: "Số lớp hoàn thành", value: (r) => r.completed_class_count },
    { header: "Tỷ lệ hoàn thành (%)", value: (r) => r.completion_rate },
    {
      header: "Trạng thái",
      value: (r) => STATUS_OPTS.find((s) => s.value === r.status)?.label ?? r.status,
    },
  ];

  const renderExportButton = (data: Row[]) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={data.length === 0}>
          <Download className="size-4 mr-1.5" />
          Xuất báo cáo học tập
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => exportToCSV(data, exportColumns, "hoc-vien-hoc-tap")}>
          CSV (.csv)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            exportToPDF(data, exportColumns, "hoc-vien-hoc-tap", "Báo cáo học tập của học viên")
          }
        >
          PDF (in / lưu)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <CrudListPage<Row>
        title={t("nav.students")}
        crumbs={[{ label: t("nav.training") }, { label: t("nav.students") }]}
        columns={cols as Column<Row>[]}
        rows={rows}
        isLoading={list.isLoading || statsQ.isLoading}
        searchKeys={["code", "full_name"]}
        searchPlaceholder="Tìm theo mã HV hoặc họ tên..."
        statusOptions={STATUS_OPTS}
        completionStatusOptions={COMPLETION_STATUS_OPTS}
        completionStatusKey="completion_status"
        unitOptions={jobTitleOptions}
        unitFilterKey="job_title"
        unitFilterAllLabel="Tất cả chức danh"
        headerActions={renderExportButton}
        sortOptions={[
          {
            value: "name-asc",
            label: "Họ tên A-Z",
            field: "full_name",
            dir: "asc",
            kind: "string",
          },
          {
            value: "hours-desc",
            label: "Giờ học nhiều nhất",
            field: "total_hours",
            dir: "desc",
            kind: "number",
          },
          {
            value: "sessions-desc",
            label: "Buổi học nhiều nhất",
            field: "total_sessions",
            dir: "desc",
            kind: "number",
          },
          {
            value: "completion-desc",
            label: "Hoàn thành cao nhất",
            field: "completion_rate",
            dir: "desc",
            kind: "number",
          },
        ]}
        tenantId={tenantId}
        onRowClick={(r) => setDetailRow(r)}
        rowExtraActions={(r) => (
          <Button variant="ghost" size="icon" title="Xem chi tiết" onClick={() => setDetailRow(r)}>
            <Eye className="size-4" />
          </Button>
        )}
        addFields={[
          {
            name: "code",
            label: t("form.fields.code"),
            required: true,
            colSpan: 1,
            placeholder: "HV0100",
          },
          { name: "full_name", label: t("form.fields.name"), required: true, colSpan: 2 },
          { name: "job_title", label: "Chức danh", colSpan: 1 },
          { name: "email", label: "Email", colSpan: 1 },
          { name: "phone", label: "Điện thoại", colSpan: 1 },
          { name: "citizen_id", label: "Số CCCD/CMND", colSpan: 1 },
          {
            name: "status",
            label: t("form.fields.status"),
            type: "select",
            colSpan: 1,
            defaultValue: "ACTIVE",
            options: STATUS_OPTS,
          },
        ]}
        onCreate={async (v) => {
          await createM.mutateAsync(v as Partial<TrainingStudent>);
        }}
        onUpdate={async (id, v) => {
          await updateM.mutateAsync({ id, values: v as Partial<TrainingStudent> });
        }}
        onDelete={async (id) => {
          await deleteM.mutateAsync(id);
        }}
      />
      <StudentDetailDialog
        student={detailRow}
        tenantId={tenantId}
        open={!!detailRow}
        onOpenChange={(v) => !v && setDetailRow(null)}
      />
    </>
  );
}
