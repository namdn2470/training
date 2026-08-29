import { useCallback, useEffect, useMemo, useState } from "react";
import { getRepositories } from "@/data/repository-provider";
import { Card, CardContent } from "@/components/ui/card";
import { DatePicker } from "@/components/app/DatePicker";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { RefreshCw, Search, Plus, Pencil, Trash2, History, FileText } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin panel reads dynamic row shapes across 8+ notification tables via generic useTable; a shared indexable alias is required.
type AnyRow = Record<string, any>;

type NotifTable =
  | "notification_deliveries"
  | "notifications"
  | "notification_types"
  | "notification_templates"
  | "notification_tenant_policies"
  | "notification_suppressions";

async function loadTable(table: NotifTable, limit?: number): Promise<AnyRow[]> {
  const repo = getRepositories().notificationsAdmin;
  switch (table) {
    case "notification_deliveries":
      return (await repo.listDeliveries(limit)) as AnyRow[];
    case "notifications":
      return (await repo.listNotifications(limit)) as AnyRow[];
    case "notification_types":
      return (await repo.listTypes()) as AnyRow[];
    case "notification_templates":
      return (await repo.listTemplates(limit)) as AnyRow[];
    case "notification_tenant_policies":
      return (await repo.listPolicies()) as AnyRow[];
    case "notification_suppressions":
      return (await repo.listSuppressions()) as AnyRow[];
  }
}

function useTable(table: NotifTable, opts: { limit?: number } = {}) {
  const [rows, setRows] = useState<AnyRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await loadTable(table, opts.limit));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRows([]);
    }
    setLoading(false);
  };
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [table]);
  return { rows, loading, error, reload: load };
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
            <TableRow key={r.id ?? i}>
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

function StatusBadge({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  const v = value.toUpperCase();
  const variant: "default" | "destructive" | "secondary" | "outline" =
    v === "SENT" || v === "DELIVERED" || v === "ACTIVE" || v === "SUCCESS"
      ? "default"
      : v === "FAILED" || v === "BOUNCED" || v === "SUPPRESSED"
        ? "destructive"
        : v === "PENDING" || v === "QUEUED" || v === "RETRY"
          ? "secondary"
          : "outline";
  return <Badge variant={variant}>{v}</Badge>;
}

function fmt(v: unknown) {
  if (!v) return "—";
  try {
    return new Date(v as string | number | Date).toLocaleString("vi-VN");
  } catch {
    return String(v);
  }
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

export function NotificationsAdminTab() {
  return (
    <Card>
      <CardContent className="p-4">
        <Tabs defaultValue="deliveries">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="deliveries">Lịch sử gửi</TabsTrigger>
            <TabsTrigger value="notifications">Thông báo</TabsTrigger>
            <TabsTrigger value="types">Loại thông báo</TabsTrigger>
            <TabsTrigger value="templates">Mẫu thông báo</TabsTrigger>
            <TabsTrigger value="policies">Chính sách theo đơn vị</TabsTrigger>
            <TabsTrigger value="suppressions">Danh sách chặn</TabsTrigger>
          </TabsList>
          <TabsContent value="deliveries" className="mt-4">
            <DeliveriesPanel />
          </TabsContent>
          <TabsContent value="notifications" className="mt-4">
            <NotificationsPanel />
          </TabsContent>
          <TabsContent value="types" className="mt-4">
            <TypesPanel />
          </TabsContent>
          <TabsContent value="templates" className="mt-4">
            <TemplatesPanel />
          </TabsContent>
          <TabsContent value="policies" className="mt-4">
            <PoliciesPanel />
          </TabsContent>
          <TabsContent value="suppressions" className="mt-4">
            <SuppressionsPanel />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function ReloadButton({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <Button size="sm" variant="outline" onClick={onClick} disabled={loading} className="gap-2">
      <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Làm mới
    </Button>
  );
}

function useTenants() {
  const [rows, setRows] = useState<AnyRow[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const data = await getRepositories().organizationAdmin.listTenants();
        setRows(data as unknown as AnyRow[]);
      } catch {
        setRows([]);
      }
    })();
  }, []);
  return rows;
}

