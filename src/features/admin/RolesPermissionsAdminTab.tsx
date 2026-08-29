import { useEffect, useMemo, useState } from "react";
import { getRepositories } from "@/data/repository-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { RefreshCw, Search, ShieldCheck, Plus, Pencil, Trash2, Save, X } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";

type Role = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  role_type: string;
  scope_type: string;
  is_system: boolean;
  status: string;
  tenant_id: string | null;
};
type Permission = {
  id: string;
  code: string;
  module: string;
  resource: string;
  action: string;
  risk_level: string;
  description: string | null;
};
type RolePerm = { role_id: string; permission_id: string };
type Tenant = { id: string; name: string; code: string };

const ROLE_TYPES = ["TENANT", "FACILITY", "DEPARTMENT"] as const;
const SCOPE_TYPES = ["TENANT", "FACILITY", "DEPARTMENT"] as const;

export function RolesPermissionsAdminTab() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [perms, setPerms] = useState<Permission[]>([]);
  const [rolePerms, setRolePerms] = useState<RolePerm[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [assignedCounts, setAssignedCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [draftPerms, setDraftPerms] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const repo = getRepositories().roleAdmin;
      const [rolesData, permsData, rpData, tnData, uraData] = await Promise.all([
        repo.listRoles(),
        repo.listPermissions(),
        repo.listRolePermissions(),
        repo.listTenants(),
        repo.listActiveAssignments(),
      ]);
      setRoles(rolesData as Role[]);
      setPerms(permsData as Permission[]);
      setRolePerms(rpData as RolePerm[]);
      setTenants(tnData as Tenant[]);
      const counts: Record<string, number> = {};
      uraData.forEach((r) => {
        counts[r.role_id] = (counts[r.role_id] ?? 0) + 1;
      });
      setAssignedCounts(counts);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setLoading(false);
  };
  useEffect(() => {
    load();
  }, []);

  const filteredRoles = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return roles;
    return roles.filter(
      (r) => r.code.toLowerCase().includes(s) || r.name.toLowerCase().includes(s),
    );
  }, [roles, q]);

  const selected = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );
  const currentPermIds = useMemo(
    () =>
      new Set(
        rolePerms.filter((rp) => rp.role_id === selectedRoleId).map((rp) => rp.permission_id),
      ),
    [rolePerms, selectedRoleId],
  );
  const activePermIds = editMode ? draftPerms : currentPermIds;

  const grouped = useMemo(() => {
    const g: Record<string, Permission[]> = {};
    perms.forEach((p) => {
      (g[p.module] ??= []).push(p);
    });
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [perms]);

  const startEdit = () => {
    if (!selected) return;
    if (selected.is_system) {
      toast.error("Không được sửa vai trò hệ thống");
      return;
    }
    setDraftPerms(new Set(currentPermIds));
    setEditMode(true);
  };

  const togglePerm = (id: string) => {
    setDraftPerms((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleModule = (list: Permission[], allOn: boolean) => {
    setDraftPerms((prev) => {
      const n = new Set(prev);
      list.forEach((p) => {
        if (allOn) n.delete(p.id);
        else n.add(p.id);
      });
      return n;
    });
  };

  const doSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await getRepositories().roleAdmin.setRolePermissions({
        roleId: selected.id,
        permissionIds: Array.from(draftPerms),
      });
    } catch (e) {
      setSaving(false);
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    setSaving(false);
    toast.success("Đã cập nhật quyền");
    setEditMode(false);
    setConfirmSave(false);
    load();
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    try {
      await getRepositories().roleAdmin.deleteRole(deleteTarget.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
      return;
    }
    toast.success("Đã xoá vai trò");
    if (selectedRoleId === deleteTarget.id) setSelectedRoleId(null);
    setDeleteTarget(null);
    load();
  };

  const changed =
    editMode &&
    (draftPerms.size !== currentPermIds.size ||
      Array.from(draftPerms).some((id) => !currentPermIds.has(id)));

  return (
    <Card>
      <CardContent className="p-4">
        {error && <div className="mb-3 text-sm text-destructive">{error}</div>}
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="text-sm text-muted-foreground">
            Tạo vai trò tuỳ chỉnh theo tenant, gán/xoá quyền theo module. Vai trò hệ thống chỉ đọc.
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setEditorOpen(true);
              }}
              className="gap-2"
            >
              <Plus className="size-3.5" /> Tạo vai trò
            </Button>
            <Button size="sm" variant="outline" onClick={load} disabled={loading} className="gap-2">
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Làm mới
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-4">
          <div className="border rounded-md">
            <div className="p-2 border-b">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Tìm role..."
                  className="pl-7 h-8"
                />
              </div>
            </div>
            <ScrollArea className="h-[560px]">
              <div className="p-1">
                {filteredRoles.map((r) => {
                  const count = rolePerms.filter((rp) => rp.role_id === r.id).length;
                  const active = r.id === selectedRoleId;
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        if (editMode && changed) {
                          toast.error("Lưu hoặc huỷ chỉnh sửa trước khi chuyển vai trò");
                          return;
                        }
                        setSelectedRoleId(r.id);
                        setEditMode(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-md hover:bg-muted flex items-start gap-2 ${active ? "bg-muted" : ""}`}
                    >
                      <ShieldCheck className="size-4 mt-0.5 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs truncate">{r.code}</span>
                          {r.is_system && (
                            <Badge variant="secondary" className="h-4 text-[10px]">
                              SYS
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm truncate">{r.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {count} quyền · {r.scope_type}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {!filteredRoles.length && (
                  <div className="text-sm text-muted-foreground p-4 text-center">Không có role</div>
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="border rounded-md p-3">
            {!selected ? (
              <div className="text-sm text-muted-foreground py-10 text-center">
                Chọn một vai trò để xem/chỉnh quyền
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold">{selected.name}</h3>
                      <Badge variant="outline" className="font-mono text-xs">
                        {selected.code}
                      </Badge>
                      {selected.is_system && <Badge variant="secondary">Hệ thống</Badge>}
                      <Badge variant="outline">{selected.role_type}</Badge>
                      <Badge variant="outline">{selected.scope_type}</Badge>
                      {selected.tenant_id && (
                        <Badge variant="outline">
                          {tenants.find((t) => t.id === selected.tenant_id)?.name ?? "tenant"}
                        </Badge>
                      )}
                    </div>
                    {selected.description && (
                      <p className="text-sm text-muted-foreground mt-1">{selected.description}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {!selected.is_system && !editMode && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditing(selected);
                            setEditorOpen(true);
                          }}
                          className="gap-1"
                        >
                          <Pencil className="size-3.5" /> Sửa
                        </Button>
                        <Button size="sm" variant="outline" onClick={startEdit} className="gap-1">
                          <Pencil className="size-3.5" /> Sửa quyền
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDeleteTarget(selected)}
                          className="gap-1 text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </>
                    )}
                    {editMode && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => setConfirmSave(true)}
                          disabled={!changed}
                          className="gap-1"
                        >
                          <Save className="size-3.5" /> Lưu ({draftPerms.size})
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditMode(false)}
                          className="gap-1"
                        >
                          <X className="size-3.5" /> Huỷ
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-sm">
                  <span className="font-medium">{activePermIds.size}</span> quyền /{" "}
                  <span className="text-muted-foreground">{perms.length} tổng</span>
                  {editMode && changed && (
                    <Badge variant="secondary" className="ml-2">
                      Có thay đổi
                    </Badge>
                  )}
                </div>
                <ScrollArea className="h-[460px] pr-2">
                  <div className="space-y-4">
                    {grouped.map(([module, list]) => {
                      const has = list.filter((p) => activePermIds.has(p.id));
                      if (!editMode && !has.length) return null;
                      const allOn = has.length === list.length;
                      return (
                        <div key={module}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="text-xs font-semibold text-muted-foreground uppercase">
                              {module} ({has.length}/{list.length})
                            </div>
                            {editMode && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 text-xs"
                                onClick={() => toggleModule(list, allOn)}
                              >
                                {allOn ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                              </Button>
                            )}
                          </div>
                          <div className="rounded-md border overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  {editMode && <TableHead className="w-10"></TableHead>}
                                  <TableHead className="w-[280px]">Mã</TableHead>
                                  <TableHead>Mô tả</TableHead>
                                  <TableHead className="w-24">Risk</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {(editMode ? list : has).map((p) => (
                                  <TableRow key={p.id}>
                                    {editMode && (
                                      <TableCell>
                                        <Checkbox
                                          checked={draftPerms.has(p.id)}
                                          onCheckedChange={() => togglePerm(p.id)}
                                        />
                                      </TableCell>
                                    )}
                                    <TableCell className="font-mono text-xs">{p.code}</TableCell>
                                    <TableCell className="text-sm">
                                      {p.description ?? `${p.resource}.${p.action}`}
                                    </TableCell>
                                    <TableCell>
                                      <Badge
                                        variant={
                                          p.risk_level === "HIGH" || p.risk_level === "CRITICAL"
                                            ? "destructive"
                                            : p.risk_level === "MEDIUM"
                                              ? "secondary"
                                              : "outline"
                                        }
                                        className="text-[10px]"
                                      >
                                        {p.risk_level}
                                      </Badge>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      );
                    })}
                    {!editMode && activePermIds.size === 0 && (
                      <div className="text-sm text-muted-foreground py-4 text-center">
                        Vai trò này chưa được gán quyền nào
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        </div>

        <RoleEditorDialog
          open={editorOpen}
          onOpenChange={setEditorOpen}
          role={editing}
          tenants={tenants}
          onSaved={(id) => {
            setEditorOpen(false);
            load().then(() => id && setSelectedRoleId(id));
          }}
        />

        <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xoá vai trò "{deleteTarget?.name}"?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteTarget && (assignedCounts[deleteTarget.id] ?? 0) > 0
                  ? `Vai trò đang được gán cho ${assignedCounts[deleteTarget.id]} người dùng — hệ thống sẽ từ chối xoá.`
                  : "Toàn bộ liên kết quyền của vai trò cũng sẽ bị xoá. Hành động không thể hoàn tác."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Huỷ</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete}>Xoá</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={confirmSave} onOpenChange={setConfirmSave}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận lưu quyền</AlertDialogTitle>
              <AlertDialogDescription>
                Sẽ áp dụng {draftPerms.size} quyền cho vai trò <strong>{selected?.name}</strong>.
                Người dùng đang được gán vai trò này sẽ có quyền truy cập thay đổi ngay lập tức.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Huỷ</AlertDialogCancel>
              <AlertDialogAction onClick={doSave} disabled={saving}>
                {saving ? "Đang lưu..." : "Xác nhận"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}

function RoleEditorDialog({
  open,
  onOpenChange,
  role,
  tenants,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  role: Role | null;
  tenants: Tenant[];
  onSaved: (id: string | null) => void;
}) {
  const [form, setForm] = useState({
    tenant_id: "",
    code: "",
    name: "",
    description: "",
    role_type: "TENANT",
    scope_type: "TENANT",
    status: "ACTIVE",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        tenant_id: role?.tenant_id ?? tenants[0]?.id ?? "",
        code: role?.code ?? "",
        name: role?.name ?? "",
        description: role?.description ?? "",
        role_type: role?.role_type ?? "TENANT",
        scope_type: role?.scope_type ?? "TENANT",
        status: role?.status ?? "ACTIVE",
      });
    }
  }, [open, role, tenants]);

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Nhập tên vai trò");
      return;
    }
    setSaving(true);
    const repo = getRepositories().roleAdmin;
    if (role) {
      try {
        const result = await repo.updateRole({
          id: role.id,
          name: form.name,
          description: form.description,
          status: form.status as "ACTIVE" | "INACTIVE",
        });
        setSaving(false);
        toast.success("Đã cập nhật vai trò");
        onSaved(result.id ?? role.id);
      } catch (e) {
        setSaving(false);
        toast.error(e instanceof Error ? e.message : String(e));
      }
    } else {
      if (!form.code.trim()) {
        toast.error("Nhập mã vai trò");
        setSaving(false);
        return;
      }
      if (!form.tenant_id) {
        toast.error("Chọn tenant");
        setSaving(false);
        return;
      }
      try {
        const result = await repo.createRole({
          tenantId: form.tenant_id,
          code: form.code,
          name: form.name,
          description: form.description,
          roleType: form.role_type as "SYSTEM" | "TENANT" | "FACILITY" | "DEPARTMENT",
          scopeType: form.scope_type as "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT",
        });
        setSaving(false);
        toast.success("Đã tạo vai trò");
        onSaved(result.id ?? null);
      } catch (e) {
        setSaving(false);
        toast.error(e instanceof Error ? e.message : String(e));
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{role ? "Sửa vai trò" : "Tạo vai trò mới"}</DialogTitle>
          <DialogDescription>
            Vai trò tuỳ chỉnh gắn với một tenant. Mã vai trò phải là duy nhất trong tenant và không
            đổi được sau khi tạo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {!role && (
            <>
              <div className="space-y-1">
                <Label>Tenant</Label>
                <Select
                  value={form.tenant_id}
                  onValueChange={(v) => setForm({ ...form, tenant_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn tenant..." />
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
              <div className="space-y-1">
                <Label>Mã vai trò</Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, "_") })
                  }
                  placeholder="VD: CUSTOM_MANAGER"
                />
              </div>
            </>
          )}
          <div className="space-y-1">
            <Label>Tên hiển thị</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>Mô tả</Label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          {!role ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Loại</Label>
                <Select
                  value={form.role_type}
                  onValueChange={(v) => setForm({ ...form, role_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_TYPES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Phạm vi</Label>
                <Select
                  value={form.scope_type}
                  onValueChange={(v) => setForm({ ...form, scope_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCOPE_TYPES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                  <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Đang lưu..." : role ? "Cập nhật" : "Tạo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
