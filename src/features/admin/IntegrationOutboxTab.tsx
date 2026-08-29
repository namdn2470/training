import { useEffect, useMemo, useState } from "react";
import { getRepositories } from "@/data/repository-provider";
import type {
  ConsumerInboxRow,
  DeliveryAttemptRow,
  OutboxEventRow,
  OutboxEventStatus,
  OutboxTenantOption,
} from "@/data/contracts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { RefreshCw, Search, RotateCcw, Eye } from "lucide-react";

type TenantOption = OutboxTenantOption;

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString("vi-VN") : "—");

type BadgeVariant = "default" | "destructive" | "outline" | "secondary";
const STATUS_COLOR: Record<string, BadgeVariant> = {
  PENDING: "secondary",
  QUEUED: "outline",
  DISPATCHING: "outline",
  DISPATCHED: "default",
  FAILED: "destructive",
  DEAD_LETTER: "destructive",
  CANCELLED: "secondary",
};

function StatusBadge({ v }: { v: string | null | undefined }) {
  const key = v ?? "";
  return <Badge variant={STATUS_COLOR[key] ?? "outline"}>{key || "—"}</Badge>;
}

function useTenants() {
  const [rows, setRows] = useState<TenantOption[]>([]);
  useEffect(() => {
    getRepositories()
      .integrationOutboxAdmin.listTenants()
      .then((data) => setRows(data))
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : String(e)));
  }, []);
  return rows;
}

function OutboxEventsPanel() {
  const [rows, setRows] = useState<OutboxEventRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [tenantId, setTenantId] = useState<string>("ALL");
  const [detail, setDetail] = useState<OutboxEventRow | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);
  const tenants = useTenants();

  const load = async () => {
    setLoading(true);
    try {
      const data = await getRepositories().integrationOutboxAdmin.listOutboxEvents({
        status: status !== "ALL" ? (status as OutboxEventStatus) : null,
        tenantId: tenantId !== "ALL" ? tenantId : null,
        limit: 500,
      });
      setRows(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [status, tenantId]);

  const filtered = useMemo(
    () => rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())),
    [rows, q],
  );

  const retry = async (id: string) => {
    setRetrying(id);
    try {
      await getRepositories().integrationOutboxAdmin.retryOutboxEvent(id);
      toast.success("Đã đưa lại vào hàng đợi");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setRetrying(null);
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of rows) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [rows]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {["PENDING", "QUEUED", "FAILED", "DEAD_LETTER"].map((s) => (
          <Card key={s}>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">{s}</div>
              <div className="text-2xl font-bold mt-1">{counts[s] ?? 0}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm event type, aggregate id..."
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Mọi trạng thái</SelectItem>
            {[
              "PENDING",
              "QUEUED",
              "DISPATCHING",
              "DISPATCHED",
              "FAILED",
              "DEAD_LETTER",
              "CANCELLED",
            ].map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={tenantId} onValueChange={setTenantId}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Mọi đơn vị</SelectItem>
            {tenants.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`size-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </Button>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian</TableHead>
              <TableHead>Event type</TableHead>
              <TableHead>Aggregate</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Lần thử</TableHead>
              <TableHead>Lỗi gần nhất</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-6">
                  Không có sự kiện
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">{fmt(r.occurred_at)}</TableCell>
                  <TableCell className="font-mono text-xs">{r.event_type}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {r.aggregate_type}#{String(r.aggregate_id ?? "").slice(0, 8)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge v={r.status} />
                  </TableCell>
                  <TableCell>{r.attempts}</TableCell>
                  <TableCell className="text-xs text-destructive max-w-xs truncate">
                    {r.last_error_message ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setDetail(r)}>
                        <Eye className="size-3.5" />
                      </Button>
                      {["FAILED", "DEAD_LETTER"].includes(r.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => retry(r.id)}
                          disabled={retrying === r.id}
                          className="gap-1"
                        >
                          <RotateCcw className="size-3.5" /> Retry
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Chi tiết Outbox Event</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-muted-foreground">Event:</span>{" "}
                <span className="font-mono">{detail.event_type}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Trạng thái:</span>{" "}
                <StatusBadge v={detail.status} />
              </div>
              <div>
                <span className="text-muted-foreground">Lần thử:</span> {detail.attempts} /{" "}
                <span className="text-muted-foreground">Failed:</span> {fmt(detail.failed_at)} /{" "}
                <span className="text-muted-foreground">Next:</span> {fmt(detail.next_retry_at)}
              </div>
              <div>
                <span className="text-muted-foreground">Lỗi:</span>{" "}
                <span className="text-destructive">{detail.last_error_message ?? "—"}</span>
              </div>
              <div>
                <div className="text-xs font-semibold mb-1 mt-2">Payload</div>
                <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-80">
                  {JSON.stringify(detail.payload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DeliveryAttemptsPanel() {
  const [rows, setRows] = useState<DeliveryAttemptRow[]>([]);
  const [loading, setLoading] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      const data = await getRepositories().integrationOutboxAdmin.listDeliveryAttempts(500);
      setRows(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`size-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </Button>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Kết quả</TableHead>
              <TableHead>Thời lượng (ms)</TableHead>
              <TableHead>Lỗi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                  Chưa có delivery attempt
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">{fmt(r.started_at)}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {String(r.event_id ?? "").slice(0, 12)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.status === "SUCCEEDED" ? "default" : "destructive"}>
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{r.duration_ms ?? "—"}</TableCell>
                  <TableCell className="text-xs text-destructive max-w-xs truncate">
                    {r.error_message ?? "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ConsumerInboxPanel() {
  const [rows, setRows] = useState<ConsumerInboxRow[]>([]);
  const [loading, setLoading] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      const data = await getRepositories().integrationOutboxAdmin.listConsumerInbox(500);
      setRows(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`size-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </Button>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian xử lý</TableHead>
              <TableHead>Consumer</TableHead>
              <TableHead>Event Id</TableHead>
              <TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                  Trống
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{fmt(r.processed_at)}</TableCell>
                  <TableCell className="font-mono text-xs">{r.consumer_code}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {String(r.event_id ?? "").slice(0, 12)}
                  </TableCell>
                  <TableCell>{r.status ? <StatusBadge v={r.status} /> : "—"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export default function IntegrationOutboxTab() {
  return (
    <Tabs defaultValue="events" className="space-y-4">
      <TabsList>
        <TabsTrigger value="events">Outbox events</TabsTrigger>
        <TabsTrigger value="attempts">Delivery attempts</TabsTrigger>
        <TabsTrigger value="inbox">Consumer inbox</TabsTrigger>
      </TabsList>
      <TabsContent value="events">
        <OutboxEventsPanel />
      </TabsContent>
      <TabsContent value="attempts">
        <DeliveryAttemptsPanel />
      </TabsContent>
      <TabsContent value="inbox">
        <ConsumerInboxPanel />
      </TabsContent>
    </Tabs>
  );
}