function exportCsv(
  filename: string,
  columns: { key: string; label: string; get?: (r: AnyRow) => unknown }[],
  rows: AnyRow[],
) {
  const esc = (v: unknown) => {
    if (v == null) return "";
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const lines = [columns.map((c) => esc(c.label)).join(",")];
  for (const r of rows) lines.push(columns.map((c) => esc(c.get ? c.get(r) : r[c.key])).join(","));
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function exportPdf(
  filename: string,
  title: string,
  columns: { key: string; label: string; get?: (r: AnyRow) => unknown }[],
  rows: AnyRow[],
) {
  const [{ default: jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFontSize(12);
  doc.text(title, 40, 30);
  doc.setFontSize(9);
  doc.text(`Xuất lúc: ${new Date().toLocaleString("vi-VN")} • ${rows.length} bản ghi`, 40, 46);
  const autoTable = ((autoTableMod as { default?: unknown }).default ?? autoTableMod) as (
    ...args: unknown[]
  ) => void;
  autoTable(doc, {
    startY: 56,
    head: [columns.map((c) => c.label)],
    body: rows.map((r) =>
      columns.map((c) => {
        const v = c.get ? c.get(r) : r[c.key];
        return v == null ? "" : String(v);
      }),
    ),
    styles: { fontSize: 7, cellPadding: 3, overflow: "linebreak" },
    headStyles: { fillColor: [37, 99, 235] },
  });
  doc.save(filename);
}

function DeliveriesPanel() {
  const { rows, loading, error, reload } = useTable("notification_deliveries", { limit: 1000 });
  const tenants = useTenants();
  const [q, setQ] = useState("");
  const [tenantId, setTenantId] = useState("all");
  const [channel, setChannel] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const channels = useMemo(
    () => Array.from(new Set(rows.map((r) => r.channel).filter(Boolean))).sort(),
    [rows],
  );
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))).sort(),
    [rows],
  );
  const tenantName = (id: string | null | undefined) =>
    tenants.find((t) => t.id === id)?.name ?? id ?? "—";

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (tenantId !== "all" && r.tenant_id !== tenantId) return false;
        if (channel !== "all" && r.channel !== channel) return false;
        if (status !== "all" && r.status !== status) return false;
        if (from && new Date(r.created_at) < new Date(from)) return false;
        if (to && new Date(r.created_at) > new Date(to + "T23:59:59")) return false;
        if (q && !JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [rows, q, tenantId, channel, status, from, to],
  );

  const exportCols = [
    { key: "created_at", label: "Thời gian", get: (r: AnyRow) => fmt(r.created_at) },
    { key: "tenant_id", label: "Đơn vị", get: (r: AnyRow) => tenantName(r.tenant_id) },
    { key: "channel", label: "Kênh" },
    { key: "provider_key", label: "Provider" },
    { key: "status", label: "Trạng thái" },
    { key: "attempt_count", label: "Lần thử" },
    { key: "max_attempts", label: "Tối đa" },
    { key: "destination_hint", label: "Nơi nhận" },
    { key: "scheduled_for", label: "Lịch gửi", get: (r: AnyRow) => fmt(r.scheduled_for) },
    { key: "sent_at", label: "Đã gửi", get: (r: AnyRow) => fmt(r.sent_at) },
    { key: "delivered_at", label: "Đã nhận", get: (r: AnyRow) => fmt(r.delivered_at) },
    { key: "failed_at", label: "Thất bại", get: (r: AnyRow) => fmt(r.failed_at) },
    { key: "last_error_code", label: "Mã lỗi" },
    { key: "last_error_summary", label: "Lỗi" },
  ];

  const resetFilters = () => {
    setQ("");
    setTenantId("all");
    setChannel("all");
    setStatus("all");
    setFrom("");
    setTo("");
  };

  return (
    <Section
      title={`Lịch sử gửi (${filtered.length}/${rows.length})`}
      action={
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportCsv(`delivery-log-${Date.now()}.csv`, exportCols, filtered)}
            disabled={!filtered.length}
          >
            Xuất CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportPdf(
                `delivery-log-${Date.now()}.pdf`,
                "Lịch sử gửi thông báo",
                exportCols,
                filtered,
              )
            }
            disabled={!filtered.length}
          >
            Xuất PDF
          </Button>
          <ReloadButton onClick={reload} loading={loading} />
        </div>
      }
    >
      <div className="grid gap-2 md:grid-cols-6 mb-3">
        <div className="relative md:col-span-2">
          <Search className="absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm nội dung..."
            className="pl-7 h-9"
          />
        </div>
        <Select value={tenantId} onValueChange={setTenantId}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Đơn vị" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả đơn vị</SelectItem>
            {tenants.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Kênh" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả kênh</SelectItem>
            {channels.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {statuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-1">
          <DatePicker className="[&_input]:h-9" value={from} onChange={setFrom} />
          <DatePicker className="[&_input]:h-9" value={to} onChange={setTo} />
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={resetFilters}
          className="md:col-span-6 justify-self-start"
        >
          Đặt lại bộ lọc
        </Button>
      </div>
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Không có dữ liệu phù hợp"
        rows={filtered}
        columns={[
          { key: "created_at", label: "Thời gian", render: (r) => fmt(r.created_at) },
          {
            key: "tenant_id",
            label: "Đơn vị",
            render: (r) => <span className="text-xs">{tenantName(r.tenant_id)}</span>,
          },
          { key: "channel", label: "Kênh" },
          { key: "provider_key", label: "Provider" },
          { key: "status", label: "Trạng thái", render: (r) => <StatusBadge value={r.status} /> },
          {
            key: "attempt_count",
            label: "Lần thử",
            render: (r) => `${r.attempt_count ?? 0}/${r.max_attempts ?? 0}`,
          },
          { key: "destination_hint", label: "Nơi nhận" },
          {
            key: "last_error_summary",
            label: "Lỗi",
            render: (r) =>
              r.last_error_summary ? (
                <span className="text-destructive text-xs">{r.last_error_summary}</span>
              ) : (
                "—"
              ),
          },
        ]}
      />
    </Section>
  );
}

function NotificationsPanel() {
  const { rows, loading, error, reload } = useTable("notifications", { limit: 1000 });
  const tenants = useTenants();
  const [q, setQ] = useState("");
  const [tenantId, setTenantId] = useState("all");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const categories = useMemo(
    () => Array.from(new Set(rows.map((r) => r.category).filter(Boolean))).sort(),
    [rows],
  );
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))).sort(),
    [rows],
  );
  const tenantName = (id: string | null | undefined) =>
    tenants.find((t) => t.id === id)?.name ?? id ?? "—";

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (tenantId !== "all" && r.tenant_id !== tenantId) return false;
        if (category !== "all" && r.category !== category) return false;
        if (status !== "all" && r.status !== status) return false;
        if (from && new Date(r.created_at) < new Date(from)) return false;
        if (to && new Date(r.created_at) > new Date(to + "T23:59:59")) return false;
        if (q && !JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [rows, q, tenantId, category, status, from, to],
  );

  const exportCols = [
    { key: "created_at", label: "Thời gian", get: (r: AnyRow) => fmt(r.created_at) },
    { key: "tenant_id", label: "Đơn vị", get: (r: AnyRow) => tenantName(r.tenant_id) },
    { key: "notification_name", label: "Loại" },
    { key: "category", label: "Nhóm" },
    { key: "severity", label: "Mức" },
    { key: "priority", label: "Ưu tiên" },
    { key: "rendered_title", label: "Tiêu đề" },
    { key: "status", label: "Trạng thái" },
    { key: "locale", label: "Ngôn ngữ" },
  ];

  const resetFilters = () => {
    setQ("");
    setTenantId("all");
    setCategory("all");
    setStatus("all");
    setFrom("");
    setTo("");
  };

  return (
    <Section
      title={`Thông báo (${filtered.length}/${rows.length})`}
      action={
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportCsv(`notifications-${Date.now()}.csv`, exportCols, filtered)}
            disabled={!filtered.length}
          >
            Xuất CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportPdf(
                `notifications-${Date.now()}.pdf`,
                "Danh sách thông báo",
                exportCols,
                filtered,
              )
            }
            disabled={!filtered.length}
          >
            Xuất PDF
          </Button>
          <ReloadButton onClick={reload} loading={loading} />
        </div>
      }
    >
      <div className="grid gap-2 md:grid-cols-6 mb-3">
        <div className="relative md:col-span-2">
          <Search className="absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm nội dung..."
            className="pl-7 h-9"
          />
        </div>
        <Select value={tenantId} onValueChange={setTenantId}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Đơn vị" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả đơn vị</SelectItem>
            {tenants.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Nhóm" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả nhóm</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {statuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-1">
          <DatePicker className="[&_input]:h-9" value={from} onChange={setFrom} />
          <DatePicker className="[&_input]:h-9" value={to} onChange={setTo} />
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={resetFilters}
          className="md:col-span-6 justify-self-start"
        >
          Đặt lại bộ lọc
        </Button>
      </div>
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Không có dữ liệu phù hợp"
        rows={filtered}
        columns={[
          { key: "created_at", label: "Thời gian", render: (r) => fmt(r.created_at) },
          {
            key: "tenant_id",
            label: "Đơn vị",
            render: (r) => <span className="text-xs">{tenantName(r.tenant_id)}</span>,
          },
          { key: "notification_name", label: "Loại" },
          { key: "category", label: "Nhóm" },
          { key: "rendered_title", label: "Tiêu đề" },
          { key: "status", label: "Trạng thái", render: (r) => <StatusBadge value={r.status} /> },
          { key: "priority", label: "Ưu tiên" },
        ]}
      />
    </Section>
  );
}

