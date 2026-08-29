import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Eye, Download } from "lucide-react";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { CrudListPage } from "@/features/referral/CrudListPage";
import type { Column } from "@/components/app/DataTable";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LecturerDetailDialog } from "@/features/training/PersonDetailDialog";
import { exportToCSV, exportToXLSX, type ExportColumn } from "@/lib/export-table";
import {
  useLecturers,
  useCreateLecturer,
  useUpdateLecturer,
  useDeleteLecturer,
  useLecturerTeachingHours,
  type TrainingLecturer,
  type PersonStatus,
} from "@/features/training/use-training";
import { useReferenceItems } from "@/features/reference/use-reference-items";

export const Route = createFileRoute("/_authenticated/dao-tao/giang-vien")({
  head: () => ({ meta: [{ title: "Giảng viên" }] }),
  component: Page,
});

const STATUS_OPTS: { value: PersonStatus; label: string }[] = [
  { value: "ACTIVE", label: "Hoạt động" },
  { value: "INACTIVE", label: "Ngưng" },
];

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const list = useLecturers(tenantId);
  const createM = useCreateLecturer(tenantId);
  const updateM = useUpdateLecturer(tenantId);
  const deleteM = useDeleteLecturer(tenantId);

  const [detailRow, setDetailRow] = useState<TrainingLecturer | null>(null);
  const hoursQ = useLecturerTeachingHours(tenantId);
  const hoursMap = new Map((hoursQ.data ?? []).map((h) => [h.lecturer_id, h]));

  const titleItems = useReferenceItems("role");
  const specialtyItems = useReferenceItems("specialty");
  const toOptions = (items: { name: string; status: string }[] | undefined) =>
    (items ?? [])
      .filter((i) => i.status === "ACTIVE")
      .map((i) => ({ value: i.name, label: i.name }));

  const cols: Column<TrainingLecturer & { id: string; status: string }>[] = [
    {
      key: "code",
      header: "Mã GV",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "full_name",
      header: t("table.name"),
      cell: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="size-8">
            <AvatarFallback className="bg-info/10 text-info text-xs font-semibold">
              {r.full_name.trim().split(" ").slice(-1)[0][0]}
            </AvatarFallback>
          </Avatar>
          <span className="font-medium">{r.full_name}</span>
        </div>
      ),
    },
    { key: "title", header: "Học hàm/vị", cell: (r) => r.title ?? "—" },
    { key: "specialty", header: "Chuyên khoa", cell: (r) => r.specialty ?? "—" },
    { key: "email", header: "Email", cell: (r) => r.email ?? "—" },
    {
      key: "teaching_hours",
      header: "Số giờ dạy",
      cell: (r) => {
        const h = hoursMap.get(r.id);
        if (!h) return <span className="text-muted-foreground text-xs">—</span>;
        return (
          <div className="text-right tabular-nums">
            <div className="font-semibold">{h.total_hours}h</div>
            <div className="text-[11px] text-muted-foreground">
              {h.class_count} lớp · {h.completed_hours}h hoàn thành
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
    const h = hoursMap.get(r.id);
    return {
      ...r,
      total_hours: h?.total_hours ?? 0,
      class_count: h?.class_count ?? 0,
      completed_hours: h?.completed_hours ?? 0,
    };
  }) as (TrainingLecturer & {
    id: string;
    status: string;
    total_hours: number;
    class_count: number;
    completed_hours: number;
  })[];

  const specialtyFilterOptions = Array.from(
    new Set(rows.map((r) => r.specialty).filter((v): v is string => !!v)),
  )
    .sort((a, b) => a.localeCompare(b, "vi"))
    .map((v) => ({ value: v, label: v }));

  const exportColumns: ExportColumn<(typeof rows)[number]>[] = [
    { header: "Mã GV", value: (r) => r.code },
    { header: "Họ tên", value: (r) => r.full_name },
    { header: "Học hàm/vị", value: (r) => r.title ?? "" },
    { header: "Chuyên khoa", value: (r) => r.specialty ?? "" },
    { header: "Email", value: (r) => r.email ?? "" },
    { header: "Điện thoại", value: (r) => r.phone ?? "" },
    { header: "Tổng giờ dạy", value: (r) => r.total_hours },
    { header: "Giờ đã hoàn thành", value: (r) => r.completed_hours },
    { header: "Số lớp", value: (r) => r.class_count },
    {
      header: "Trạng thái",
      value: (r) => STATUS_OPTS.find((s) => s.value === r.status)?.label ?? r.status,
    },
  ];

  const exportButton = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={rows.length === 0}>
          <Download className="size-4 mr-1.5" />
          Xuất file
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => exportToXLSX(rows, exportColumns, "giang-vien", "Giảng viên")}
        >
          Excel (.xlsx)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportToCSV(rows, exportColumns, "giang-vien")}>
          CSV (.csv)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <CrudListPage<TrainingLecturer & { id: string; status: string }>
        title={t("nav.lecturers")}
        crumbs={[{ label: t("nav.training") }, { label: t("nav.lecturers") }]}
        columns={cols}
        rows={rows}
        isLoading={list.isLoading}
        searchKeys={["code", "full_name", "specialty", "title", "email", "phone"]}
        statusOptions={STATUS_OPTS}
        unitOptions={specialtyFilterOptions}
        unitFilterKey="specialty"
        unitFilterAllLabel="Tất cả chuyên khoa"
        sortOptions={[
          {
            value: "name_asc",
            label: "Họ tên A-Z",
            field: "full_name",
            dir: "asc",
            kind: "string",
          },
          {
            value: "hours_desc",
            label: "Giờ dạy nhiều nhất",
            field: "total_hours",
            dir: "desc",
            kind: "number",
          },
          {
            value: "classes_desc",
            label: "Số lớp nhiều nhất",
            field: "class_count",
            dir: "desc",
            kind: "number",
          },
        ]}
        tenantId={tenantId}
        headerActions={exportButton}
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
            placeholder: "GV010",
          },
          { name: "full_name", label: t("form.fields.name"), required: true, colSpan: 2 },
          {
            name: "title",
            label: "Học hàm/vị",
            type: "select",
            colSpan: 1,
            placeholder: "Chọn từ danh mục",
            options: toOptions(titleItems.data),
          },
          {
            name: "specialty",
            label: "Chuyên khoa",
            type: "select",
            colSpan: 1,
            placeholder: "Chọn từ danh mục",
            options: toOptions(specialtyItems.data),
          },
          { name: "email", label: "Email", colSpan: 1 },
          { name: "phone", label: "Điện thoại", colSpan: 1 },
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
          await createM.mutateAsync(v as Partial<TrainingLecturer>);
        }}
        onUpdate={async (id, v) => {
          await updateM.mutateAsync({ id, values: v as Partial<TrainingLecturer> });
        }}
        onDelete={async (id) => {
          await deleteM.mutateAsync(id);
        }}
      />
      <LecturerDetailDialog
        lecturer={detailRow}
        tenantId={tenantId}
        open={!!detailRow}
        onOpenChange={(v) => !v && setDetailRow(null)}
      />
    </>
  );
}
