import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Printer, Loader2, Building2, Stethoscope } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization";
import { getRepositories } from "@/data/repository-provider";
import type { IdpDepartmentReportRow, IdpSpecialtyReportRow } from "@/data/contracts";

export const Route = createFileRoute("/_authenticated/bao-cao/idp")({
  head: () => ({ meta: [{ title: "Báo cáo tổng hợp IDP" }] }),
  component: IdpReportPage,
});

function complianceTone(pct: number): "default" | "secondary" | "destructive" {
  if (pct >= 80) return "default";
  if (pct >= 50) return "secondary";
  return "destructive";
}

function IdpReportPage() {
  const { user } = useAuth();
  const org = useOrganizationContext(user?.id ?? null);
  const tenantId = org.data?.primaryTenantId ?? null;

  const [byDept, setByDept] = useState<IdpDepartmentReportRow[]>([]);
  const [bySpec, setBySpec] = useState<IdpSpecialtyReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantId) return;
    let alive = true;
    setLoading(true);
    Promise.all([
      getRepositories().idp.reportByDepartment(tenantId),
      getRepositories().idp.reportBySpecialty(tenantId),
    ])
      .then(([d, s]) => {
        if (!alive) return;
        setByDept(d);
        setBySpec(s);
      })
      .catch((e: unknown) => toast.error((e as Error).message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tenantId]);

  const totals = useMemo(() => {
    const sum = byDept.reduce(
      (acc, r) => {
        acc.total += r.total_assignments;
        acc.completed += r.completed;
        acc.in_progress += r.in_progress;
        acc.overdue += r.overdue;
        acc.pending += r.pending_approval;
        acc.excluded += r.cancelled_or_rejected;
        return acc;
      },
      { total: 0, completed: 0, in_progress: 0, overdue: 0, pending: 0, excluded: 0 },
    );
    const denom = sum.total - sum.excluded;
    const compliance = denom > 0 ? Math.round((sum.completed / denom) * 1000) / 10 : 0;
    return { ...sum, compliance };
  }, [byDept]);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-6 print:space-y-4">
      <div className="print:hidden">
        <PageHeader
          title="Báo cáo tổng hợp IDP"
          actions={
            <Button onClick={handlePrint} disabled={loading}>
              <Printer className="size-4 mr-2" />
              Xuất PDF
            </Button>
          }
        />
        <p className="text-sm text-muted-foreground -mt-2">
          Theo dõi mức hoàn thành và tuân thủ kế hoạch phát triển cá nhân theo khoa/phòng và chuyên
          khoa.
        </p>
      </div>

      <div className="hidden print:block">
        <h1 className="text-2xl font-semibold">Báo cáo tổng hợp IDP</h1>
        <p className="text-sm text-muted-foreground">
          Ngày in: {new Date().toLocaleDateString("vi-VN")}
        </p>
      </div>

      {!tenantId ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Đang tải thông tin đơn vị…
          </CardContent>
        </Card>
      ) : loading ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            <Loader2 className="size-5 animate-spin inline-block mr-2" />
            Đang tính toán số liệu…
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPI overview */}
          <div className="grid gap-4 md:grid-cols-4 print:grid-cols-4">
            <KpiCard label="Tổng phân công" value={totals.total} />
            <KpiCard label="Đã hoàn thành" value={totals.completed} tone="success" />
            <KpiCard label="Quá hạn" value={totals.overdue} tone="danger" />
            <KpiCard
              label="Tỷ lệ tuân thủ"
              value={`${totals.compliance}%`}
              tone={
                totals.compliance >= 80 ? "success" : totals.compliance >= 50 ? "warning" : "danger"
              }
            />
          </div>

          <Tabs defaultValue="department" className="print:hidden">
            <TabsList>
              <TabsTrigger value="department">
                <Building2 className="size-4 mr-2" />
                Theo khoa/phòng
              </TabsTrigger>
              <TabsTrigger value="specialty">
                <Stethoscope className="size-4 mr-2" />
                Theo chuyên khoa
              </TabsTrigger>
            </TabsList>
            <TabsContent value="department" className="mt-4">
              <DepartmentTable rows={byDept} />
            </TabsContent>
            <TabsContent value="specialty" className="mt-4">
              <SpecialtyTable rows={bySpec} />
            </TabsContent>
          </Tabs>

          {/* Print view: both tables stacked */}
          <div className="hidden print:block space-y-6">
            <section>
              <h2 className="text-lg font-semibold mb-2">Theo khoa/phòng</h2>
              <DepartmentTable rows={byDept} />
            </section>
            <section>
              <h2 className="text-lg font-semibold mb-2">Theo chuyên khoa</h2>
              <SpecialtyTable rows={bySpec} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const toneCls =
    tone === "success"
      ? "text-emerald-600"
      : tone === "warning"
        ? "text-amber-600"
        : tone === "danger"
          ? "text-rose-600"
          : "text-foreground";
  return (
    <Card>
      <CardContent className="py-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`text-2xl font-semibold mt-1 ${toneCls}`}>{value}</div>
      </CardContent>
    </Card>
  );
}

