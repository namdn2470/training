import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import {
  PeriodFilter,
  dateRangeOfPeriod,
  defaultPeriod,
  periodLabel,
  type PeriodValue,
} from "@/components/app/PeriodFilter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { exportElementToPdf } from "@/lib/export-pdf";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { useUnitStats } from "@/features/reports/use-report-data";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/_authenticated/bao-cao/chi-dao-tuyen")({
  head: () => ({ meta: [{ title: "Báo cáo chỉ đạo tuyến" }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<PeriodValue>(defaultPeriod);
  const [exporting, setExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;
  const range = useMemo(() => dateRangeOfPeriod(period), [period]);
  const statsQ = useUnitStats(tenantId, range);
  const data = useMemo(() => statsQ.data ?? [], [statsQ.data]);

  const drillUnit = (unitName: string | undefined) => {
    const u = data.find((x) => x.name === unitName);
    if (u) navigate({ to: "/chi-dao-tuyen/don-vi", search: { unit: u.code } });
  };

  const totals = useMemo(
    () => ({
      plans: data.reduce((s, d) => s + d.plans, 0),
      recs: data.reduce((s, d) => s + d.recs, 0),
    }),
    [data],
  );

  const handleExport = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportElementToPdf(reportRef.current, `bao-cao-chi-dao-tuyen-${period.mode}`);
      toast.success(t("common.exported"));
    } catch {
      toast.error(t("common.exportFailed"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.reportReferral")}
        crumbs={[{ label: t("nav.reports") }, { label: t("nav.reportReferral") }]}
        actions={
          <Button size="sm" className="gap-2" onClick={handleExport} disabled={exporting}>
            {exporting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {t("common.exportPdf")}
          </Button>
        }
      />

      <div ref={reportRef} className="space-y-6 bg-background">
        <Card>
          <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-3">
            <PeriodFilter value={period} onChange={setPeriod} />
            <div className="text-sm text-muted-foreground">
              {periodLabel(period, t)} ·{" "}
              <span className="text-foreground font-medium">{totals.plans}</span>{" "}
              {t("nav.plans").toLowerCase()} ·{" "}
              <span className="text-foreground font-medium">{totals.recs}</span>{" "}
              {t("nav.recommendations").toLowerCase()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Kế hoạch & kiến nghị theo đơn vị</CardTitle>
            <p className="text-xs text-muted-foreground">{t("common.clickToDrill")}</p>
          </CardHeader>
          <CardContent>
            <div className="h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  onClick={(s: { activeLabel?: string }) => drillUnit(s?.activeLabel)}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke="var(--muted-foreground)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      value,
                      name === "plans"
                        ? t("nav.plans")
                        : name === "recs"
                          ? t("nav.recommendations")
                          : String(name),
                    ]}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      color: "var(--popover-foreground)",
                    }}
                    cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                  />
                  <Bar
                    dataKey="plans"
                    name={t("nav.plans")}
                    fill="var(--primary)"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                  />
                  <Bar
                    dataKey="recs"
                    name={t("nav.recommendations")}
                    fill="var(--warning)"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
