import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Pencil, Users2, ScrollText, ShieldCheck, Search } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminTenants,
  useAdminFacilities,
  useAdminDepartments,
  useAdminMemberships,
  useUpsertMembership,
  useDeleteMembership,
  type MembershipRow,
} from "@/features/organization/use-admin-organization";
import {
  useAdminUsers,
  useAdminRoles,
  useGrantRole,
  useRevokeRole,
  type AdminUserProfile,
} from "@/features/identity/use-admin-users";
import { useAuditEvents } from "@/features/identity/use-audit-events";

export const Route = createFileRoute("/_authenticated/quan-tri/thanh-vien")({
  head: () => ({
    meta: [
      { title: "Thành viên & Vai trò theo tổ chức" },
      {
        name: "description",
        content:
          "Gán thành viên (membership) và vai trò theo tenant/cơ sở/khoa phòng, kèm nhật ký kiểm toán.",
      },
    ],
  }),
  component: Page,
});

const MEMBERSHIP_TYPES = ["STAFF", "MANAGER", "TRAINEE", "OBSERVER", "EXTERNAL"] as const;
const MEMBERSHIP_STATUSES = ["ACTIVE", "SUSPENDED", "INACTIVE"] as const;

function Page() {
  const tenants = useAdminTenants();
  const [tenantId, setTenantId] = useState<string | null>(null);

  const activeTenant = useMemo(
    () => (tenantId ? (tenants.data ?? []).find((t) => t.id === tenantId) : null),
    [tenantId, tenants.data],
  );

  useEffect(() => {
    if (!tenantId && (tenants.data ?? []).length > 0) {
      setTenantId(tenants.data![0].id);
    }
  }, [tenantId, tenants.data]);

  return (
    <div className="space-y-6">
      <PageHeader title="Thành viên & Vai trò theo tổ chức" />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <Label className="text-sm font-medium">Tenant</Label>
          <Select value={tenantId ?? ""} onValueChange={(v) => setTenantId(v || null)}>
            <SelectTrigger className="w-72">
              <SelectValue placeholder="Chọn tenant…" />
            </SelectTrigger>
            <SelectContent>
              {(tenants.data ?? []).map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name} <span className="text-muted-foreground">· {t.code}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {activeTenant && (
            <Badge variant="outline" className="font-mono text-[11px]">
              {activeTenant.code}
            </Badge>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members" className="gap-2">
            <Users2 className="size-4" /> Thành viên & Vai trò
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-2">
            <ScrollText className="size-4" /> Nhật ký kiểm toán
          </TabsTrigger>
        </TabsList>
        <TabsContent value="members" className="mt-4">
          {tenantId ? (
            <MembershipsTab tenantId={tenantId} />
          ) : (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                Chọn tenant để bắt đầu.
              </CardContent>
            </Card>
          )}
        </TabsContent>
        <TabsContent value="audit" className="mt-4">
          <AuditTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============= MEMBERSHIPS TAB =============

function MembershipsTab({ tenantId }: { tenantId: string }) {
  const memberships = useAdminMemberships({ tenantId });
  const users = useAdminUsers();
  const facilities = useAdminFacilities(tenantId);
  const departments = useAdminDepartments(tenantId);

  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<MembershipRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<MembershipRow | null>(null);
  const [rolesFor, setRolesFor] = useState<MembershipRow | null>(null);

  const del = useDeleteMembership();

  const userById = useMemo(() => {
    const m = new Map<string, AdminUserProfile>();
    (users.data ?? []).forEach((u) => m.set(u.auth_user_id, u));
    return m;
  }, [users.data]);
  const facilityById = useMemo(
    () => new Map((facilities.data ?? []).map((f) => [f.id, f])),
    [facilities.data],
  );
  const deptById = useMemo(
    () => new Map((departments.data ?? []).map((d) => [d.id, d])),
    [departments.data],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = memberships.data ?? [];
    if (!q) return list;
    return list.filter((m) => {
      const u = userById.get(m.user_id);
      const hay = [
        u?.display_name,
        u?.email_normalized,
        u?.full_name,
        facilityById.get(m.facility_id ?? "")?.name,
        deptById.get(m.department_id ?? "")?.name,
        m.membership_type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [memberships.data, search, userById, facilityById, deptById]);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Danh sách thành viên</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            {memberships.data?.length ?? 0} thành viên · {facilities.data?.length ?? 0} cơ sở
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="size-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input
              placeholder="Tìm tên, email, khoa…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 w-64"
            />
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4 mr-1" /> Thêm thành viên
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Người dùng</TableHead>
                <TableHead>Cơ sở</TableHead>
                <TableHead>Khoa/Phòng</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Chính</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {memberships.isLoading && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                    Đang tải…
                  </TableCell>
                </TableRow>
              )}
              {!memberships.isLoading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                    Chưa có thành viên nào.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((m) => {
                const u = userById.get(m.user_id);
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="font-medium">{u?.display_name ?? m.user_id.slice(0, 8)}</div>
                      <div className="text-xs text-muted-foreground">
                        {u?.email_normalized ?? "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {facilityById.get(m.facility_id ?? "")?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {deptById.get(m.department_id ?? "")?.name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{m.membership_type}</Badge>
                    </TableCell>
                    <TableCell>
                      {m.is_primary ? <Badge>Chính</Badge> : <span className="text-xs">—</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.status === "ACTIVE" ? "default" : "secondary"}>
                        {m.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setRolesFor(m)}
                          title="Phân vai trò"
                        >
                          <ShieldCheck className="size-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(m)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setDeleting(m)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {(creating || editing) && (
        <MembershipDialog
          tenantId={tenantId}
          initial={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa thành viên?</AlertDialogTitle>
            <AlertDialogDescription>
              Thao tác này gỡ thành viên khỏi cơ sở/khoa phòng đã chọn. Vai trò gán trước đó không
              bị tự động thu hồi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting)
                  del.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {rolesFor && (
        <RoleAssignmentDialog
          tenantId={tenantId}
          membership={rolesFor}
          user={userById.get(rolesFor.user_id) ?? null}
          onClose={() => setRolesFor(null)}
        />
      )}
    </Card>
  );
}

// ============= MEMBERSHIP DIALOG =============

function MembershipDialog({
  tenantId,
  initial,
  onClose,
}: {
  tenantId: string;
  initial: MembershipRow | null;
  onClose: () => void;
}) {
  const users = useAdminUsers();
  const facilities = useAdminFacilities(tenantId);
  const [facilityId, setFacilityId] = useState<string | null>(initial?.facility_id ?? null);
  const departments = useAdminDepartments(tenantId, facilityId);
  const upsert = useUpsertMembership();

  const [userId, setUserId] = useState<string>(initial?.user_id ?? "");
  const [deptId, setDeptId] = useState<string | null>(initial?.department_id ?? null);
  const [type, setType] = useState<string>(initial?.membership_type ?? "STAFF");
  const [status, setStatus] = useState<string>(initial?.status ?? "ACTIVE");
  const [isPrimary, setIsPrimary] = useState<boolean>(initial?.is_primary ?? false);

  const submit = () => {
    if (!userId) return;
    upsert.mutate(
      {
        id: initial?.id ?? null,
        tenant_id: tenantId,
        user_id: userId,
        facility_id: facilityId,
        department_id: deptId,
        membership_type: type,
        is_primary: isPrimary,
        status,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Chỉnh sửa thành viên" : "Thêm thành viên"}</DialogTitle>
          <DialogDescription>
            Gán người dùng vào tenant, cơ sở và khoa/phòng phù hợp.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Người dùng</Label>
            <Select value={userId} onValueChange={setUserId} disabled={!!initial}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn người dùng…" />
              </SelectTrigger>
              <SelectContent>
                {(users.data ?? []).map((u) => (
                  <SelectItem key={u.auth_user_id} value={u.auth_user_id}>
                    {u.display_name} · {u.email_normalized ?? "—"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Cơ sở</Label>
              <Select
                value={facilityId ?? "__none"}
                onValueChange={(v) => {
                  setFacilityId(v === "__none" ? null : v);
                  setDeptId(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Không chọn</SelectItem>
                  {(facilities.data ?? []).map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Khoa/Phòng</Label>
              <Select
                value={deptId ?? "__none"}
                onValueChange={(v) => setDeptId(v === "__none" ? null : v)}
                disabled={!facilityId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Không chọn</SelectItem>
                  {(departments.data ?? []).map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Loại</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEMBERSHIP_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Trạng thái</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEMBERSHIP_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label className="text-sm">Đơn vị chính</Label>
              <p className="text-xs text-muted-foreground">
                Mỗi người chỉ có một đơn vị chính/tenant.
              </p>
            </div>
            <Switch checked={isPrimary} onCheckedChange={setIsPrimary} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button onClick={submit} disabled={!userId || upsert.isPending}>
            {upsert.isPending ? "Đang lưu…" : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============= ROLE ASSIGNMENT DIALOG =============

function RoleAssignmentDialog({
  tenantId,
  membership,
  user,
  onClose,
}: {
  tenantId: string;
  membership: MembershipRow;
  user: AdminUserProfile | null;
  onClose: () => void;
}) {
  const roles = useAdminRoles();
  const grant = useGrantRole();
  const revoke = useRevokeRole();

  const assigned = user?.roles ?? [];
  const assignedByCode = new Map(assigned.map((r) => [r.role_code, r]));
  const busy = grant.isPending || revoke.isPending;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Phân vai trò · {user?.display_name ?? membership.user_id}</DialogTitle>
          <DialogDescription>
            Cấp/thu hồi vai trò trong phạm vi tenant hiện tại. Vai trò khác phạm vi được quản lý ở
            trang Quản trị người dùng.
          </DialogDescription>
        </DialogHeader>

        {assigned.length > 0 && (
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs font-medium text-muted-foreground mb-2">
              Vai trò hiện tại ({assigned.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {assigned.map((r) => (
                <Badge key={r.assignment_id} variant="secondary" className="gap-1 pl-2 pr-1">
                  {r.role_name}
                  <span className="text-[10px] text-muted-foreground">· {r.scope_type}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-4 w-4 p-0"
                    disabled={busy}
                    onClick={() => revoke.mutate({ assignment_id: r.assignment_id })}
                    aria-label={`Thu hồi ${r.role_name}`}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="max-h-80 overflow-y-auto rounded-lg border divide-y">
          {roles.isLoading && (
            <div className="p-3 text-sm text-muted-foreground">Đang tải…</div>
          )}
          {(roles.data ?? []).map((r) => {
            const current = assignedByCode.get(r.code);
            const scope = r.scope_type as "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT";
            return (
              <div key={r.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm truncate">{r.name}</span>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {r.code}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {scope}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {r.description || "—"}
                  </div>
                </div>
                {current ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    disabled={busy}
                    onClick={() => revoke.mutate({ assignment_id: current.assignment_id })}
                  >
                    <Trash2 className="size-3.5 mr-1" /> Thu hồi
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      grant.mutate({
                        target_user_id: membership.user_id,
                        role_code: r.code,
                        scope_type: scope,
                        tenant_id: scope === "GLOBAL" ? null : tenantId,
                        facility_id:
                          scope === "FACILITY" || scope === "DEPARTMENT"
                            ? membership.facility_id
                            : null,
                        department_id:
                          scope === "DEPARTMENT" ? membership.department_id : null,
                      })
                    }
                  >
                    <Plus className="size-3.5 mr-1" /> Gán
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============= AUDIT TAB =============

function AuditTab() {
  const audit = useAuditEvents({ category: "IDENTITY", pageSize: 100 });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Nhật ký thay đổi (Identity)</CardTitle>
        <p className="text-xs text-muted-foreground">
          100 sự kiện gần nhất liên quan membership, vai trò và người dùng.
        </p>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thời gian</TableHead>
                <TableHead>Hành động</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Đối tượng</TableHead>
                <TableHead>Kết quả</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {audit.isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Đang tải…
                  </TableCell>
                </TableRow>
              )}
              {!audit.isLoading && (audit.data?.rows.length ?? 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Chưa có sự kiện.
                  </TableCell>
                </TableRow>
              )}
              {(audit.data?.rows ?? []).map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-xs whitespace-nowrap">
                    {new Date(e.occurred_at).toLocaleString("vi-VN")}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{e.action}</TableCell>
                  <TableCell className="text-xs">
                    {e.actor_display_name_snapshot ?? e.actor_auth_user_id ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {e.resource_type ?? "—"} · {(e.resource_id ?? "").slice(0, 8) || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={e.outcome === "SUCCESS" ? "default" : "destructive"}>
                      {e.outcome}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
