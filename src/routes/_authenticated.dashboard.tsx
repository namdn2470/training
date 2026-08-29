import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  GraduationCap,
  Users,
  CheckCircle2,
  BadgeCheck,
  CalendarRange,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  BellRing,
  AlertCircle,
  CalendarClock,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/StatusBadge";
import { DataTable, type Column } from "@/components/app/DataTable";
import { TrainingAlerts } from "@/components/app/TrainingAlerts";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useReportSummary,
  useMonthlySeries,
  useFacilityDistribution,
  useUpcomingClasses,
  useRecentEnrollments,
} from "@/features/reports/use-report-data";
import { useMemo, useState } from "react";
import {
  PeriodFilter,
  defaultPeriod,
  dateRangeOfPeriod,
  monthsInPeriod,
  periodLabel,
  type PeriodValue,
} from "@/components/app/PeriodFilter";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Tổng quan · Hệ thống Đào tạo & Chỉ đạo tuyến" },
      {
        name: "description",
        content:
          "Bảng điều khiển tổng quan quản lý đào tạo và chỉ đạo tuyến của bệnh viện đa khoa tỉnh.",
      },
    ],
  }),
  component: Dashboard,
});

const ICONS: Record<string, LucideIcon> = {
  GraduationCap,
  Users,
  CheckCircle2,
  BadgeCheck,
  CalendarRange,
  AlertTriangle,
  BellRing,
  AlertCircle,
  CalendarClock,
};

const TONE: Record<string, string> = {
  primary: "bg-primary/10 text-primary",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  violet: "bg-[oklch(0.95_0.05_300)] text-[oklch(0.5_0.2_300)]",
  warning: "bg-warning/15 text-[oklch(0.5_0.15_75)]",
  destructive: "bg-destructive/10 text-destructive",
};

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--info)",
];

type UpcomingRow = {
  code: string;
  name: string;
  date: string;
  lecturer: string;
  status: string;
};
type RecentRow = { time: string; content: string; unit: string; performer: string };

