import { useEffect, useMemo, useState } from "react";
import { getRepositories } from "@/data/repository-provider";
import type { BackgroundJobAdminTable } from "@/data/contracts";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, Search, Activity, Clock, Cog, Server } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type AnyRow = Record<string, unknown>;

function useTable(table: BackgroundJobAdminTable, opts: { order?: string; limit?: number } = {}) {
  const [rows, setRows] = useState<AnyRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getRepositories().backgroundJobsAdmin.listRows(table, opts);
      setRows(data as AnyRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [table]);
  return { rows, loading, error, reload: load };
}

function fmt(v: unknown) {
  if (!v) return "—";
  try {
    return new Date(v as string).toLocaleString("vi-VN");
  } catch {
    return String(v);
  }
}

type BadgeVariant = "default" | "destructive" | "secondary" | "outline";
function StatusBadge({ value }: { value?: unknown }) {
  if (value === null || value === undefined || value === "")
    return <span className="text-muted-foreground">—</span>;
  const v = String(value).toUpperCase();
  const variant: BadgeVariant = ["COMPLETED", "SUCCEEDED", "ACTIVE", "ONLINE", "RUNNING"].includes(
    v,
  )
    ? "default"
    : ["FAILED", "DEAD", "OFFLINE", "CANCELLED", "ERRORED"].includes(v)
      ? "destructive"
      : ["PENDING", "QUEUED", "RUNNING", "RETRY", "SCHEDULED"].includes(v)
        ? "secondary"
        : "outline";
  return <Badge variant={variant}>{v}</Badge>;
}

