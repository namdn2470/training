import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import {
  PeriodFilter,
  defaultPeriod,
  monthsInPeriod,
  periodLabel,
  type PeriodValue,
} from "@/components/app/PeriodFilter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { exportElementToPdf } from "@/lib/export-pdf";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { useMonthlySeries } from "@/features/reports/use-report-data";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const Route = createFileRoute("/_authenticated/bao-cao/dao-tao")({
  head: () => ({ meta: [{ title: "Báo cáo đào tạo" }] }),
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
  const monthlyQ = useMonthlySeries(tenantId, period.year);

  const handleExport = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      await exportElementToPdf(reportRef.current, `bao-cao-dao-tao-${period.mode}`);
      toast.success(t("common.exported"));
    } catch (e) {
      toast.error(t("common.exportFailed"));
    } finally {
      setExporting(false);
    }
  };

  const data = useMemo(() => {
    const source = monthlyQ.data ?? [];
    const months = new Set(monthsInPeriod(period));
    return source.filter((d) => months.has(d.month));
  }, [period, monthlyQ.data]);

  const totals = useMemo(
    () => ({
      classes: data.reduce((s, d) => s + d.classes, 0),
      students: data.reduce((s, d) => s + d.students, 0),
    }),
    [data],
  );

  const drillMonth = (label: string | undefined) => {
    if (!label) return;
    const m = Number(String(label).replace(/^T/i, ""));
    if (!Number.isFinite(m) || m < 1 || m > 12) return;
    navigate({ to: "/dao-tao/lop", search: { month: m } });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.reportTraining")}
        crumbs={[{ label: t("nav.reports") }, { label: t("nav.reportTraining") }]}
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
              <span className="text-foreground font-medium">{totals.classes}</span>{" "}
              {t("dash.classesOpened").toLowerCase()} ·{" "}
              <span className="text-foreground font-medium">{totals.students}</span>{" "}
              {t("dash.studentsSeries").toLowerCase()}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t("dash.classesOpened")}</CardTitle>
              <p className="text-xs text-muted-foreground">{t("common.clickToDrill")}</p>
            </CardHeader>
            <CardContent>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data}
                    onClick={(s: { activeLabel?: string }) => drillMonth(s?.activeLabel)}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="m"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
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
                        name === "classes" ? t("dash.classesOpened") : String(name),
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
                      dataKey="classes"
                      name={t("dash.classesOpened")}
                      fill="var(--primary)"
                      radius={[4, 4, 0, 0]}
                      className="cursor-pointer"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{t("dash.studentsSeries")}</CardTitle>
              <p className="text-xs text-muted-foreground">{t("common.clickToDrill")}</p>
            </CardHeader>
            <CardContent>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={data}
                    onClick={(s: { activeLabel?: string }) => drillMonth(s?.activeLabel)}
                    className="cursor-pointer"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="m"
                      stroke="var(--muted-foreground)"
                      fontSize={12}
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
                        name === "students" ? t("dash.studentsSeries") : String(name),
                      ]}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        color: "var(--popover-foreground)",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="students"
                      name={t("dash.studentsSeries")}
                      stroke="var(--success)"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "var(--success)" }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
