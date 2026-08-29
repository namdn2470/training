import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Column } from "@/components/app/DataTable";
import { CrudListPage } from "@/features/referral/CrudListPage";
import {
  useReferralUnits,
  useSaveReferralUnit,
  useDeleteReferralUnit,
  type ReferralUnit,
} from "@/features/referral/use-referral";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/don-vi")({
  head: () => ({ meta: [{ title: "Đơn vị tuyến dưới" }] }),
  component: Page,
});

const LEVELS = [
  { value: "PROVINCIAL", label: "Tỉnh" },
  { value: "DISTRICT", label: "Huyện" },
  { value: "COMMUNE", label: "Xã" },
  { value: "HOSPITAL", label: "Bệnh viện" },
  { value: "OTHER", label: "Khác" },
];
const STATUSES = [
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "INACTIVE", label: "Ngừng hoạt động" },
];

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const ctx = useOrganizationContext(user?.id ?? null);
  const tenantId = ctx.data?.primaryTenantId ?? null;
  const listQ = useReferralUnits(tenantId);
  const saveM = useSaveReferralUnit(tenantId);
  const delM = useDeleteReferralUnit(tenantId);

  const cols: Column<ReferralUnit>[] = [
    {
      key: "code",
      header: "Mã",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "name",
      header: t("table.name"),
      cell: (r) => (
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
            <Building2 className="size-4" />
          </div>
          <span className="font-medium">{r.name}</span>
        </div>
      ),
    },
    {
      key: "level",
      header: "Tuyến",
      cell: (r) => LEVELS.find((l) => l.value === r.level)?.label ?? r.level,
    },
    { key: "contact_person", header: "Liên hệ", cell: (r) => r.contact_person ?? "—" },
    { key: "phone", header: "SĐT", cell: (r) => r.phone ?? "—" },
    {
      key: "status",
      header: t("table.status"),
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>
          {STATUSES.find((s) => s.value === r.status)?.label ?? r.status}
        </Badge>
      ),
    },
  ];

  const fields = [
    { name: "code", label: "Mã đơn vị", required: true, colSpan: 1 as const, placeholder: "DV001" },
    { name: "name", label: t("form.fields.name"), required: true, colSpan: 1 as const },
    {
      name: "level",
      label: "Tuyến",
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "HOSPITAL",
      options: LEVELS,
    },
    {
      name: "status",
      label: t("form.fields.status"),
      type: "select" as const,
      colSpan: 1 as const,
      defaultValue: "ACTIVE",
      options: STATUSES,
    },
    { name: "contact_person", label: "Người liên hệ", colSpan: 1 as const },
    { name: "phone", label: "SĐT", colSpan: 1 as const },
    { name: "email", label: "Email", colSpan: 1 as const },
    { name: "province_code", label: "Mã tỉnh", colSpan: 1 as const },
    { name: "address", label: "Địa chỉ", type: "textarea" as const },
  ];

  return (
    <CrudListPage
      title="Đơn vị tuyến dưới"
      crumbs={[{ label: t("nav.referral") }, { label: "Đơn vị" }]}
      columns={cols}
      rows={listQ.data ?? []}
      isLoading={listQ.isLoading}
      searchKeys={["code", "name", "contact_person", "phone"]}
      addFields={fields}
      tenantId={tenantId}
      onCreate={async (v) => {
        await saveM.mutateAsync({
          code: v.code,
          name: v.name,
          level: v.level as ReferralUnit["level"],
          status: v.status as ReferralUnit["status"],
          contact_person: v.contact_person || null,
          phone: v.phone || null,
          email: v.email || null,
          province_code: v.province_code || null,
          address: v.address || null,
        });
      }}
      onUpdate={async (id, v) => {
        await saveM.mutateAsync({
          id,
          code: v.code,
          name: v.name,
          level: v.level as ReferralUnit["level"],
          status: v.status as ReferralUnit["status"],
          contact_person: v.contact_person || null,
          phone: v.phone || null,
          email: v.email || null,
          province_code: v.province_code || null,
          address: v.address || null,
        });
      }}
      onDelete={(id) => delM.mutateAsync(id)}
    />
  );
}