function DataGrid({
  rows,
  columns,
  empty,
}: {
  rows: AnyRow[];
  columns: { key: string; label: string; render?: (r: AnyRow) => React.ReactNode }[];
  empty: string;
}) {
  if (!rows.length)
    return <div className="text-sm text-muted-foreground py-6 text-center">{empty}</div>;
  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.key}>{c.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={typeof r.id === "string" || typeof r.id === "number" ? r.id : i}>
              {columns.map((c) => (
                <TableCell key={c.key} className="text-sm">
                  {c.render ? c.render(r) : String(r[c.key] ?? "")}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ReloadButton({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <Button size="sm" variant="outline" onClick={onClick} disabled={loading} className="gap-2">
      <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Làm mới
    </Button>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export function BackgroundJobsAdminTab() {
  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <Overview />
        <Tabs defaultValue="jobs">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="jobs" className="gap-2">
              <Activity className="size-4" /> Jobs
            </TabsTrigger>
            <TabsTrigger value="attempts" className="gap-2">
              <Clock className="size-4" /> Attempts
            </TabsTrigger>
            <TabsTrigger value="workers" className="gap-2">
              <Server className="size-4" /> Workers
            </TabsTrigger>
            <TabsTrigger value="schedules" className="gap-2">
              <Clock className="size-4" /> Schedules
            </TabsTrigger>
            <TabsTrigger value="types" className="gap-2">
              <Cog className="size-4" /> Job types
            </TabsTrigger>
          </TabsList>
          <TabsContent value="jobs" className="mt-4">
            <JobsPanel />
          </TabsContent>
          <TabsContent value="attempts" className="mt-4">
            <AttemptsPanel />
          </TabsContent>
          <TabsContent value="workers" className="mt-4">
            <WorkersPanel />
          </TabsContent>
          <TabsContent value="schedules" className="mt-4">
            <SchedulesPanel />
          </TabsContent>
          <TabsContent value="types" className="mt-4">
            <TypesPanel />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function Overview() {
  const [stats, setStats] = useState<Record<string, number>>({});
  useEffect(() => {
    (async () => {
      try {
        const counts = await getRepositories().backgroundJobsAdmin.getStatusCounts();
        setStats(counts);
      } catch {
        setStats({});
      }
    })();
  }, []);
  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
      {["PENDING", "QUEUED", "RUNNING", "COMPLETED", "FAILED", "DEAD"].map((s) => (
        <div key={s} className="rounded-md border p-2 text-center">
          <div className="text-xs text-muted-foreground">{s}</div>
          <div className="text-lg font-semibold">{stats[s] ?? 0}</div>
        </div>
      ))}
    </div>
  );
}

function JobsPanel() {
  const { rows, loading, error, reload } = useTable("background_jobs", {
    order: "created_at",
    limit: 300,
  });
  const [q, setQ] = useState("");
  const filtered = useMemo(
    () => rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())),
    [rows, q],
  );
  return (
    <Section
      title={`Jobs (${filtered.length})`}
      action={
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm..."
              className="pl-7 h-8 w-56"
            />
          </div>
          <ReloadButton onClick={reload} loading={loading} />
        </div>
      }
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa có job"
        rows={filtered}
        columns={[
          { key: "created_at", label: "Tạo lúc", render: (r) => fmt(r.created_at) },
          { key: "job_type_code", label: "Loại" },
          { key: "queue_name", label: "Hàng đợi" },
          { key: "status", label: "Trạng thái", render: (r) => <StatusBadge value={r.status} /> },
          { key: "priority", label: "Ưu tiên" },
          { key: "attempt_count", label: "Lần thử" },
          { key: "scheduled_at", label: "Chạy lúc", render: (r) => fmt(r.scheduled_at) },
          { key: "completed_at", label: "Xong lúc", render: (r) => fmt(r.completed_at) },
        ]}
      />
    </Section>
  );
}

function AttemptsPanel() {
  const { rows, loading, error, reload } = useTable("background_job_attempts", {
    order: "started_at",
    limit: 300,
  });
  return (
    <Section
      title={`Lần thử (${rows.length})`}
      action={<ReloadButton onClick={reload} loading={loading} />}
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Không có"
        rows={rows}
        columns={[
          { key: "started_at", label: "Bắt đầu", render: (r) => fmt(r.started_at) },
          { key: "finished_at", label: "Kết thúc", render: (r) => fmt(r.finished_at) },
          { key: "outcome", label: "Kết quả", render: (r) => <StatusBadge value={r.outcome} /> },
          {
            key: "worker_id",
            label: "Worker",
            render: (r) => (
              <span className="font-mono text-xs">{String(r.worker_id ?? "").slice(0, 8)}</span>
            ),
          },
          { key: "attempt_number", label: "#" },
          {
            key: "error_message",
            label: "Lỗi",
            render: (r) =>
              r.error_message ? (
                <span className="text-destructive text-xs">{String(r.error_message)}</span>
              ) : (
                "—"
              ),
          },
        ]}
      />
    </Section>
  );
}

function WorkersPanel() {
  const { rows, loading, error, reload } = useTable("background_workers", {
    order: "last_heartbeat_at",
  });
  return (
    <Section
      title={`Workers (${rows.length})`}
      action={<ReloadButton onClick={reload} loading={loading} />}
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa có worker"
        rows={rows}
        columns={[
          { key: "worker_name", label: "Tên" },
          { key: "status", label: "Trạng thái", render: (r) => <StatusBadge value={r.status} /> },
          {
            key: "queue_names",
            label: "Hàng đợi",
            render: (r) => (Array.isArray(r.queue_names) ? r.queue_names.join(", ") : "—"),
          },
          { key: "concurrency", label: "Concurrency" },
          { key: "last_heartbeat_at", label: "Heartbeat", render: (r) => fmt(r.last_heartbeat_at) },
          { key: "started_at", label: "Bắt đầu", render: (r) => fmt(r.started_at) },
        ]}
      />
    </Section>
  );
}

function SchedulesPanel() {
  const { rows, loading, error, reload } = useTable("background_job_schedules", {
    order: "created_at",
  });
  return (
    <Section
      title={`Lịch chạy (${rows.length})`}
      action={<ReloadButton onClick={reload} loading={loading} />}
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa cấu hình"
        rows={rows}
        columns={[
          { key: "schedule_code", label: "Mã" },
          { key: "job_type_code", label: "Loại job" },
          { key: "cron_expression", label: "Cron" },
          { key: "timezone", label: "TZ" },
          { key: "status", label: "Trạng thái", render: (r) => <StatusBadge value={r.status} /> },
          { key: "next_fire_at", label: "Kích hoạt kế", render: (r) => fmt(r.next_fire_at) },
          { key: "last_fired_at", label: "Lần cuối", render: (r) => fmt(r.last_fired_at) },
        ]}
      />
    </Section>
  );
}

function TypesPanel() {
  const { rows, loading, error, reload } = useTable("background_job_types", { order: "code" });
  return (
    <Section
      title={`Loại job (${rows.length})`}
      action={<ReloadButton onClick={reload} loading={loading} />}
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa có"
        rows={rows}
        columns={[
          { key: "code", label: "Mã" },
          { key: "name", label: "Tên" },
          { key: "category", label: "Nhóm" },
          { key: "default_queue", label: "Hàng đợi" },
          { key: "max_attempts", label: "Retry tối đa" },
          { key: "timeout_seconds", label: "Timeout (s)" },
          { key: "status", label: "Trạng thái", render: (r) => <StatusBadge value={r.status} /> },
        ]}
      />
    </Section>
  );
}
