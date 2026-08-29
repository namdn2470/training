import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable, type Column } from "@/components/app/DataTable";
import type { Department, Facility, Tenant } from "@/domain";
import { useDepartments, useFacilities, useTenants } from "./use-organization";

/**
 * BE-1.1 read-only organization overview. UI depends only on the hook layer —
 * never on Supabase, the repository provider, or the mock adapter directly.
 */
export function OrganizationOverviewPanel() {
  const { t } = useTranslation();
  const tenants = useTenants();
  const [tenantId, setTenantId] = useState<string | undefined>(undefined);
  const facilities = useFacilities(tenantId ? { tenantId } : undefined);
  const [facilityId, setFacilityId] = useState<string | undefined>(undefined);
  const departments = useDepartments(tenantId && facilityId ? { tenantId, facilityId } : undefined);

  const tenantList: readonly Tenant[] = tenants.data ?? [];
  const facilityList: readonly Facility[] = facilities.data ?? [];
  const departmentList: readonly Department[] = departments.data ?? [];

  type FacilityRow = Facility & Record<string, unknown>;
  type DepartmentRow = Department & Record<string, unknown>;
  const facilityRows: FacilityRow[] = facilityList.map((f) => ({ ...f }));
  const departmentRows: DepartmentRow[] = departmentList.map((d) => ({ ...d }));

  const facilityColumns: Column<FacilityRow>[] = [
    {
      key: "code",
      header: t("form.fields.code"),
      cell: (r) => <span className="font-mono text-xs">{r.code}</span>,
    },
    { key: "name", header: t("form.fields.name"), cell: (r) => r.name },
    {
      key: "status",
      header: t("form.fields.status"),
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>
          {r.status === "ACTIVE" ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
  ];
  const departmentColumns: Column<DepartmentRow>[] = [
    {
      key: "code",
      header: t("form.fields.code"),
      cell: (r) => <span className="font-mono text-xs">{r.code}</span>,
    },
    { key: "name", header: t("form.fields.name"), cell: (r) => "  ".repeat(r.depth) + r.name },
    {
      key: "status",
      header: t("form.fields.status"),
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>
          {r.status === "ACTIVE" ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Select
            value={tenantId}
            onValueChange={(v) => {
              setTenantId(v);
              setFacilityId(undefined);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder={t("org.selectTenant")} />
            </SelectTrigger>
            <SelectContent>
              {tenantList.map((tt) => (
                <SelectItem key={tt.id} value={tt.id}>
                  {tt.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={facilityId} onValueChange={setFacilityId} disabled={!tenantId}>
            <SelectTrigger>
              <SelectValue placeholder={t("org.selectFacility")} />
            </SelectTrigger>
            <SelectContent>
              {facilityList.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {tenants.isLoading ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : tenantList.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("org.noTenants")}</p>
        ) : null}

        {tenantId && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{t("org.facilities")}</h3>
            {facilityList.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("common.noData")}</p>
            ) : (
              <DataTable columns={facilityColumns} rows={facilityRows} />
            )}
          </div>
        )}

        {tenantId && facilityId && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{t("org.departments")}</h3>
            {departmentList.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("common.noData")}</p>
            ) : (
              <DataTable columns={departmentColumns} rows={departmentRows} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
