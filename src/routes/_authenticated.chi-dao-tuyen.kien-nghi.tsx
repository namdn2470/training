import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Column } from "@/components/app/DataTable";
import { CrudListPage } from "@/features/referral/CrudListPage";
import {
  useReferralRecommendations,
  useSaveReferralRecommendation,
  useDeleteReferralRecommendation,
  useReferralUnits,
  useReferralPlans,
  type ReferralRecommendation,
} from "@/features/referral/use-referral";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/kien-nghi")({
  head: () => ({ meta: [{ title: "Kiến nghị" }] }),
  component: Page,
});

const STATUSES = [
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "PROCESSING", label: "Đang xử lý" },
  { value: "RESOLVED", label: "Đã xử lý" },
  { value: "OVERDUE", label: "Quá hạn" },
  { value: "REJECTED", label: "Từ chối" },
];
const PRIORITIES = [
  { value: "LOW", label: "Thấp" },
  { value: "MEDIUM", label: "Trung bình" },
  { value: "HIGH", label: "Cao" },
  { value: "URGENT", label: "Khẩn cấp" },
];
const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-muted text-muted-foreground",
  PROCESSING: "bg-info/10 text-info",
  RESOLVED: "bg-success/10 text-success",
  OVERDUE: "bg-destructive/10 text-destructive",
  REJECTED: "bg-warning/15 text-warning-foreground",
};
const PRIO_COLORS: Record<string, string> = {
  LOW: "bg-muted text-muted-foreground",
  MEDIUM: "bg-info/10 text-info",
  HIGH: "bg-warning/15 text-warning-foreground",
  URGENT: "bg-destructive/10 text-destructive",
};

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const ctx = useOrganizationContext(user?.id ?? null);
  const tenantId = ctx.data?.primaryTenantId ?? null;
  const listQ = useReferralRecommendations(tenantId);
  const unitsQ = useReferralUnits(tenantId);
  const plansQ = useReferralPlans(tenantId);
  const saveM = useSaveReferralRecommendation(tenantId);
  const delM = useDeleteReferralRecommendation(tenantId);

  const unitOptions = (unitsQ.data ?? []).map((u) => ({ value: u.id, label: u.name }));
  const planOptions = (plansQ.data ?? []).map((p) => ({
    value: p.id,
    label: `${p.code} — ${p.title}`,
  }));
  const unitMap = new Map((unitsQ.data ?? []).map((u) => [u.id, u.name]));

  const cols: Column<ReferralRecommendation>[] = [
    {
      key: "code",
      header: "Mã KN",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "title",
      header: "Nội dung",
      cell: (r) => <span className="font-medium">{r.title}</span>,
    },
    {
      key: "unit_id",
      header: t("table.unit"),
      cell: (r) => (r.unit_id ? (unitMap.get(r.unit_id) ?? "—") : "—"),
    },
    {
      key: "priority",
      header: "Ưu tiên",
      cell: (r) => (
        <Badge className={PRIO_COLORS[r.priority] ?? ""} variant="outline">
          {PRIORITIES.find((p) => p.value === r.priority)?.label ?? r.priority}
        </Badge>
      ),
    },
    { key: "issued_at", header: "Ngày gửi", cell: (r) => r.issued_at },
    { key: "due_at", header: "Hạn xử lý", cell: (r) => r.due_at ?? "—" },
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
    { name: "code", label: "Mã KN", required: true, colSpan: 1 as const, placeholder: "KN2026-01" },
    {
      name: "priority",
      label: "Ưu tiên",
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "MEDIUM",
      options: PRIORITIES,
    },
    { name: "title", label: "Nội dung", required: true },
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
    { name: "issued_at", label: "Ngày gửi", type: "date" as const, colSpan: 1 as const },
    { name: "due_at", label: "Hạn xử lý", type: "date" as const, colSpan: 1 as const },
    {
      name: "status",
      label: t("form.fields.status"),
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "PENDING",
      options: STATUSES,
    },
    { name: "description", label: "Mô tả", type: "textarea" as const },
  ];

  const toPayload = (v: Record<string, string>) => ({
    code: v.code,
    title: v.title,
    description: v.description || null,
    unit_id: v.unit_id || null,
    plan_id: v.plan_id || null,
    priority: v.priority as ReferralRecommendation["priority"],
    status: v.status as ReferralRecommendation["status"],
    issued_at: v.issued_at || new Date().toISOString().slice(0, 10),
    due_at: v.due_at || null,
  });

  return (
    <CrudListPage
      title={t("nav.recommendations")}
      crumbs={[{ label: t("nav.referral") }, { label: t("nav.recommendations") }]}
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
      transitionEntity="recommendation"
      statusOptions={STATUSES}
      unitOptions={unitOptions}
      dateFilterFields={[
        { value: "issued_at", label: "Ngày phát hành" },
        { value: "due_at", label: "Hạn xử lý" },
      ]}
      sortOptions={[
        { value: "newest", label: "Mới nhất", field: "created_at", dir: "desc", kind: "date" },
        { value: "dueSoon", label: "Gần hạn", field: "due_at", dir: "asc", kind: "date" },
        {
          value: "urgency",
          label: "Quá hạn / gần đến hạn",
          field: "due_at",
          dir: "asc",
          kind: "dueUrgency",
          doneStatuses: ["RESOLVED", "REJECTED"],
        },
        {
          value: "priority",
          label: "Theo ưu tiên",
          field: "priority",
          dir: "desc",
          kind: "priority",
        },
      ]}
    />
  );
}
