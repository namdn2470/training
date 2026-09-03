import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Search,
  ShieldCheck,
  Users,
  ScrollText,
  KeyRound,
  Lock,
  Unlock,
  Ban,
  UserCog,
  Trash2,
  Building2,
  Download,
  Bookmark,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { DateTimePicker } from "@/components/app/DateTimePicker";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { EditButton, DeleteButton } from "@/components/app/RowActions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  useAdminUsers,
  useAdminRoles,
  useAdminUpdateProfile,
  useAdminSetProfileStatus,
  useGrantRole,
  useRevokeRole,
  type AdminUserProfile,
  type UserProfileStatus,
} from "@/features/identity/use-admin-users";
import {
  useAuditEvents,
  fetchAllAuditEvents,
  type AuditEventRow,
} from "@/features/identity/use-audit-events";
import { OrganizationTab } from "@/features/organization/OrganizationAdminTab";
import { PermissionMatrixTab } from "@/features/identity/PermissionMatrixTab";
import { NotificationsAdminTab } from "@/features/admin/NotificationsAdminTab";
import { BackgroundJobsAdminTab } from "@/features/admin/BackgroundJobsAdminTab";
import IntegrationOutboxTab from "@/features/admin/IntegrationOutboxTab";
import AuditAdminTab from "@/features/admin/AuditAdminTab";
import { RolesPermissionsAdminTab } from "@/features/admin/RolesPermissionsAdminTab";
import { TrainingClassesAdminTab } from "@/features/admin/TrainingClassesAdminTab";
import { PaymentMethodsAdminTab } from "@/features/admin/PaymentMethodsAdminTab";
import { EmailConfigAdminTab } from "@/features/admin/EmailConfigAdminTab";
import { ContractConfigAdminTab } from "@/features/admin/ContractConfigAdminTab";
import { PortalConfigAdminTab } from "@/features/admin/PortalConfigAdminTab";
import { Bell, Cpu, CalendarRange, CreditCard, Mail, FileSignature, Globe } from "lucide-react";


export const Route = createFileRoute("/_authenticated/quan-tri/")({
  head: () => ({ meta: [{ title: "Quản trị hệ thống" }] }),
  component: Page,
});

type RoleRow = { id: string; code: string; name: string; description: string };
type LogRow = { id: string; time: string; actor: string; action: string; target: string };

const seedRoles: RoleRow[] = [
  { id: "r1", code: "SYSTEM_ADMIN", name: "Quản trị hệ thống", description: "Toàn quyền hệ thống" },
  {
    id: "r2",
    code: "TRAINING_MANAGER",
    name: "Quản lý đào tạo",
    description: "Quản lý lớp, học viên, kết quả",
  },
  {
    id: "r3",
    code: "REFERRAL_OFFICER",
    name: "Cán bộ chỉ đạo tuyến",
    description: "Quản lý kế hoạch chỉ đạo tuyến",
  },
  { id: "r4", code: "VIEWER", name: "Xem báo cáo", description: "Chỉ xem dữ liệu" },
];

const seedLogs: LogRow[] = [
  { id: "l1", time: "2025-07-17 09:32", actor: "admin@mobifone.vn", action: "LOGIN", target: "—" },
  {
    id: "l2",
    time: "2025-07-17 09:35",
    actor: "admin@mobifone.vn",
    action: "UPDATE_USER",
    target: "u2",
  },
];

const STATUS_LABEL: Record<UserProfileStatus, string> = {
  ACTIVE: "Hoạt động",
  SUSPENDED: "Tạm khóa",
  INACTIVE: "Ngưng",
};

const STATUS_VARIANT: Record<UserProfileStatus, "default" | "secondary" | "destructive"> = {
  ACTIVE: "default",
  SUSPENDED: "secondary",
  INACTIVE: "destructive",
};

function EditUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: AdminUserProfile | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useTranslation();
  const update = useAdminUpdateProfile();
  const fields: FieldDef[] = [
    { name: "display_name", label: t("form.fields.name"), required: true, colSpan: 1 },
    { name: "full_name", label: "Họ tên đầy đủ", colSpan: 1 },
    { name: "job_title", label: "Chức danh", colSpan: 1 },
    { name: "phone", label: "Điện thoại", colSpan: 1 },
  ];
  if (!user) return null;
  return (
    <EntityFormDialog
      title={`Chỉnh sửa: ${user.display_name}`}
      fields={fields}
      open={open}
      onOpenChange={onOpenChange}
      hideTrigger
      initialValues={{
        display_name: user.display_name,
        full_name: user.full_name ?? "",
        job_title: user.job_title ?? "",
        phone: user.phone ?? "",
      }}
      onSubmit={(v) =>
        update.mutate(
          {
            profile_id: user.id,
            display_name: v.display_name,
            full_name: v.full_name || null,
            job_title: v.job_title || null,
            phone: v.phone || null,
            expected_version: user.row_version,
          },
          { onSuccess: () => onOpenChange(false) },
        )
      }
    />
  );
}

function AssignRoleDialog({
  user,
  open,
  onOpenChange,
}: {
  user: AdminUserProfile | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const roles = useAdminRoles();
  const grant = useGrantRole();
  const revoke = useRevokeRole();

  if (!user) return null;

  const assignedByCode = new Map(user.roles.map((r) => [r.role_code, r]));
  const busy = grant.isPending || revoke.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Phân quyền · {user.display_name}</DialogTitle>
          <DialogDescription>
            {user.email_normalized ?? "—"} · Chọn vai trò để gán hoặc thu hồi ngay lập tức.
          </DialogDescription>
        </DialogHeader>

        {user.roles.length > 0 && (
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs font-medium text-muted-foreground mb-2">
              Vai trò hiện tại ({user.roles.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {user.roles.map((r) => (
                <Badge key={r.assignment_id} variant="secondary" className="gap-1.5 pl-2 pr-1 py-1">
                  <span>{r.role_name}</span>
                  <span className="text-[10px] text-muted-foreground">{r.scope_type}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-4 w-4 p-0 hover:bg-destructive/20"
                    onClick={() => revoke.mutate({ assignment_id: r.assignment_id })}
                    disabled={busy}
                    aria-label={`Thu hồi ${r.role_name}`}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground">Vai trò khả dụng</Label>
          <div className="max-h-72 overflow-y-auto rounded-lg border divide-y">
            {roles.isLoading && <div className="p-3 text-sm text-muted-foreground">Đang tải…</div>}
            {(roles.data ?? []).map((r) => {
              const current = assignedByCode.get(r.code);
              const isAssigned = !!current;
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 p-3 hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{r.name}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {r.code}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {r.description || "—"} · Phạm vi {r.scope_type}
                    </div>
                  </div>
                  {isAssigned ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => revoke.mutate({ assignment_id: current!.assignment_id })}
                      disabled={busy}
                    >
                      <Trash2 className="size-3.5 mr-1" /> Thu hồi
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        grant.mutate({
                          target_user_id: user.auth_user_id,
                          role_code: r.code,
                          scope_type: r.scope_type as never,
                        })
                      }
                      disabled={busy}
                    >
                      <Plus className="size-3.5 mr-1" /> Gán
                    </Button>
                  )}
                </div>
              );
            })}
            {!roles.isLoading && (roles.data ?? []).length === 0 && (
              <div className="p-3 text-sm text-muted-foreground">Chưa có vai trò nào.</div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UsersTab() {
  const { t } = useTranslation();
  const { data: users = [], isLoading } = useAdminUsers();
  const setStatus = useAdminSetProfileStatus();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<AdminUserProfile | null>(null);
  const [assigning, setAssigning] = useState<AdminUserProfile | null>(null);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return ql
      ? users.filter((r) =>
          `${r.display_name} ${r.email_normalized ?? ""} ${r.roles.map((x) => x.role_code).join(" ")}`
            .toLowerCase()
            .includes(ql),
        )
      : users;
  }, [q, users]);

  const columns: Column<AdminUserProfile>[] = [
    {
      key: "display_name",
      header: t("form.fields.name"),
      cell: (r) => (
        <div>
          <div className="font-medium">{r.display_name}</div>
          {r.job_title && <div className="text-xs text-muted-foreground">{r.job_title}</div>}
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      cell: (r) => (
        <span className="text-muted-foreground text-sm">{r.email_normalized ?? "—"}</span>
      ),
    },
    {
      key: "roles",
      header: t("form.fields.role"),
      cell: (r) =>
        r.roles.length === 0 ? (
          <span className="text-xs text-muted-foreground">Chưa gán</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {r.roles.map((x) => (
              <Badge key={x.assignment_id} variant="secondary" className="text-xs">
                {x.role_name}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      key: "status",
      header: t("form.fields.status"),
      cell: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{STATUS_LABEL[r.status]}</Badge>,
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      className: "text-right w-56",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" title="Vai trò" onClick={() => setAssigning(r)}>
            <UserCog className="size-4" />
          </Button>
          <EditButton onClick={() => setEditing(r)} />
          {r.status === "ACTIVE" ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" title="Tạm khóa">
                  <Lock className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tạm khóa {r.display_name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Người dùng sẽ không thể đăng nhập cho tới khi được mở khóa lại.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      setStatus.mutate({
                        profile_id: r.id,
                        status: "SUSPENDED",
                        expected_version: r.row_version,
                      })
                    }
                  >
                    Tạm khóa
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              title="Mở khóa"
              onClick={() =>
                setStatus.mutate({
                  profile_id: r.id,
                  status: "ACTIVE",
                  expected_version: r.row_version,
                })
              }
            >
              <Unlock className="size-4" />
            </Button>
          )}
          {r.status !== "INACTIVE" && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" title="Ngưng">
                  <Ban className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Ngưng tài khoản {r.display_name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tài khoản sẽ bị ngưng vĩnh viễn. Có thể khôi phục lại bằng nút mở khóa.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      setStatus.mutate({
                        profile_id: r.id,
                        status: "INACTIVE",
                        expected_version: r.row_version,
                      })
                    }
                  >
                    Ngưng
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("common.search")}
              className="pl-9"
            />
          </div>
          <div className="md:ml-auto text-xs text-muted-foreground">
            Người dùng mới được tạo tự động khi đăng nhập lần đầu.
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={filtered}
          empty={isLoading ? "Đang tải..." : "Chưa có người dùng nào."}
        />
        <div className="text-xs text-muted-foreground">
          {filtered.length} / {users.length}
        </div>
      </CardContent>

      <EditUserDialog
        user={editing}
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
      />
      <AssignRoleDialog
        user={assigning}
        open={!!assigning}
        onOpenChange={(o) => !o && setAssigning(null)}
      />
    </Card>
  );
}

function RolesTab() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<RoleRow[]>(seedRoles);
  const [editing, setEditing] = useState<RoleRow | null>(null);

  const fields: FieldDef[] = [
    { name: "code", label: t("form.fields.code"), required: true, colSpan: 1 },
    { name: "name", label: t("form.fields.name"), required: true, colSpan: 1 },
    { name: "description", label: t("form.fields.title"), type: "textarea" },
  ];

  const columns: Column<RoleRow>[] = [
    {
      key: "code",
      header: t("form.fields.code"),
      cell: (r) => <span className="font-mono text-xs">{r.code}</span>,
    },
    {
      key: "name",
      header: t("form.fields.name"),
      cell: (r) => <span className="font-medium">{r.name}</span>,
    },
    {
      key: "description",
      header: t("form.fields.title"),
      cell: (r) => <span className="text-muted-foreground">{r.description}</span>,
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      className: "text-right w-24",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <EditButton onClick={() => setEditing(r)} />
          <DeleteButton onConfirm={() => setRows((p) => p.filter((x) => x.id !== r.id))} />
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-end">
          <EntityFormDialog
            title={t("form.addRole")}
            fields={fields}
            onSubmit={(v) =>
              setRows((p) => [
                ...p,
                {
                  id: `r${Date.now()}`,
                  code: v.code,
                  name: v.name,
                  description: v.description ?? "",
                },
              ])
            }
            trigger={
              <Button size="sm" className="gap-2">
                <Plus className="size-4" /> {t("common.add")}
              </Button>
            }
          />
        </div>
        <DataTable columns={columns} rows={rows} />
      </CardContent>

      {editing && (
        <EntityFormDialog
          title={t("form.editRole")}
          fields={fields}
          onSubmit={(v) => {
            setRows((p) =>
              p.map((r) =>
                r.id === editing.id
                  ? { ...r, code: v.code, name: v.name, description: v.description ?? "" }
                  : r,
              ),
            );
            setEditing(null);
            toast.success(t("form.updated"));
          }}
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
          hideTrigger
          initialValues={{
            code: editing.code,
            name: editing.name,
            description: editing.description,
          }}
          successMessage={t("form.updated")}
        />
      )}
    </Card>
  );
}

function SecurityTab() {
  const { t } = useTranslation();
  const [twoFA, setTwoFA] = useState(false);
  const [sso, setSso] = useState(true);
  const [strong, setStrong] = useState(true);
  return (
    <Card>
      <CardContent className="p-6 space-y-6 max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base">{t("admin.security.twoFA")}</Label>
            <p className="text-sm text-muted-foreground">{t("admin.security.twoFADesc")}</p>
          </div>
          <Switch
            checked={twoFA}
            onCheckedChange={(v) => {
              setTwoFA(v);
              toast.success(t("form.updated"));
            }}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base">{t("admin.security.sso")}</Label>
            <p className="text-sm text-muted-foreground">{t("admin.security.ssoDesc")}</p>
          </div>
          <Switch
            checked={sso}
            onCheckedChange={(v) => {
              setSso(v);
              toast.success(t("form.updated"));
            }}
          />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-base">{t("admin.security.strongPwd")}</Label>
            <p className="text-sm text-muted-foreground">{t("admin.security.strongPwdDesc")}</p>
          </div>
          <Switch
            checked={strong}
            onCheckedChange={(v) => {
              setStrong(v);
              toast.success(t("form.updated"));
            }}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function LogsTab() {
  const { t } = useTranslation();
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [category, setCategory] = useState<string>("");
  const [outcome, setOutcome] = useState<string>("");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [detail, setDetail] = useState<AuditEventRow | null>(null);

  const filters = useMemo(
    () => ({
      actor: actor || null,
      action: action || null,
      category: category || null,
      outcome: outcome || null,
      from: from ? new Date(from).toISOString() : null,
      to: to ? new Date(to).toISOString() : null,
      page,
      pageSize,
    }),
    [actor, action, category, outcome, from, to, page, pageSize],
  );
  // Reset về trang 1 khi đổi bộ lọc
  useEffect(() => {
    setPage(1);
  }, [actor, action, category, outcome, from, to, pageSize]);
  const { data, isLoading } = useAuditEvents(filters);
  const events = data?.rows ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const [exporting, setExporting] = useState(false);

  type AuditPreset = {
    id: string;
    name: string;
    actor: string;
    action: string;
    category: string;
    outcome: string;
    from: string;
    to: string;
  };
  const PRESETS_KEY = "audit-events:presets:v1";
  const [presets, setPresets] = useState<AuditPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [savePresetOpen, setSavePresetOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PRESETS_KEY);
      if (raw) setPresets(JSON.parse(raw));
    } catch {
      // intentionally ignored: corrupted/blocked localStorage must not crash the admin page
    }
  }, []);
  const persistPresets = (next: AuditPreset[]) => {
    setPresets(next);
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
    } catch {
      // intentionally ignored: quota/private-mode failures are non-fatal for preset persistence
    }
  };
  const handleSavePreset = () => {
    const name = presetName.trim();
    if (!name) {
      toast.error("Nhập tên bộ lọc.");
      return;
    }
    const existingIdx = presets.findIndex((p) => p.name === name);
    const preset: AuditPreset = {
      id: existingIdx >= 0 ? presets[existingIdx].id : crypto.randomUUID(),
      name,
      actor,
      action,
      category,
      outcome,
      from,
      to,
    };
    const next =
      existingIdx >= 0
        ? presets.map((p, i) => (i === existingIdx ? preset : p))
        : [...presets, preset];
    persistPresets(next);
    setPresetName("");
    setSavePresetOpen(false);
    toast.success(existingIdx >= 0 ? "Đã cập nhật bộ lọc." : "Đã lưu bộ lọc.");
  };
  const handleLoadPreset = (id: string) => {
    const p = presets.find((x) => x.id === id);
    if (!p) return;
    setActor(p.actor);
    setAction(p.action);
    setCategory(p.category);
    setOutcome(p.outcome);
    setFrom(p.from);
    setTo(p.to);
    toast.success(`Đã áp dụng "${p.name}".`);
  };
  const handleDeletePreset = (id: string) => {
    persistPresets(presets.filter((p) => p.id !== id));
    toast.success("Đã xóa bộ lọc.");
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const rows = await fetchAllAuditEvents({
        actor: filters.actor,
        action: filters.action,
        category: filters.category,
        outcome: filters.outcome,
        from: filters.from,
        to: filters.to,
      });
      if (rows.length === 0) {
        toast.info("Không có sự kiện nào để xuất.");
        return;
      }
      const headers = [
        "occurred_at",
        "event_type",
        "event_category",
        "action",
        "outcome",
        "severity",
        "actor_type",
        "actor_display_name",
        "actor_auth_user_id",
        "resource_type",
        "resource_id",
        "resource_name",
        "change_summary",
        "request_method",
        "request_route",
        "tenant_id",
        "correlation_id",
        "id",
      ];
      const esc = (v: unknown) => {
        if (v === null || v === undefined) return "";
        const s = typeof v === "string" ? v : JSON.stringify(v);
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [headers.join(",")];
      for (const r of rows) {
        lines.push(
          [
            r.occurred_at,
            r.event_type,
            r.event_category,
            r.action,
            r.outcome,
            r.severity,
            r.actor_type,
            r.actor_display_name_snapshot,
            r.actor_auth_user_id,
            r.resource_type,
            r.resource_id,
            r.resource_name_snapshot,
            r.change_summary,
            r.request_method,
            r.request_route,
            r.tenant_id,
            r.correlation_id,
            r.id,
          ]
            .map(esc)
            .join(","),
        );
      }
      const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-events-${new Date().toISOString().replace(/[:.]/g, "-")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất ${rows.length.toLocaleString("vi-VN")} sự kiện.`);
    } catch (e) {
      toast.error(`Xuất CSV thất bại: ${(e as Error).message}`);
    } finally {
      setExporting(false);
    }
  };

  const OUTCOME_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
    SUCCESS: "default",
    FAILURE: "destructive",
    DENIED: "destructive",
    ERROR: "destructive",
  };

  const columns: Column<AuditEventRow>[] = [
    {
      key: "occurred_at",
      header: t("admin.logs.time"),
      cell: (r) => (
        <span className="font-mono text-xs">{new Date(r.occurred_at).toLocaleString("vi-VN")}</span>
      ),
    },
    {
      key: "actor",
      header: t("admin.logs.actor"),
      cell: (r) => (
        <div>
          <div className="text-sm">{r.actor_display_name_snapshot ?? r.actor_type}</div>
          <div className="text-xs text-muted-foreground">{r.actor_type}</div>
        </div>
      ),
    },
    {
      key: "action",
      header: t("admin.logs.action"),
      cell: (r) => (
        <div className="flex flex-col gap-0.5">
          <Badge variant="secondary" className="w-fit text-xs">
            {r.action}
          </Badge>
          <span className="text-[10px] text-muted-foreground">{r.event_category}</span>
        </div>
      ),
    },
    {
      key: "target",
      header: t("admin.logs.target"),
      cell: (r) => (
        <div className="text-sm">
          <div>{r.resource_name_snapshot ?? r.resource_type ?? "—"}</div>
          {r.change_summary && (
            <div className="text-xs text-muted-foreground truncate max-w-xs">
              {r.change_summary}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "outcome",
      header: t("form.fields.status"),
      cell: (r) => <Badge variant={OUTCOME_VARIANT[r.outcome] ?? "secondary"}>{r.outcome}</Badge>,
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      className: "text-right w-24",
      cell: (r) => (
        <Button size="sm" variant="ghost" onClick={() => setDetail(r)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Bookmark className="size-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Bộ lọc đã lưu:</span>
          {presets.length === 0 && (
            <span className="text-xs text-muted-foreground italic">Chưa có bộ lọc nào.</span>
          )}
          {presets.map((p) => (
            <Badge key={p.id} variant="secondary" className="gap-1 pr-1">
              <button
                type="button"
                className="hover:underline"
                onClick={() => handleLoadPreset(p.id)}
                title="Áp dụng bộ lọc"
              >
                {p.name}
              </button>
              <button
                type="button"
                className="opacity-60 hover:opacity-100"
                onClick={() => handleDeletePreset(p.id)}
                title="Xóa bộ lọc"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          <div className="ml-auto flex items-center gap-2">
            {savePresetOpen ? (
              <>
                <Input
                  autoFocus
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Tên bộ lọc..."
                  className="h-8 w-48"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSavePreset();
                    if (e.key === "Escape") {
                      setSavePresetOpen(false);
                      setPresetName("");
                    }
                  }}
                />
                <Button size="sm" onClick={handleSavePreset}>
                  <Save className="size-4 mr-1" /> Lưu
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSavePresetOpen(false);
                    setPresetName("");
                  }}
                >
                  Hủy
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setSavePresetOpen(true)}>
                <Save className="size-4 mr-1" /> Lưu bộ lọc hiện tại
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div className="md:col-span-2">
            <Label className="text-xs">Người dùng</Label>
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={actor}
                onChange={(e) => setActor(e.target.value)}
                placeholder="Tên hiển thị..."
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Hành động</Label>
            <Input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="LOGIN, UPDATE..."
            />
          </div>
          <div>
            <Label className="text-xs">Nhóm</Label>
            <Select
              value={category || "ALL"}
              onValueChange={(v) => setCategory(v === "ALL" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                <SelectItem value="SECURITY">SECURITY</SelectItem>
                <SelectItem value="AUTHENTICATION">AUTHENTICATION</SelectItem>
                <SelectItem value="AUTHORIZATION">AUTHORIZATION</SelectItem>
                <SelectItem value="DATA">DATA</SelectItem>
                <SelectItem value="SYSTEM">SYSTEM</SelectItem>
                <SelectItem value="INTEGRATION">INTEGRATION</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Kết quả</Label>
            <Select
              value={outcome || "ALL"}
              onValueChange={(v) => setOutcome(v === "ALL" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                <SelectItem value="SUCCESS">SUCCESS</SelectItem>
                <SelectItem value="FAILURE">FAILURE</SelectItem>
                <SelectItem value="DENIED">DENIED</SelectItem>
                <SelectItem value="ERROR">ERROR</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Từ ngày</Label>
            <DateTimePicker
              value={from}
              onChange={setFrom}
              outputFormat="local"
            />
          </div>
          <div className="md:col-start-6">
            <Label className="text-xs">Đến ngày</Label>
            <DateTimePicker
              value={to}
              onChange={setTo}
              outputFormat="local"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={events}
          empty={isLoading ? "Đang tải..." : "Không có sự kiện nào."}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="text-xs text-muted-foreground">
              {total === 0
                ? "0 sự kiện"
                : `Hiển thị ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} / ${total.toLocaleString("vi-VN")} sự kiện`}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={exporting || isLoading || total === 0}
            >
              <Download className="size-4 mr-1" />
              {exporting ? "Đang xuất..." : "Xuất CSV"}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs">Mỗi trang</Label>
            <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
              <SelectTrigger className="h-8 w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[25, 50, 100, 200, 500].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage(1)}
            >
              «
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ‹
            </Button>
            <span className="text-xs tabular-nums">
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              ›
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage(totalPages)}
            >
              »
            </Button>
          </div>
        </div>
      </CardContent>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chi tiết sự kiện</DialogTitle>
            <DialogDescription>
              {detail && new Date(detail.occurred_at).toLocaleString("vi-VN")}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Loại sự kiện" value={detail.event_type} />
                <Field label="Nhóm" value={detail.event_category} />
                <Field label="Hành động" value={detail.action} />
                <Field label="Kết quả" value={detail.outcome} />
                <Field label="Mức độ" value={detail.severity} />
                <Field label="Loại actor" value={detail.actor_type} />
                <Field label="Người thực hiện" value={detail.actor_display_name_snapshot ?? "—"} />
                <Field label="Auth user" value={detail.actor_auth_user_id ?? "—"} mono />
                <Field
                  label="Tài nguyên"
                  value={`${detail.resource_type ?? "—"} · ${detail.resource_name_snapshot ?? detail.resource_id ?? "—"}`}
                />
                <Field label="Correlation" value={detail.correlation_id ?? "—"} mono />
                <Field
                  label="Route"
                  value={`${detail.request_method ?? ""} ${detail.request_route ?? "—"}`}
                  mono
                />
              </div>
              {detail.change_summary && (
                <div>
                  <Label className="text-xs">Tóm tắt thay đổi</Label>
                  <p className="text-sm">{detail.change_summary}</p>
                </div>
              )}
              <JsonBlock label="Trước" value={detail.before_json} />
              <JsonBlock label="Sau" value={detail.after_json} />
              <JsonBlock label="Metadata" value={detail.metadata} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetail(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={mono ? "font-mono text-xs break-all" : "text-sm"}>{value}</div>
    </div>
  );
}

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  const isEmpty =
    value == null ||
    (typeof value === "object" && value !== null && Object.keys(value as object).length === 0);
  if (isEmpty) return null;
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <pre className="mt-1 rounded-md border bg-muted/40 p-2 text-xs overflow-x-auto max-h-64">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

function Page() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <PageHeader title={t("nav.admin")} crumbs={[{ label: t("nav.admin") }]} />
      <Tabs defaultValue="users">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="users" className="gap-2">
            <Users className="size-4" /> {t("admin.tabs.users")}
          </TabsTrigger>
          <TabsTrigger value="organization" className="gap-2">
            <Building2 className="size-4" /> Đơn vị
          </TabsTrigger>
          <TabsTrigger value="classes" className="gap-2">
            <CalendarRange className="size-4" /> Lớp khoá học
          </TabsTrigger>

          <TabsTrigger value="roles" className="gap-2">
            <ShieldCheck className="size-4" /> {t("admin.tabs.roles")}
          </TabsTrigger>
          <TabsTrigger value="matrix" className="gap-2">
            <ShieldCheck className="size-4" /> Ma trận quyền
          </TabsTrigger>
          <TabsTrigger value="payment-methods" className="gap-2">
            <CreditCard className="size-4" /> Phương thức thanh toán
          </TabsTrigger>
          <TabsTrigger value="contract" className="gap-2">
            <FileSignature className="size-4" /> Hợp đồng đào tạo
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="size-4" /> Thông báo
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-2">
            <Mail className="size-4" /> Cấu hình Email
          </TabsTrigger>
          <TabsTrigger value="public_portal" className="gap-2">
            <Globe className="size-4" /> Cổng công khai
          </TabsTrigger>
          <TabsTrigger value="jobs" className="gap-2">
            <Cpu className="size-4" /> Background jobs
          </TabsTrigger>
          <TabsTrigger value="outbox" className="gap-2">
            <Cpu className="size-4" /> Integration outbox
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-2">
            <ScrollText className="size-4" /> Audit retention
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <KeyRound className="size-4" /> {t("admin.tabs.security")}
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-2">
            <ScrollText className="size-4" /> {t("admin.tabs.logs")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="users" className="mt-4">
          <UsersTab />
        </TabsContent>
        <TabsContent value="organization" className="mt-4">
          <OrganizationTab />
        </TabsContent>
        <TabsContent value="classes" className="mt-4">
          <TrainingClassesAdminTab />
        </TabsContent>

        <TabsContent value="roles" className="mt-4">
          <RolesPermissionsAdminTab />
        </TabsContent>
        <TabsContent value="matrix" className="mt-4">
          <PermissionMatrixTab />
        </TabsContent>
        <TabsContent value="payment-methods" className="mt-4">
          <PaymentMethodsAdminTab />
        </TabsContent>
        <TabsContent value="contract" className="mt-4">
          <ContractConfigAdminTab />
        </TabsContent>
        <TabsContent value="notifications" className="mt-4">
          <NotificationsAdminTab />
        </TabsContent>
        <TabsContent value="email" className="mt-4">
          <EmailConfigAdminTab />
        </TabsContent>
        <TabsContent value="public_portal" className="mt-4">
          <PortalConfigAdminTab />
        </TabsContent>
        <TabsContent value="jobs" className="mt-4">
          <BackgroundJobsAdminTab />
        </TabsContent>
        <TabsContent value="outbox" className="mt-4">
          <IntegrationOutboxTab />
        </TabsContent>
        <TabsContent value="audit" className="mt-4">
          <AuditAdminTab />
        </TabsContent>
        <TabsContent value="security" className="mt-4">
          <SecurityTab />
        </TabsContent>
        <TabsContent value="logs" className="mt-4">
          <LogsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