function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;
  const [period, setPeriod] = useState<PeriodValue>(defaultPeriod);
  const year = period.year;
  const range = useMemo(() => dateRangeOfPeriod(period), [period]);

  const summaryQ = useReportSummary(tenantId, range);
  const monthlyQ = useMonthlySeries(tenantId, year);
  const distQ = useFacilityDistribution(tenantId, range);
  const upcomingQ = useUpcomingClasses(tenantId, 5);
  const recentQ = useRecentEnrollments(tenantId, 5);

  const s = summaryQ.data;
  const kpis = [
    { key: "classes", value: s?.classes ?? 0, icon: "GraduationCap", tone: "primary" },
    { key: "studentsCount", value: s?.studentsCount ?? 0, icon: "Users", tone: "info" },
    { key: "completed", value: s?.completed ?? 0, icon: "CheckCircle2", tone: "success" },
    { key: "certsIssued", value: s?.certsIssued ?? 0, icon: "BadgeCheck", tone: "violet" },
    { key: "plansCount", value: s?.plansCount ?? 0, icon: "CalendarRange", tone: "warning" },
    {
      key: "overdue",
      value: s?.overdue ?? 0,
      icon: "AlertTriangle",
      tone: "destructive",
      deltaNegative: true,
    },
  ] as const;

  const allowedMonths = useMemo(() => new Set(monthsInPeriod(period)), [period]);
  const monthly = useMemo(
    () => (monthlyQ.data ?? []).filter((b) => allowedMonths.has(b.month)),
    [monthlyQ.data, allowedMonths],
  );
  const distribution = distQ.data?.items ?? [];
  const totalStudents = distQ.data?.total ?? 0;
  const upcoming = upcomingQ.data ?? [];
  const recent = recentQ.data ?? [];

  const drillMonth = (label: string | undefined) => {
    if (!label) return;
    const m = Number(String(label).replace(/^T/i, ""));
    if (!Number.isFinite(m) || m < 1 || m > 12) return;
    navigate({ to: "/dao-tao/lop", search: { month: m } });
  };

  const upcomingCols: Column<UpcomingRow>[] = [
    {
      key: "code",
      header: t("table.code"),
      cell: (r) => <span className="font-medium">{r.code}</span>,
    },
    { key: "name", header: t("table.name"), cell: (r) => r.name },
    { key: "date", header: t("table.date"), cell: (r) => r.date },
    { key: "lecturer", header: t("table.lecturer"), cell: (r) => r.lecturer },
    { key: "status", header: t("table.status"), cell: (r) => <StatusBadge status={r.status} /> },
  ];
  const actCols: Column<RecentRow>[] = [
    {
      key: "time",
      header: t("table.time"),
      cell: (r) => (
        <span className="whitespace-pre-line">
          {r.time ? new Date(r.time).toLocaleString("vi-VN") : "—"}
        </span>
      ),
    },
    { key: "content", header: t("table.content"), cell: (r) => r.content },
    { key: "unit", header: t("table.unit"), cell: (r) => r.unit },
    { key: "performer", header: t("table.performer"), cell: (r) => r.performer },
  ];

  const alerts = [
    {
      icon: "BellRing",
      tone: "warning",
      title: "certExpiring",
      desc: "certExpiringDesc",
      count: 0,
    },
    {
      icon: "AlertCircle",
      tone: "destructive",
      title: "overdueRec",
      desc: "overdueRecDesc",
      count: s?.overdue ?? 0,
    },
    {
      icon: "CalendarClock",
      tone: "info",
      title: "upcomingPlan",
      desc: "inDays",
      count: upcoming.length,
    },
    {
      icon: "GraduationCap",
      tone: "primary",
      title: "upcomingClass",
      desc: "inDays",
      count: upcoming.length,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("dash.title")} crumbs={[{ label: t("dash.title") }]} />

      {/* Filter bar */}
      <Card>
        <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="text-xs font-medium text-muted-foreground shrink-0">
            {t("common.filter")}
          </div>
          <div className="flex-1 min-w-0">
            <PeriodFilter value={period} onChange={setPeriod} />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={() => setPeriod(defaultPeriod)}
            >
              {t("common.reset")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 gap-2"
              onClick={() => {
                summaryQ.refetch();
                monthlyQ.refetch();
                distQ.refetch();
                upcomingQ.refetch();
                recentQ.refetch();
              }}
            >
              <RefreshCw className="size-4" />
              {t("common.refresh")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((k) => {
          const Icon = ICONS[k.icon];
          const neg = "deltaNegative" in k && k.deltaNegative;
          return (
            <Card key={k.key} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-muted-foreground font-medium">
                      {t(`dash.${k.key}`)}
                    </div>
                    <div className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
                      {k.value.toLocaleString("vi-VN")}
                    </div>
                  </div>
                  <div
                    className={cn(
                      "size-11 rounded-xl flex items-center justify-center",
                      TONE[k.tone],
                    )}
                  >
                    <Icon className="size-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs">
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 font-semibold",
                      neg ? "text-destructive" : "text-success",
                    )}
                  >
                    {neg ? (
                      <ArrowDownRight className="size-3.5" />
                    ) : (
                      <ArrowUpRight className="size-3.5" />
                    )}
                    {periodLabel(period, t)}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base">{t("dash.monthlyProgress")}</CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                {periodLabel(period, t)}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={monthly}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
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
                    yAxisId="left"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "var(--popover-foreground)",
                    }}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12, color: "var(--foreground)" }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="classes"
                    name={t("dash.classesOpened")}
                    fill="var(--primary)"
                    radius={[4, 4, 0, 0]}
                    barSize={22}
                    className="cursor-pointer"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="students"
                    name={t("dash.studentsSeries")}
                    stroke="var(--success)"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "var(--success)" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("dash.distribution")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    nameKey="name"
                    dataKey="value"
                    name={t("dash.studentsSeries")}
                    stroke="var(--card)"
                  >
                    {distribution.map((d, i) => (
                      <Cell key={d.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => [
                      value,
                      item?.payload?.name ?? t("dash.studentsSeries"),
                    ]}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "var(--popover-foreground)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-2xl font-bold tabular-nums">
                  {totalStudents.toLocaleString("vi-VN")}
                </div>
                <div className="text-[11px] text-muted-foreground">{t("dash.totalStudents")}</div>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5">
              {distribution.slice(0, 6).map((d, i) => (
                <li key={d.name} className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                  <span className="flex-1 truncate">{d.name}</span>
                  <span className="font-semibold tabular-nums">{d.pct}%</span>
                  <span className="text-muted-foreground tabular-nums w-14 text-right">
                    ({d.value})
                  </span>
                </li>
              ))}
              {distribution.length === 0 && (
                <li className="text-sm text-muted-foreground">{t("common.empty")}</li>
              )}
            </ul>
            <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>{t("dash.updatedAt")}</span>
              <Button variant="link" size="sm" className="h-auto p-0 text-xs">
                {t("dash.viewDetail")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <TrainingAlerts />

      {/* Tables + alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-1">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{t("dash.upcoming")}</CardTitle>
            <Button variant="link" size="sm" className="h-auto p-0">
              {t("dash.viewAll")}
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable columns={upcomingCols} rows={upcoming} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base">{t("dash.recentActivity")}</CardTitle>
            <Button variant="link" size="sm" className="h-auto p-0">
              {t("dash.viewAll")}
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable columns={actCols} rows={recent} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("dash.alerts")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {alerts.map((a) => {
              const Icon = ICONS[a.icon];
              return (
                <button
                  key={a.title}
                  className="w-full flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-muted/40 transition-colors text-left"
                >
                  <div
                    className={cn(
                      "size-10 rounded-lg flex items-center justify-center shrink-0",
                      TONE[a.tone],
                    )}
                  >
                    <Icon className="size-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{t(`dash.${a.title}`)}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {t(`dash.${a.desc}`)}
                    </div>
                  </div>
                  <div className="text-lg font-bold tabular-nums text-destructive">{a.count}</div>
                  <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                </button>
              );
            })}
            <Button variant="ghost" className="w-full justify-between text-primary">
              {t("dash.viewAllTasks")}
              <ChevronRight className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <span>{t("dash.lastUpdate")}</span>
        <RefreshCw className="size-3.5" />
      </div>
    </div>
  );
}