function DepartmentTable({ rows }: { rows: IdpDepartmentReportRow[] }) {
  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Chưa có dữ liệu phân công IDP.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader className="print:hidden">
        <CardTitle className="text-base">Chi tiết theo khoa/phòng</CardTitle>
      </CardHeader>
      <CardContent className="print:p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khoa/Phòng</TableHead>
              <TableHead>Cơ sở</TableHead>
              <TableHead className="text-right">Tổng</TableHead>
              <TableHead className="text-right">Hoàn thành</TableHead>
              <TableHead className="text-right">Đang làm</TableHead>
              <TableHead className="text-right">Chờ duyệt</TableHead>
              <TableHead className="text-right">Quá hạn</TableHead>
              <TableHead className="w-[180px]">Tiến độ TB</TableHead>
              <TableHead className="text-right">Tuân thủ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={`${r.department_id ?? "none"}-${r.facility_id ?? "none"}`}>
                <TableCell>
                  <div className="font-medium">{r.department_name}</div>
                  {r.department_code && (
                    <div className="text-xs text-muted-foreground font-mono">
                      {r.department_code}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {r.facility_name ?? "—"}
                </TableCell>
                <TableCell className="text-right">{r.total_assignments}</TableCell>
                <TableCell className="text-right text-emerald-600">{r.completed}</TableCell>
                <TableCell className="text-right">{r.in_progress}</TableCell>
                <TableCell className="text-right">{r.pending_approval}</TableCell>
                <TableCell className="text-right text-rose-600">{r.overdue}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress value={r.avg_progress_pct} className="h-2" />
                    <span className="text-xs tabular-nums w-10 text-right">
                      {r.avg_progress_pct}%
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant={complianceTone(r.compliance_pct)}>{r.compliance_pct}%</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function SpecialtyTable({ rows }: { rows: IdpSpecialtyReportRow[] }) {
  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Chưa có dữ liệu phân công IDP.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader className="print:hidden">
        <CardTitle className="text-base">Chi tiết theo chuyên khoa</CardTitle>
      </CardHeader>
      <CardContent className="print:p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Chuyên khoa</TableHead>
              <TableHead className="text-right">Tổng</TableHead>
              <TableHead className="text-right">Hoàn thành</TableHead>
              <TableHead className="text-right">Đang làm</TableHead>
              <TableHead className="text-right">Chờ duyệt</TableHead>
              <TableHead className="text-right">Quá hạn</TableHead>
              <TableHead className="w-[180px]">Tiến độ TB</TableHead>
              <TableHead className="text-right">Tuân thủ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.specialty}>
                <TableCell className="font-medium">{r.specialty}</TableCell>
                <TableCell className="text-right">{r.total_assignments}</TableCell>
                <TableCell className="text-right text-emerald-600">{r.completed}</TableCell>
                <TableCell className="text-right">{r.in_progress}</TableCell>
                <TableCell className="text-right">{r.pending_approval}</TableCell>
                <TableCell className="text-right text-rose-600">{r.overdue}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress value={r.avg_progress_pct} className="h-2" />
                    <span className="text-xs tabular-nums w-10 text-right">
                      {r.avg_progress_pct}%
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant={complianceTone(r.compliance_pct)}>{r.compliance_pct}%</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