const SEVERITY_OPTS = ["INFO", "SUCCESS", "WARNING", "HIGH", "CRITICAL"] as const;
const PRIORITY_OPTS = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;

function TypesPanel() {
  const { rows, loading, error, reload } = useTable("notification_types");
  const [editing, setEditing] = useState<AnyRow | null>(null);
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<AnyRow | null>(null);
  const [q, setQ] = useState("");
  const filtered = useMemo(
    () => rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())),
    [rows, q],
  );

  const onDelete = async () => {
    if (!del) return;
    try {
      await getRepositories().notificationsAdmin.deleteType(del.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    toast.success("Đã xoá loại thông báo");
    setDel(null);
    reload();
  };

  return (
    <Section
      title={`Loại thông báo (${filtered.length})`}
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
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="gap-2"
          >
            <Plus className="size-3.5" /> Thêm loại
          </Button>
          <ReloadButton onClick={reload} loading={loading} />
        </div>
      }
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa cấu hình"
        rows={filtered}
        columns={[
          { key: "notification_key", label: "Mã" },
          { key: "notification_name", label: "Tên" },
          { key: "category", label: "Nhóm" },
          { key: "default_severity", label: "Mức" },
          { key: "default_priority", label: "Ưu tiên" },
          {
            key: "default_channels",
            label: "Kênh",
            render: (r) =>
              Array.isArray(r.default_channels) ? r.default_channels.join(", ") : "—",
          },
          {
            key: "is_active",
            label: "Trạng thái",
            render: (r) => <StatusBadge value={r.is_active ? "ACTIVE" : "INACTIVE"} />,
          },
          {
            key: "_actions",
            label: "",
            render: (r) => (
              <div className="flex gap-1 justify-end">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDel(r)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ),
          },
        ]}
      />
      <NotificationTypeEditor
        open={open}
        onOpenChange={setOpen}
        row={editing}
        onSaved={() => {
          setOpen(false);
          reload();
        }}
      />
      <AlertDialog open={!!del} onOpenChange={(v) => !v && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá loại thông báo?</AlertDialogTitle>
            <AlertDialogDescription>
              Xoá "{del?.notification_key}". Hành động không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
}

function NotificationTypeEditor({
  open,
  onOpenChange,
  row,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  row: AnyRow | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    notification_key: "",
    notification_name: "",
    category: "",
    description: "",
    default_severity: "INFO",
    default_priority: "NORMAL",
    default_channels: ["IN_APP"] as string[],
    is_active: true,
    allows_user_opt_out: true,
    supports_digest: false,
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open)
      setForm({
        notification_key: row?.notification_key ?? "",
        notification_name: row?.notification_name ?? "",
        category: row?.category ?? "",
        description: row?.description ?? "",
        default_severity: row?.default_severity ?? "INFO",
        default_priority: row?.default_priority ?? "NORMAL",
        default_channels: Array.isArray(row?.default_channels) ? row!.default_channels : ["IN_APP"],
        is_active: row?.is_active ?? true,
        allows_user_opt_out: row?.allows_user_opt_out ?? true,
        supports_digest: row?.supports_digest ?? false,
      });
  }, [open, row]);
  const toggleCh = (c: string) =>
    setForm((f) => ({
      ...f,
      default_channels: f.default_channels.includes(c)
        ? f.default_channels.filter((x) => x !== c)
        : [...f.default_channels, c],
    }));
  const save = async () => {
    if (!form.notification_key || !form.notification_name) {
      toast.error("Nhập mã & tên");
      return;
    }
    setSaving(true);
    try {
      await getRepositories().notificationsAdmin.upsertType({
        id: row?.id ?? "",
        notification_key: form.notification_key,
        notification_name: form.notification_name,
        category: form.category || "",
        description: form.description || "",
        default_severity: form.default_severity as
          "CRITICAL" | "HIGH" | "INFO" | "SUCCESS" | "WARNING",
        default_priority: form.default_priority as "HIGH" | "LOW" | "NORMAL" | "URGENT",
        default_channels: form.default_channels as (
          "EMAIL" | "IN_APP" | "PUSH" | "SMS" | "VOICE" | "WEBHOOK"
        )[],
        is_active: form.is_active,
        allows_user_opt_out: form.allows_user_opt_out,
        supports_digest: form.supports_digest,
      });
    } catch (e) {
      setSaving(false);
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    setSaving(false);
    toast.success(row ? "Đã cập nhật" : "Đã tạo");
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{row ? "Sửa" : "Thêm"} loại thông báo</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label>Mã *</Label>
            <Input
              value={form.notification_key}
              onChange={(e) => setForm({ ...form, notification_key: e.target.value })}
              placeholder="e.g. training.enroll.confirmed"
            />
          </div>
          <div>
            <Label>Tên hiển thị *</Label>
            <Input
              value={form.notification_name}
              onChange={(e) => setForm({ ...form, notification_name: e.target.value })}
            />
          </div>
          <div>
            <Label>Nhóm</Label>
            <Input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          <div>
            <Label>Mức</Label>
            <Select
              value={form.default_severity}
              onValueChange={(v) => setForm({ ...form, default_severity: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEVERITY_OPTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Ưu tiên</Label>
            <Select
              value={form.default_priority}
              onValueChange={(v) => setForm({ ...form, default_priority: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Mô tả</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
            />
          </div>
          <div className="md:col-span-2">
            <Label>Kênh mặc định</Label>
            <div className="flex gap-2 flex-wrap mt-2">
              {CHANNEL_OPTIONS.map((c) => (
                <label
                  key={c}
                  className="flex items-center gap-1.5 text-sm border rounded-md px-2 py-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.default_channels.includes(c)}
                    onChange={() => toggleCh(c)}
                  />
                  {c}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2">
            <Switch
              checked={form.is_active}
              onCheckedChange={(v) => setForm({ ...form, is_active: v })}
            />{" "}
            Đang hoạt động
          </label>
          <label className="flex items-center gap-2">
            <Switch
              checked={form.allows_user_opt_out}
              onCheckedChange={(v) => setForm({ ...form, allows_user_opt_out: v })}
            />{" "}
            Cho phép người dùng tắt
          </label>
          <label className="flex items-center gap-2">
            <Switch
              checked={form.supports_digest}
              onCheckedChange={(v) => setForm({ ...form, supports_digest: v })}
            />{" "}
            Hỗ trợ digest
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TemplatesPanel() {
  const [rows, setRows] = useState<AnyRow[]>([]);
  const [types, setTypes] = useState<AnyRow[]>([]);
  const [tenants, setTenants] = useState<AnyRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<AnyRow | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AnyRow | null>(null);
  const [versionsFor, setVersionsFor] = useState<AnyRow | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const repos = getRepositories();
      const [t, ty, tn] = await Promise.all([
        repos.notificationsAdmin.listTemplates(500),
        repos.notificationsAdmin.listTypesLite(),
        repos.organizationAdmin.listTenants(),
      ]);
      setRows(t as AnyRow[]);
      setTypes(ty as AnyRow[]);
      setTenants(tn as unknown as AnyRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, []);

  const typeMap = useMemo(() => Object.fromEntries(types.map((t) => [t.id, t])), [types]);
  const tenantMap = useMemo(() => Object.fromEntries(tenants.map((t) => [t.id, t])), [tenants]);
  const filtered = useMemo(
    () => rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())),
    [rows, q],
  );

  const onDelete = async () => {
    if (!deleteTarget) return;
    try {
      await getRepositories().notificationsAdmin.deleteTemplate(deleteTarget.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    toast.success("Đã xoá mẫu");
    setDeleteTarget(null);
    load();
  };

  return (
    <Section
      title={`Mẫu thông báo (${filtered.length})`}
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
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
            className="gap-2"
          >
            <Plus className="size-3.5" /> Thêm mẫu
          </Button>
          <ReloadButton onClick={load} loading={loading} />
        </div>
      }
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa có mẫu"
        rows={filtered}
        columns={[
          { key: "template_key", label: "Mã mẫu" },
          {
            key: "notification_type_id",
            label: "Loại",
            render: (r) => typeMap[r.notification_type_id]?.code ?? "—",
          },
          { key: "channel", label: "Kênh" },
          { key: "default_locale", label: "Ngôn ngữ" },
          {
            key: "tenant_id",
            label: "Phạm vi",
            render: (r) =>
              r.tenant_id ? (
                <Badge variant="secondary">
                  {tenantMap[r.tenant_id]?.name ?? String(r.tenant_id).slice(0, 8)}
                </Badge>
              ) : (
                <Badge variant="outline">Toàn hệ thống</Badge>
              ),
          },
          {
            key: "is_active",
            label: "Hoạt động",
            render: (r) => <StatusBadge value={r.is_active ? "ACTIVE" : "INACTIVE"} />,
          },
          {
            key: "_actions",
            label: "",
            render: (r) => (
              <div className="flex gap-1 justify-end">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setVersionsFor(r)}
                  className="gap-1"
                >
                  <History className="size-3.5" /> Version
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(r);
                    setEditorOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDeleteTarget(r)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <TemplateEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        template={editing}
        types={types}
        tenants={tenants}
        onSaved={() => {
          setEditorOpen(false);
          load();
        }}
      />

      <TemplateVersionsDialog
        template={versionsFor}
        onOpenChange={(v) => !v && setVersionsFor(null)}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá mẫu?</AlertDialogTitle>
            <AlertDialogDescription>
              Xoá "{deleteTarget?.template_key}" cùng toàn bộ version đã lưu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
}

const CHANNEL_OPTIONS = ["IN_APP", "EMAIL", "SMS", "PUSH", "WEBHOOK"] as const;
const LOCALE_OPTIONS = ["vi", "en"] as const;

function TemplateEditorDialog({
  open,
  onOpenChange,
  template,
  types,
  tenants,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  template: AnyRow | null;
  types: AnyRow[];
  tenants: AnyRow[];
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    notification_type_id: "",
    template_key: "default",
    channel: "IN_APP",
    default_locale: "vi",
    tenant_id: "",
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        notification_type_id: template?.notification_type_id ?? types[0]?.id ?? "",
        template_key: template?.template_key ?? "default",
        channel: template?.channel ?? "IN_APP",
        default_locale: template?.default_locale ?? "vi",
        tenant_id: template?.tenant_id ?? "",
        is_active: template?.is_active ?? true,
      });
    }
  }, [open, template, types]);

  const submit = async () => {
    if (!form.notification_type_id) {
      toast.error("Chọn loại thông báo");
      return;
    }
    setSaving(true);
    try {
      await getRepositories().notificationsAdmin.upsertTemplate({
        id: template?.id ?? "",
        tenant_id: form.tenant_id || "",
        notification_type_id: form.notification_type_id,
        template_key: form.template_key,
        channel: form.channel as "EMAIL" | "IN_APP" | "PUSH" | "SMS" | "VOICE" | "WEBHOOK",
        default_locale: form.default_locale,
        is_active: form.is_active,
      });
    } catch (e) {
      setSaving(false);
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    setSaving(false);
    toast.success(template ? "Đã cập nhật mẫu" : "Đã tạo mẫu");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{template ? "Sửa mẫu thông báo" : "Thêm mẫu thông báo"}</DialogTitle>
          <DialogDescription>
            Mẫu định nghĩa kênh và định danh. Nội dung soạn ở tab Version.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Loại thông báo</Label>
              <Select
                value={form.notification_type_id}
                onValueChange={(v) => setForm({ ...form, notification_type_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn..." />
                </SelectTrigger>
                <SelectContent>
                  {types.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.code} — {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Kênh</Label>
              <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNEL_OPTIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Mã mẫu (key)</Label>
              <Input
                value={form.template_key}
                onChange={(e) => setForm({ ...form, template_key: e.target.value })}
                placeholder="default"
              />
            </div>
            <div className="space-y-1">
              <Label>Ngôn ngữ mặc định</Label>
              <Select
                value={form.default_locale}
                onValueChange={(v) => setForm({ ...form, default_locale: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LOCALE_OPTIONS.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Phạm vi tenant</Label>
            <Select
              value={form.tenant_id || "__global__"}
              onValueChange={(v) => setForm({ ...form, tenant_id: v === "__global__" ? "" : v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__global__">Toàn hệ thống (chỉ Quản trị hệ thống)</SelectItem>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={form.is_active}
              onCheckedChange={(v) => setForm({ ...form, is_active: v })}
            />
            <Label>Đang hoạt động</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TemplateVersionsDialog({
  template,
  onOpenChange,
}: {
  template: AnyRow | null;
  onOpenChange: (v: boolean) => void;
}) {
  const [versions, setVersions] = useState<AnyRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    locale: "vi",
    subject: "",
    title: "",
    body: "",
    short_body: "",
    action_label: "",
    action_url: "",
    variable_schema: "{}",
    classification: "INTERNAL",
    publish: false,
  });

  const load = useCallback(async () => {
    if (!template) return;
    setLoading(true);
    try {
      const data = await getRepositories().notificationsAdmin.listTemplateVersions(
        template.id,
        200,
      );
      setVersions(data as AnyRow[]);
    } catch {
      setVersions([]);
    }
    setLoading(false);
  }, [template]);
  useEffect(() => {
    if (template) {
      load();
      setForm((f) => ({ ...f, locale: template.default_locale ?? "vi" }));
    }
  }, [template, load]);

  const submit = async () => {
    if (!template) return;
    let schema: unknown = {};
    try {
      schema = form.variable_schema ? JSON.parse(form.variable_schema) : {};
    } catch {
      toast.error("Variable schema không phải JSON hợp lệ");
      return;
    }
    if (!form.title.trim() || !form.body.trim()) {
      toast.error("Nhập tiêu đề và nội dung");
      return;
    }
    setCreating(true);
    try {
      await getRepositories().notificationsAdmin.createTemplateVersion({
        template_id: template.id,
        locale: form.locale,
        subject: form.subject,
        title: form.title,
        body: form.body,
        short_body: form.short_body,
        action_label: form.action_label,
        action_url: form.action_url,
        variable_schema: schema,
        content_classification: form.classification as
          "INTERNAL" | "PUBLIC" | "RESTRICTED" | "SENSITIVE",
        publish: form.publish,
      });
    } catch (e) {
      setCreating(false);
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    setCreating(false);
    toast.success(form.publish ? "Đã tạo & phát hành version" : "Đã lưu bản nháp");
    setForm((f) => ({
      ...f,
      subject: "",
      title: "",
      body: "",
      short_body: "",
      action_label: "",
      action_url: "",
    }));
    load();
  };

  return (
    <Dialog open={!!template} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="size-4" /> Version của {template?.template_key}
          </DialogTitle>
          <DialogDescription>
            Mỗi lần chỉnh nội dung sẽ tạo version mới. Khi phát hành, version trước đó tự chuyển
            sang trạng thái retired.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border p-3 space-y-3 bg-muted/30">
            <div className="text-sm font-semibold">Tạo version mới</div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Ngôn ngữ</Label>
                <Select value={form.locale} onValueChange={(v) => setForm({ ...form, locale: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCALE_OPTIONS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Phân loại</Label>
                <Select
                  value={form.classification}
                  onValueChange={(v) => setForm({ ...form, classification: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLIC">PUBLIC</SelectItem>
                    <SelectItem value="INTERNAL">INTERNAL</SelectItem>
                    <SelectItem value="CONFIDENTIAL">CONFIDENTIAL</SelectItem>
                    <SelectItem value="RESTRICTED">RESTRICTED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end gap-2 pb-1">
                <Switch
                  checked={form.publish}
                  onCheckedChange={(v) => setForm({ ...form, publish: v })}
                />
                <Label>Phát hành ngay</Label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Chủ đề (email)</Label>
                <Input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Tiêu đề *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Nội dung *</Label>
              <Textarea
                rows={4}
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder="Sử dụng {{variable}} để chèn biến"
              />
            </div>
            <div className="space-y-1">
              <Label>Tóm tắt</Label>
              <Textarea
                rows={2}
                value={form.short_body}
                onChange={(e) => setForm({ ...form, short_body: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Nhãn hành động</Label>
                <Input
                  value={form.action_label}
                  onChange={(e) => setForm({ ...form, action_label: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>URL hành động</Label>
                <Input
                  value={form.action_url}
                  onChange={(e) => setForm({ ...form, action_url: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Variable schema (JSON)</Label>
              <Textarea
                rows={3}
                value={form.variable_schema}
                onChange={(e) => setForm({ ...form, variable_schema: e.target.value })}
                className="font-mono text-xs"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={submit} disabled={creating} className="gap-2">
                <Plus className="size-3.5" /> {creating ? "Đang lưu..." : "Tạo version"}
              </Button>
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold mb-2">Lịch sử version ({versions.length})</div>
            <DataGrid
              empty={loading ? "Đang tải..." : "Chưa có version"}
              rows={versions}
              columns={[
                {
                  key: "version_number",
                  label: "#",
                  render: (r) => <span className="font-mono">v{r.version_number}</span>,
                },
                { key: "locale", label: "Ngôn ngữ" },
                { key: "title_template", label: "Tiêu đề" },
                {
                  key: "is_published",
                  label: "Trạng thái",
                  render: (r) =>
                    r.is_published ? (
                      <Badge>Published</Badge>
                    ) : r.retired_at ? (
                      <Badge variant="secondary">Retired</Badge>
                    ) : (
                      <Badge variant="outline">Draft</Badge>
                    ),
                },
                {
                  key: "template_hash",
                  label: "Hash",
                  render: (r) => (
                    <span className="font-mono text-xs">
                      {String(r.template_hash ?? "").slice(0, 10)}
                    </span>
                  ),
                },
                { key: "created_at", label: "Tạo lúc", render: (r) => fmt(r.created_at) },
                { key: "published_at", label: "Phát hành", render: (r) => fmt(r.published_at) },
              ]}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PoliciesPanel() {
  const { rows, loading, error, reload } = useTable("notification_tenant_policies");
  const tenants = useTenants();
  const [editing, setEditing] = useState<AnyRow | null>(null);
  const [open, setOpen] = useState(false);
  const tenantName = (id: string) =>
    tenants.find((t) => t.id === id)?.name ?? String(id).slice(0, 8);
  return (
    <Section
      title={`Chính sách theo đơn vị (${rows.length})`}
      action={
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="gap-2"
          >
            <Plus className="size-3.5" /> Cấu hình đơn vị
          </Button>
          <ReloadButton onClick={reload} loading={loading} />
        </div>
      }
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Chưa cấu hình"
        rows={rows}
        columns={[
          { key: "tenant_id", label: "Đơn vị", render: (r) => tenantName(r.tenant_id) },
          {
            key: "default_in_app_enabled",
            label: "In-app",
            render: (r) => (r.default_in_app_enabled ? "✓" : "—"),
          },
          {
            key: "default_email_enabled",
            label: "Email",
            render: (r) => (r.default_email_enabled ? "✓" : "—"),
          },
          {
            key: "default_sms_enabled",
            label: "SMS",
            render: (r) => (r.default_sms_enabled ? "✓" : "—"),
          },
          {
            key: "quiet_hours_default_enabled",
            label: "Giờ im lặng",
            render: (r) =>
              r.quiet_hours_default_enabled
                ? `${String(r.quiet_hours_start ?? "").slice(0, 5)} → ${String(r.quiet_hours_end ?? "").slice(0, 5)}`
                : "—",
          },
          { key: "max_notifications_per_user_per_hour", label: "Giới hạn/giờ" },
          {
            key: "_actions",
            label: "",
            render: (r) => (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditing(r);
                  setOpen(true);
                }}
              >
                <Pencil className="size-3.5" />
              </Button>
            ),
          },
        ]}
      />
      <TenantPolicyEditor
        open={open}
        onOpenChange={setOpen}
        row={editing}
        tenants={tenants}
        onSaved={() => {
          setOpen(false);
          reload();
        }}
      />
    </Section>
  );
}

function TenantPolicyEditor({
  open,
  onOpenChange,
  row,
  tenants,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  row: AnyRow | null;
  tenants: AnyRow[];
  onSaved: () => void;
}) {
  interface TenantPolicyForm {
    tenant_id: string;
    default_in_app_enabled: boolean;
    default_email_enabled: boolean;
    default_sms_enabled: boolean;
    default_push_enabled: boolean;
    allow_email: boolean;
    allow_sms: boolean;
    allow_push: boolean;
    default_locale: string;
    default_timezone_name: string;
    quiet_hours_default_enabled: boolean;
    quiet_hours_start: string;
    quiet_hours_end: string;
    urgent_bypass_quiet_hours: boolean;
    critical_bypass_quiet_hours: boolean;
    max_notifications_per_user_per_hour: number;
    max_external_deliveries_per_user_per_hour: number;
    digest_enabled: boolean;
  }
  const [f, setF] = useState<TenantPolicyForm>({
    tenant_id: "",
    default_in_app_enabled: true,
    default_email_enabled: true,
    default_sms_enabled: false,
    default_push_enabled: false,
    allow_email: true,
    allow_sms: false,
    allow_push: false,
    default_locale: "vi",
    default_timezone_name: "Asia/Ho_Chi_Minh",
    quiet_hours_default_enabled: false,
    quiet_hours_start: "22:00",
    quiet_hours_end: "07:00",
    urgent_bypass_quiet_hours: true,
    critical_bypass_quiet_hours: true,
    max_notifications_per_user_per_hour: 50,
    max_external_deliveries_per_user_per_hour: 20,
    digest_enabled: false,
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open)
      setF({
        tenant_id: row?.tenant_id ?? "",
        default_in_app_enabled: row?.default_in_app_enabled ?? true,
        default_email_enabled: row?.default_email_enabled ?? true,
        default_sms_enabled: row?.default_sms_enabled ?? false,
        default_push_enabled: row?.default_push_enabled ?? false,
        allow_email: row?.allow_email ?? true,
        allow_sms: row?.allow_sms ?? false,
        allow_push: row?.allow_push ?? false,
        default_locale: row?.default_locale ?? "vi",
        default_timezone_name: row?.default_timezone_name ?? "Asia/Ho_Chi_Minh",
        quiet_hours_default_enabled: row?.quiet_hours_default_enabled ?? false,
        quiet_hours_start: String(row?.quiet_hours_start ?? "22:00").slice(0, 5),
        quiet_hours_end: String(row?.quiet_hours_end ?? "07:00").slice(0, 5),
        urgent_bypass_quiet_hours: row?.urgent_bypass_quiet_hours ?? true,
        critical_bypass_quiet_hours: row?.critical_bypass_quiet_hours ?? true,
        max_notifications_per_user_per_hour: row?.max_notifications_per_user_per_hour ?? 50,
        max_external_deliveries_per_user_per_hour:
          row?.max_external_deliveries_per_user_per_hour ?? 20,
        digest_enabled: row?.digest_enabled ?? false,
      });
  }, [open, row]);
  const save = async () => {
    if (!f.tenant_id) {
      toast.error("Chọn đơn vị");
      return;
    }
    setSaving(true);
    try {
      await getRepositories().notificationsAdmin.upsertTenantPolicy({
        tenant_id: f.tenant_id,
        default_in_app: f.default_in_app_enabled,
        default_email: f.default_email_enabled,
        default_sms: f.default_sms_enabled,
        default_push: f.default_push_enabled,
        allow_email: f.allow_email,
        allow_sms: f.allow_sms,
        allow_push: f.allow_push,
        default_locale: f.default_locale,
        default_timezone: f.default_timezone_name,
        quiet_hours_enabled: f.quiet_hours_default_enabled,
        quiet_hours_start: f.quiet_hours_start,
        quiet_hours_end: f.quiet_hours_end,
        urgent_bypass: f.urgent_bypass_quiet_hours,
        critical_bypass: f.critical_bypass_quiet_hours,
        max_per_user_per_hour: Number(f.max_notifications_per_user_per_hour),
        max_external_per_user_per_hour: Number(f.max_external_deliveries_per_user_per_hour),
        digest_enabled: f.digest_enabled,
      });
    } catch (e) {
      setSaving(false);
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    setSaving(false);
    toast.success("Đã lưu");
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{row ? "Sửa" : "Cấu hình"} chính sách thông báo theo đơn vị</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label>Đơn vị *</Label>
            <Select
              value={f.tenant_id}
              onValueChange={(v) => setF({ ...f, tenant_id: v })}
              disabled={!!row}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn đơn vị" />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Ngôn ngữ mặc định</Label>
            <Input
              value={f.default_locale}
              onChange={(e) => setF({ ...f, default_locale: e.target.value })}
            />
          </div>
          <div>
            <Label>Múi giờ</Label>
            <Input
              value={f.default_timezone_name}
              onChange={(e) => setF({ ...f, default_timezone_name: e.target.value })}
            />
          </div>
          <div className="md:col-span-2 grid grid-cols-2 gap-2 border rounded-md p-3">
            <div className="text-xs font-semibold col-span-2 text-muted-foreground">
              Kênh bật mặc định
            </div>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.default_in_app_enabled}
                onCheckedChange={(v) => setF({ ...f, default_in_app_enabled: v })}
              />{" "}
              In-app
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.default_email_enabled}
                onCheckedChange={(v) => setF({ ...f, default_email_enabled: v })}
              />{" "}
              Email
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.default_sms_enabled}
                onCheckedChange={(v) => setF({ ...f, default_sms_enabled: v })}
              />{" "}
              SMS
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.default_push_enabled}
                onCheckedChange={(v) => setF({ ...f, default_push_enabled: v })}
              />{" "}
              Push
            </label>
          </div>
          <div className="md:col-span-2 grid grid-cols-2 gap-2 border rounded-md p-3">
            <div className="text-xs font-semibold col-span-2 text-muted-foreground">
              Cho phép kênh
            </div>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.allow_email}
                onCheckedChange={(v) => setF({ ...f, allow_email: v })}
              />{" "}
              Email
            </label>
            <label className="flex items-center gap-2">
              <Switch checked={f.allow_sms} onCheckedChange={(v) => setF({ ...f, allow_sms: v })} />{" "}
              SMS
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.allow_push}
                onCheckedChange={(v) => setF({ ...f, allow_push: v })}
              />{" "}
              Push
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.digest_enabled}
                onCheckedChange={(v) => setF({ ...f, digest_enabled: v })}
              />{" "}
              Digest
            </label>
          </div>
          <div className="md:col-span-2 border rounded-md p-3 grid gap-2">
            <label className="flex items-center gap-2">
              <Switch
                checked={f.quiet_hours_default_enabled}
                onCheckedChange={(v) => setF({ ...f, quiet_hours_default_enabled: v })}
              />{" "}
              Bật giờ im lặng
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Bắt đầu</Label>
                <Input
                  type="time"
                  value={f.quiet_hours_start}
                  onChange={(e) => setF({ ...f, quiet_hours_start: e.target.value })}
                />
              </div>
              <div>
                <Label>Kết thúc</Label>
                <Input
                  type="time"
                  value={f.quiet_hours_end}
                  onChange={(e) => setF({ ...f, quiet_hours_end: e.target.value })}
                />
              </div>
            </div>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.urgent_bypass_quiet_hours}
                onCheckedChange={(v) => setF({ ...f, urgent_bypass_quiet_hours: v })}
              />{" "}
              URGENT vượt giờ im lặng
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={f.critical_bypass_quiet_hours}
                onCheckedChange={(v) => setF({ ...f, critical_bypass_quiet_hours: v })}
              />{" "}
              CRITICAL vượt giờ im lặng
            </label>
          </div>
          <div>
            <Label>Giới hạn thông báo/giờ/user</Label>
            <Input
              type="number"
              value={f.max_notifications_per_user_per_hour}
              onChange={(e) =>
                setF({ ...f, max_notifications_per_user_per_hour: Number(e.target.value) })
              }
            />
          </div>
          <div>
            <Label>Giới hạn kênh ngoài/giờ/user</Label>
            <Input
              type="number"
              value={f.max_external_deliveries_per_user_per_hour}
              onChange={(e) =>
                setF({ ...f, max_external_deliveries_per_user_per_hour: Number(e.target.value) })
              }
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SuppressionsPanel() {
  const { rows, loading, error, reload } = useTable("notification_suppressions");
  return (
    <Section
      title={`Danh sách chặn (${rows.length})`}
      action={<ReloadButton onClick={reload} loading={loading} />}
    >
      {error && <div className="text-sm text-destructive">{error}</div>}
      <DataGrid
        empty="Không có bản ghi"
        rows={rows}
        columns={[
          { key: "created_at", label: "Thời gian", render: (r) => fmt(r.created_at) },
          { key: "channel", label: "Kênh" },
          {
            key: "address_hash",
            label: "Địa chỉ (hash)",
            render: (r) => (
              <span className="font-mono text-xs">{String(r.address_hash ?? "").slice(0, 12)}</span>
            ),
          },
          { key: "reason", label: "Lý do" },
          { key: "suppressed_until", label: "Hết hạn", render: (r) => fmt(r.suppressed_until) },
        ]}
      />
    </Section>
  );
}
