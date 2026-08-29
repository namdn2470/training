import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { DatePicker } from "@/components/app/DatePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { RefreshCw, Plus, Pencil, Trash2, Check, X, FileDown } from "lucide-react";
import { getRepositories } from "@/data/repository-provider";
import { isOk } from "@/application/common";
import type {
  AuditRetentionPolicyRecord,
  AuditExportRequestRecord,
  AuditEventCategory,
  AuditRetentionStatus,
  AuditExportStatus,
} from "@/data/contracts";

interface TenantOption {
  id: string;
  name: string;
}

interface PolicyForm {
  tenant_id: string;
  event_category: AuditEventCategory;
  min_retention_days: number | string;
  legal_hold: boolean;
  status: AuditRetentionStatus;
  description: string;
}

interface ExportForm {
  tenant_id: string;
  reason: string;
  from: string;
  to: string;
  category: string;
}

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString("vi-VN") : "—");

const CATEGORIES: readonly AuditEventCategory[] = [
  "AUTH",
  "AUTHORIZATION",
  "RBAC",
  "ORGANIZATION",
  "CONFIGURATION",
  "SYSTEM",
  "SECURITY",
  "DATA",
  "API",
  "INTEGRATION",
];
const RET_STATUS: readonly AuditRetentionStatus[] = ["ACTIVE", "ARCHIVED", "LEGAL_HOLD", "EXPIRED"];
const EXP_STATUS: readonly AuditExportStatus[] = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

function toMessage(e: unknown, fallback: string): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "object" && e !== null && "message" in e) {
    const m = (e as { message?: unknown }).message;
    if (typeof m === "string") return m;
  }
  return fallback;
}

function useTenants(): TenantOption[] {
  const [rows, setRows] = useState<TenantOption[]>([]);
  useEffect(() => {
    (async () => {
      const res = await getRepositories().organization.listTenants();
      if (isOk(res)) {
        setRows(res.value.map((t) => ({ id: t.id, name: t.name })));
      } else {
        setRows([]);
      }
    })();
  }, []);
  return rows;
}

