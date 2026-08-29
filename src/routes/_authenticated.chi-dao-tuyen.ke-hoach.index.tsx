import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Column } from "@/components/app/DataTable";
import { CrudListPage } from "@/features/referral/CrudListPage";
import {
  useReferralPlans,
  useSaveReferralPlan,
  useDeleteReferralPlan,
  useReferralUnits,
  type ReferralPlan,
} from "@/features/referral/use-referral";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/ke-hoach/")({
  head: () => ({ meta: [{ title: "Kế hoạch chỉ đạo tuyến" }] }),
  component: Page,
});

const PLAN_STATUSES = [
  { value: "DRAFT", label: "Bản nháp" },
  { value: "UPCOMING", label: "Sắp diễn ra" },
  { value: "ONGOING", label: "Đang thực hiện" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  UPCOMING: "bg-info/10 text-info",
  ONGOING: "bg-warning/15 text-warning-foreground",
  COMPLETED: "bg-success/10 text-success",
  CANCELLED: "bg-destructive/10 text-destructive",
};

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const ctx = useOrganizationContext(user?.id ?? null);
  const tenantId = ctx.data?.primaryTenantId ?? null;
  const listQ = useReferralPlans(tenantId);
  const unitsQ = useReferralUnits(tenantId);
  const saveM = useSaveReferralPlan(tenantId);
  const delM = useDeleteReferralPlan(tenantId);
  const unitOptions = (unitsQ.data ?? []).map((u) => ({ value: u.id, label: u.name }));
  const unitMap = new Map((unitsQ.data ?? []).map((u) => [u.id, u.name]));

  const cols: Column<ReferralPlan>[] = [
    {
      key: "code",
      header: "Mã KH",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "title",
      header: "Tiêu đề",
      cell: (r) => <span className="font-medium">{r.title}</span>,
    },
    {
      key: "unit_id",
      header: t("table.unit"),
      cell: (r) => (r.unit_id ? (unitMap.get(r.unit_id) ?? "—") : "—"),
    },
    { key: "start_date", header: "Bắt đầu", cell: (r) => r.start_date ?? "—" },
    { key: "end_date", header: "Kết thúc", cell: (r) => r.end_date ?? "—" },
    {
      key: "status",
      header: t("table.status"),
      cell: (r) => (
        <Badge className={STATUS_COLORS[r.status] ?? ""} variant="outline">
          {PLAN_STATUSES.find((s) => s.value === r.status)?.label ?? r.status}
        </Badge>
      ),
    },
    {
      key: "detail",
      header: "",
      cell: (r) => (
        <Link
          to="/chi-dao-tuyen/ke-hoach/$id"
          params={{ id: r.id }}
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          Chi tiết <ExternalLink className="h-3 w-3" />
        </Link>
      ),
    },
  ];

  const fields = [
    { name: "code", label: "Mã KH", required: true, colSpan: 1 as const, placeholder: "KH2026-01" },
    {
      name: "status",
      label: t("form.fields.status"),
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "DRAFT",
      options: PLAN_STATUSES,
    },
    { name: "title", label: "Tiêu đề", required: true },
    {
      name: "unit_id",
      label: t("form.fields.unit"),
      type: "select" as const,
      colSpan: 2 as const,
      options: unitOptions,
    },
    { name: "start_date", label: "Bắt đầu", type: "date" as const, colSpan: 1 as const },
    { name: "end_date", label: "Kết thúc", type: "date" as const, colSpan: 1 as const },
    { name: "description", label: "Mô tả", type: "textarea" as const },
  ];

  const toPayload = (v: Record<string, string>) => ({
    code: v.code,
    title: v.title,
    description: v.description || null,
    unit_id: v.unit_id || null,
    start_date: v.start_date || null,
    end_date: v.end_date || null,
    status: v.status as ReferralPlan["status"],
  });

  return (
    <div className="space-y-6">
      <CrudListPage
        title={t("nav.plans")}
        crumbs={[{ label: t("nav.referral") }, { label: t("nav.plans") }]}
        columns={cols}
        rows={listQ.data ?? []}
        isLoading={listQ.isLoading}
        searchKeys={["code", "title"]}
        addFields={fields}
        tenantId={tenantId}
        onCreate={async (v) => {
          await saveM.mutateAsync(toPayload(v));
        }}
        onUpdate={async (id, v) => {
          await saveM.mutateAsync({ id, ...toPayload(v) });
        }}
        onDelete={(id) => delM.mutateAsync(id)}
        transitionEntity="plan"
        statusOptions={PLAN_STATUSES}
        unitOptions={unitOptions}
        dateFilterFields={[
          { value: "start_date", label: "Ngày bắt đầu" },
          { value: "end_date", label: "Ngày kết thúc" },
        ]}
        sortOptions={[
          { value: "newest", label: "Mới nhất", field: "created_at", dir: "desc", kind: "date" },
          { value: "dueSoon", label: "Gần hạn", field: "end_date", dir: "asc", kind: "date" },
          {
            value: "urgency",
            label: "Quá hạn / gần đến hạn",
            field: "end_date",
            dir: "asc",
            kind: "dueUrgency",
            doneStatuses: ["COMPLETED", "CANCELLED"],
          },
        ]}
      />
    </div>
  );
}
