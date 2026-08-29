import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Column } from "@/components/app/DataTable";
import { CrudListPage } from "@/features/referral/CrudListPage";
import {
  useReferralActivities,
  useSaveReferralActivity,
  useDeleteReferralActivity,
  useReferralUnits,
  useReferralPlans,
  type ReferralActivity,
} from "@/features/referral/use-referral";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/hoat-dong")({
  head: () => ({ meta: [{ title: "Hoạt động chỉ đạo tuyến" }] }),
  component: Page,
});

const TYPES = [
  { value: "SUPERVISION", label: "Giám sát" },
  { value: "TRAINING", label: "Tập huấn" },
  { value: "CONSULTATION", label: "Hội chẩn" },
  { value: "TRANSFER", label: "Chuyển tuyến" },
  { value: "MEETING", label: "Họp" },
  { value: "OTHER", label: "Khác" },
];
const STATUSES = [
  { value: "PLANNED", label: "Đã lên kế hoạch" },
  { value: "IN_PROGRESS", label: "Đang thực hiện" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const STATUS_COLORS: Record<string, string> = {
  PLANNED: "bg-info/10 text-info",
  IN_PROGRESS: "bg-warning/15 text-warning-foreground",
  COMPLETED: "bg-success/10 text-success",
  CANCELLED: "bg-destructive/10 text-destructive",
};

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const ctx = useOrganizationContext(user?.id ?? null);
  const tenantId = ctx.data?.primaryTenantId ?? null;
  const listQ = useReferralActivities(tenantId);
  const unitsQ = useReferralUnits(tenantId);
  const plansQ = useReferralPlans(tenantId);
  const saveM = useSaveReferralActivity(tenantId);
  const delM = useDeleteReferralActivity(tenantId);

  const unitOptions = (unitsQ.data ?? []).map((u) => ({ value: u.id, label: u.name }));
  const planOptions = (plansQ.data ?? []).map((p) => ({
    value: p.id,
    label: `${p.code} — ${p.title}`,
  }));
  const unitMap = new Map((unitsQ.data ?? []).map((u) => [u.id, u.name]));

  const cols: Column<ReferralActivity>[] = [
    {
      key: "title",
      header: "Nội dung",
      cell: (r) => <span className="font-medium">{r.title}</span>,
    },
    {
      key: "activity_type",
      header: "Loại",
      cell: (r) => TYPES.find((x) => x.value === r.activity_type)?.label ?? r.activity_type,
    },
    { key: "activity_date", header: "Ngày", cell: (r) => r.activity_date ?? "—" },
    {
      key: "unit_id",
      header: t("table.unit"),
      cell: (r) => (r.unit_id ? (unitMap.get(r.unit_id) ?? "—") : "—"),
    },
    { key: "performer", header: "Người thực hiện", cell: (r) => r.performer ?? "—" },
    {
      key: "status",
      header: t("table.status"),
      cell: (r) => (
        <Badge className={STATUS_COLORS[r.status] ?? ""} variant="outline">
          {STATUSES.find((s) => s.value === r.status)?.label ?? r.status}
        </Badge>
      ),
    },
  ];

  const fields = [
    { name: "title", label: "Nội dung", required: true },
    {
      name: "activity_type",
      label: "Loại hoạt động",
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "SUPERVISION",
      options: TYPES,
    },
    {
      name: "status",
      label: t("form.fields.status"),
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "PLANNED",
      options: STATUSES,
    },
    { name: "activity_date", label: "Ngày thực hiện", type: "date" as const, colSpan: 1 as const },
    { name: "location", label: "Địa điểm", colSpan: 1 as const },
    {
      name: "unit_id",
      label: t("form.fields.unit"),
      type: "select" as const,
      colSpan: 1 as const,
      options: unitOptions,
    },
    {
      name: "plan_id",
      label: "Kế hoạch",
      type: "select" as const,
      colSpan: 1 as const,
      options: planOptions,
    },
    { name: "performer", label: "Người thực hiện", colSpan: 2 as const },
    { name: "description", label: "Mô tả", type: "textarea" as const },
  ];

  const toPayload = (v: Record<string, string>) => ({
    title: v.title,
    description: v.description || null,
    activity_type: v.activity_type as ReferralActivity["activity_type"],
    activity_date: v.activity_date || null,
    location: v.location || null,
    performer: v.performer || null,
    unit_id: v.unit_id || null,
    plan_id: v.plan_id || null,
    status: v.status as ReferralActivity["status"],
  });

  return (
    <CrudListPage
      title={t("nav.activities")}
      crumbs={[{ label: t("nav.referral") }, { label: t("nav.activities") }]}
      columns={cols}
      rows={listQ.data ?? []}
      isLoading={listQ.isLoading}
      searchKeys={["title", "performer", "location"]}
      addFields={fields}
      tenantId={tenantId}
      onCreate={async (v) => {
        await saveM.mutateAsync(toPayload(v));
      }}
      onUpdate={async (id, v) => {
        await saveM.mutateAsync({ id, ...toPayload(v) });
      }}
      onDelete={(id) => delM.mutateAsync(id)}
      transitionEntity="activity"
      statusOptions={STATUSES}
      unitOptions={unitOptions}
      dateFilterFields={[{ value: "activity_date", label: "Ngày thực hiện" }]}
      sortOptions={[
        { value: "newest", label: "Mới nhất", field: "created_at", dir: "desc", kind: "date" },
        { value: "dueSoon", label: "Gần hạn", field: "activity_date", dir: "asc", kind: "date" },
        {
          value: "urgency",
          label: "Quá hạn / gần đến hạn",
          field: "activity_date",
          dir: "asc",
          kind: "dueUrgency",
          doneStatuses: ["COMPLETED", "CANCELLED"],
        },
      ]}
    />
  );
}