/* ---------------------------- Retention Policies --------------------------- */
function RetentionPanel() {
  const [rows, setRows] = useState<AuditRetentionPolicyRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AuditRetentionPolicyRecord | null>(null);
  const [del, setDel] = useState<AuditRetentionPolicyRecord | null>(null);
  const tenants = useTenants();
  const tenantName = (id: string) =>
    tenants.find((t) => t.id === id)?.name ?? String(id).slice(0, 8);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getRepositories().auditAdmin.listRetentionPolicies();
      setRows(data);
    } catch (e) {
      toast.error(toMessage(e, "Không tải được chính sách"));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const onDelete = async () => {
    if (!del) return;
    try {
      await getRepositories().auditAdmin.retentionPolicyDelete(del.id);
      toast.success("Đã xoá");
      setDel(null);
      load();
    } catch (e) {
      toast.error(toMessage(e, "Không xoá được"));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="gap-2"
        >
          <Plus className="size-3.5" /> Thêm chính sách
        </Button>
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`size-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </Button>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Đơn vị</TableHead>
              <TableHead>Nhóm sự kiện</TableHead>
              <TableHead>Ngày lưu tối thiểu</TableHead>
              <TableHead>Legal hold</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Mô tả</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-6">
                  Chưa có chính sách
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{tenantName(r.tenant_id ?? "")}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.event_category}</Badge>
                  </TableCell>
                  <TableCell>{r.min_retention_days} ngày</TableCell>
                  <TableCell>
                    {r.legal_hold ? <Badge variant="destructive">HOLD</Badge> : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge>{r.status}</Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground text-xs">
                    {r.description ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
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
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PolicyEditor
        open={open}
        onOpenChange={setOpen}
        row={editing}
        tenants={tenants}
        onSaved={() => {
          setOpen(false);
          load();
        }}
      />
      <AlertDialog open={!!del} onOpenChange={(v) => !v && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá chính sách?</AlertDialogTitle>
            <AlertDialogDescription>
              Xoá chính sách nhóm "{del?.event_category}". Hành động không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PolicyEditor({
  open,
  onOpenChange,
  row,
  tenants,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  row: AuditRetentionPolicyRecord | null;
  tenants: TenantOption[];
  onSaved: () => void;
}) {
  const [f, setF] = useState<PolicyForm>({
    tenant_id: "",
    event_category: "SYSTEM",
    min_retention_days: 365,
    legal_hold: false,
    status: "ACTIVE",
    description: "",
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open)
      setF({
        tenant_id: row?.tenant_id ?? "",
        event_category: (row?.event_category as AuditEventCategory) ?? "SYSTEM",
        min_retention_days: row?.min_retention_days ?? 365,
        legal_hold: row?.legal_hold ?? false,
        status: (row?.status as AuditRetentionStatus) ?? "ACTIVE",
        description: row?.description ?? "",
      });
  }, [open, row]);

  const save = async () => {
    if (!f.tenant_id) return toast.error("Chọn đơn vị");
    setSaving(true);
    try {
      // p_id: null for create-path (SQL branches INSERT vs UPDATE on IS NULL).
      await getRepositories().auditAdmin.retentionPolicyUpsert({
        id: row?.id ?? null,
        tenantId: f.tenant_id,
        eventCategory: f.event_category,
        minRetentionDays: Number(f.min_retention_days),
        legalHold: f.legal_hold,
        status: f.status,
        description: f.description || "",
      });
      toast.success(row ? "Đã cập nhật" : "Đã tạo");
      onSaved();
    } catch (e) {
      toast.error(toMessage(e, "Không lưu được"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{row ? "Sửa" : "Thêm"} chính sách lưu trữ</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div>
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
            <Label>Nhóm sự kiện</Label>
            <Select
              value={f.event_category}
              onValueChange={(v) => setF({ ...f, event_category: v as AuditEventCategory })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Số ngày lưu tối thiểu</Label>
            <Input
              type="number"
              value={f.min_retention_days}
              onChange={(e) => setF({ ...f, min_retention_days: e.target.value })}
            />
          </div>
          <div>
            <Label>Trạng thái</Label>
            <Select
              value={f.status}
              onValueChange={(v) => setF({ ...f, status: v as AuditRetentionStatus })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RET_STATUS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2">
            <Switch checked={f.legal_hold} onCheckedChange={(v) => setF({ ...f, legal_hold: v })} />{" "}
            Legal hold (không xoá)
          </label>
          <div>
            <Label>Mô tả</Label>
            <Textarea
              rows={2}
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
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

/* ------------------------------ Export Requests ---------------------------- */
function ExportRequestsPanel() {
  const [rows, setRows] = useState<AuditExportRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<AuditExportStatus | "ALL">("ALL");
  const tenants = useTenants();
  const tenantName = (id: string) =>
    tenants.find((t) => t.id === id)?.name ?? String(id).slice(0, 8);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getRepositories().auditAdmin.listExportRequests(statusFilter);
      setRows(data);
    } catch (e) {
      toast.error(toMessage(e, "Không tải được yêu cầu"));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [statusFilter]);

  const resolve = async (id: string, newStatus: AuditExportStatus) => {
    const notes = window.prompt(`Ghi chú (${newStatus}):`) ?? "";
    try {
      await getRepositories().auditAdmin.exportRequestResolve({ id, newStatus, notes });
      toast.success("Đã cập nhật");
      load();
    } catch (e) {
      toast.error(toMessage(e, "Không cập nhật được"));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2 flex-wrap">
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as AuditExportStatus | "ALL")}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Mọi trạng thái</SelectItem>
            {EXP_STATUS.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setOpen(true)} className="gap-2">
          <Plus className="size-3.5" /> Tạo yêu cầu
        </Button>
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={`size-4 mr-1 ${loading ? "animate-spin" : ""}`} /> Tải lại
        </Button>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian</TableHead>
              <TableHead>Đơn vị</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Lý do</TableHead>
              <TableHead>Kết quả</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                  Không có yêu cầu
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">{fmt(r.created_at)}</TableCell>
                  <TableCell>{tenantName(r.tenant_id ?? "")}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        r.status === "COMPLETED" || r.status === "APPROVED"
                          ? "default"
                          : r.status === "REJECTED" || r.status === "FAILED"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{r.reason ?? "—"}</TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                    {r.notes ?? (r.resolved_at ? fmt(r.resolved_at) : "—")}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.status === "REQUESTED" ? (
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => resolve(r.id, "APPROVED")}
                          className="text-green-600 gap-1"
                        >
                          <Check className="size-3.5" /> Duyệt
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => resolve(r.id, "REJECTED")}
                          className="text-destructive gap-1"
                        >
                          <X className="size-3.5" /> Từ chối
                        </Button>
                      </div>
                    ) : r.status === "APPROVED" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => resolve(r.id, "COMPLETED")}
                        className="gap-1"
                      >
                        <FileDown className="size-3.5" /> Đánh dấu hoàn tất
                      </Button>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <ExportRequestCreator
        open={open}
        onOpenChange={setOpen}
        tenants={tenants}
        onSaved={() => {
          setOpen(false);
          load();
        }}
      />
    </div>
  );
}

function ExportRequestCreator({
  open,
  onOpenChange,
  tenants,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenants: TenantOption[];
  onSaved: () => void;
}) {
  const [f, setF] = useState<ExportForm>({
    tenant_id: "",
    reason: "",
    from: "",
    to: "",
    category: "",
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setF({ tenant_id: "", reason: "", from: "", to: "", category: "" });
  }, [open]);

  const save = async () => {
    if (!f.tenant_id) return toast.error("Chọn đơn vị");
    const filter: Record<string, string> = {};
    if (f.from) filter.from = f.from;
    if (f.to) filter.to = f.to;
    if (f.category) filter.event_category = f.category;
    setSaving(true);
    try {
      await getRepositories().auditAdmin.exportRequestCreate({
        tenantId: f.tenant_id,
        reason: f.reason || "",
        filter,
      });
      toast.success("Đã tạo yêu cầu");
      onSaved();
    } catch (e) {
      toast.error(toMessage(e, "Không tạo được yêu cầu"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Tạo yêu cầu xuất audit</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div>
            <Label>Đơn vị *</Label>
            <Select value={f.tenant_id} onValueChange={(v) => setF({ ...f, tenant_id: v })}>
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
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Từ</Label>
              <DatePicker value={f.from} onChange={(v) => setF({ ...f, from: v })} />
            </div>
            <div>
              <Label>Đến</Label>
              <DatePicker value={f.to} onChange={(v) => setF({ ...f, to: v })} />
            </div>
          </div>
          <div>
            <Label>Nhóm sự kiện (tuỳ chọn)</Label>
            <Select
              value={f.category || "ALL"}
              onValueChange={(v) => setF({ ...f, category: v === "ALL" ? "" : v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Lý do</Label>
            <Textarea
              rows={3}
              value={f.reason}
              onChange={(e) => setF({ ...f, reason: e.target.value })}
              placeholder="Nêu rõ mục đích xuất..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Đang lưu..." : "Gửi yêu cầu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AuditAdminTab() {
  return (
    <Tabs defaultValue="retention" className="space-y-4">
      <TabsList>
        <TabsTrigger value="retention">Chính sách lưu trữ</TabsTrigger>
        <TabsTrigger value="exports">Yêu cầu xuất</TabsTrigger>
      </TabsList>
      <TabsContent value="retention">
        <RetentionPanel />
      </TabsContent>
      <TabsContent value="exports">
        <ExportRequestsPanel />
      </TabsContent>
    </Tabs>
  );
}
