import { useMemo, useState } from "react";
import {
  Plus,
  Building2,
  Layers,
  Network,
  UserPlus,
  Trash2,
  FolderTree,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  DialogDescription,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DataTable, type Column } from "@/components/app/DataTable";
import { Switch } from "@/components/ui/switch";
import {
  useAdminTenants,
  useAdminFacilities,
  useAdminDepartments,
  useAdminMemberships,
  useUpsertTenant,
  useDeleteTenant,
  useUpsertFacility,
  useDeleteFacility,
  useUpsertDepartment,
  useDeleteDepartment,
  useUpsertMembership,
  useDeleteMembership,
  type TenantRow,
  type FacilityRow,
  type DepartmentRow,
  type MembershipRow,
} from "@/features/organization/use-admin-organization";
import { useAdminUsers } from "@/features/identity/use-admin-users";
import { ExportOrganizationDialog } from "@/features/organization/ExportOrganizationDialog";

const FACILITY_TYPES = ["HOSPITAL", "CLINIC", "TRAINING_CENTER", "HEALTH_STATION", "OTHER"];
const DEPARTMENT_TYPES = [
  "CLINICAL",
  "PARACLINICAL",
  "ADMINISTRATION",
  "TRAINING",
  "SUPPORT",
  "OTHER",
];
const MEMBERSHIP_TYPES = [
  "STAFF",
  "MANAGER",
  "TRAINEE",
  "LECTURER",
  "REFERRAL_LEAD",
  "OBSERVER",
  "OTHER",
];

export function OrganizationTab() {
  const [tab, setTab] = useState("tree");
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="tree" className="gap-2">
          <FolderTree className="size-4" /> Cây đơn vị
        </TabsTrigger>
        <TabsTrigger value="tenants" className="gap-2">
          <Building2 className="size-4" /> Tenant
        </TabsTrigger>
        <TabsTrigger value="facilities" className="gap-2">
          <Layers className="size-4" /> Cơ sở
        </TabsTrigger>
        <TabsTrigger value="departments" className="gap-2">
          <Network className="size-4" /> Khoa/Phòng
        </TabsTrigger>
        <TabsTrigger value="memberships" className="gap-2">
          <UserPlus className="size-4" /> Phân công
        </TabsTrigger>
      </TabsList>
      <TabsContent value="tree" className="mt-4">
        <OrgTreePanel onSwitchTab={setTab} />
      </TabsContent>
      <TabsContent value="tenants" className="mt-4">
        <TenantsPanel />
      </TabsContent>
      <TabsContent value="facilities" className="mt-4">
        <FacilitiesPanel />
      </TabsContent>
      <TabsContent value="departments" className="mt-4">
        <DepartmentsPanel />
      </TabsContent>
      <TabsContent value="memberships" className="mt-4">
        <MembershipsPanel />
      </TabsContent>
    </Tabs>
  );
}

// ---------------- Org Tree ----------------
type TreeNode =
  | { kind: "tenant"; id: string; label: string; row: TenantRow; children: TreeNode[] }
  | { kind: "facility"; id: string; label: string; row: FacilityRow; children: TreeNode[] }
  | { kind: "department"; id: string; label: string; row: DepartmentRow; children: TreeNode[] };

function OrgTreePanel({ onSwitchTab }: { onSwitchTab: (tab: string) => void }) {
  const { data: tenants = [], isLoading: lt } = useAdminTenants();
  const { data: facilities = [], isLoading: lf } = useAdminFacilities(null);
  const { data: departments = [], isLoading: ld } = useAdminDepartments(null, null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<TreeNode | null>(null);

  const toggle = (key: string) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const tree = useMemo<TreeNode[]>(() => {
    const deptsByFac = new Map<string, DepartmentRow[]>();
    for (const d of departments) {
      const arr = deptsByFac.get(d.facility_id) ?? [];
      arr.push(d);
      deptsByFac.set(d.facility_id, arr);
    }
    const buildDeptTree = (facId: string): TreeNode[] => {
      const all = (deptsByFac.get(facId) ?? [])
        .slice()
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
      const byParent = new Map<string | null, DepartmentRow[]>();
      for (const d of all) {
        const p = d.parent_department_id;
        const arr = byParent.get(p) ?? [];
        arr.push(d);
        byParent.set(p, arr);
      }
      const build = (parent: string | null): TreeNode[] =>
        (byParent.get(parent) ?? []).map((d) => ({
          kind: "department",
          id: d.id,
          label: d.name,
          row: d,
          children: build(d.id),
        }));
      return build(null);
    };
    const facsByTenant = new Map<string, FacilityRow[]>();
    for (const f of facilities) {
      const arr = facsByTenant.get(f.tenant_id) ?? [];
      arr.push(f);
      facsByTenant.set(f.tenant_id, arr);
    }
    return tenants
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map<TreeNode>((t) => ({
        kind: "tenant",
        id: t.id,
        label: t.name,
        row: t,
        children: (facsByTenant.get(t.id) ?? [])
          .sort((a, b) => a.name.localeCompare(b.name))
          .map<TreeNode>((f) => ({
            kind: "facility",
            id: f.id,
            label: f.name,
            row: f,
            children: buildDeptTree(f.id),
          })),
      }));
  }, [tenants, facilities, departments]);

  const q = query.trim().toLowerCase();
  const filterTree = (nodes: TreeNode[]): TreeNode[] => {
    if (!q) return nodes;
    const out: TreeNode[] = [];
    for (const n of nodes) {
      const kids = filterTree(n.children);
      const match =
        n.label.toLowerCase().includes(q) ||
        (n.row as { code?: string }).code?.toLowerCase().includes(q);
      if (match || kids.length > 0) {
        out.push({ ...n, children: kids } as TreeNode);
      }
    }
    return out;
  };
  const visibleTree = filterTree(tree);
  const autoExpandAll = q.length > 0;

  const loading = lt || lf || ld;

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên hoặc mã..."
            className="h-9 max-w-sm"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const all: Record<string, boolean> = {};
              const walk = (nodes: TreeNode[]) => {
                for (const n of nodes) {
                  all[`${n.kind}:${n.id}`] = true;
                  walk(n.children);
                }
              };
              walk(tree);
              setExpanded(all);
            }}
          >
            Mở tất cả
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setExpanded({})}>
            Thu gọn
          </Button>
          <div className="ml-auto">
            <ExportOrganizationDialog />
          </div>
        </div>
        {loading ? (
          <div className="text-sm text-muted-foreground p-6 text-center">
            Đang tải cây đơn vị...
          </div>
        ) : visibleTree.length === 0 ? (
          <div className="text-sm text-muted-foreground p-6 text-center">
            {q ? "Không tìm thấy đơn vị phù hợp." : "Chưa có đơn vị nào."}
          </div>
        ) : (
          <div className="border rounded-md p-2 max-h-[600px] overflow-auto">
            <TreeNodes
              nodes={visibleTree}
              level={0}
              expanded={expanded}
              autoExpandAll={autoExpandAll}
              onToggle={toggle}
              onOpen={setDetail}
            />
          </div>
        )}
      </CardContent>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <NodeIcon kind={detail?.kind} />
              {detail?.label}
            </DialogTitle>
            <DialogDescription>
              {detail?.kind === "tenant" && "Chi tiết Tenant"}
              {detail?.kind === "facility" && "Chi tiết Cơ sở"}
              {detail?.kind === "department" && "Chi tiết Khoa/Phòng"}
            </DialogDescription>
          </DialogHeader>
          {detail && <NodeDetail node={detail} />}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (!detail) return;
                const map: Record<string, string> = {
                  tenant: "tenants",
                  facility: "facilities",
                  department: "departments",
                };
                onSwitchTab(map[detail.kind]);
                setDetail(null);
              }}
            >
              Mở trang quản lý
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function TreeNodes({
  nodes,
  level,
  expanded,
  autoExpandAll,
  onToggle,
  onOpen,
}: {
  nodes: TreeNode[];
  level: number;
  expanded: Record<string, boolean>;
  autoExpandAll: boolean;
  onToggle: (key: string) => void;
  onOpen: (n: TreeNode) => void;
}) {
  return (
    <ul className="space-y-0.5">
      {nodes.map((n) => {
        const key = `${n.kind}:${n.id}`;
        const isOpen = autoExpandAll ? true : !!expanded[key];
        const hasChildren = n.children.length > 0;
        const status = (n.row as { status?: string }).status;
        const code = (n.row as { code?: string }).code;
        return (
          <li key={key}>
            <div
              className="group flex items-center gap-1 py-1 pr-2 rounded hover:bg-muted/60"
              style={{ paddingLeft: level * 16 + 4 }}
            >
              <button
                type="button"
                onClick={() => hasChildren && onToggle(key)}
                className={`size-5 flex items-center justify-center rounded ${
                  hasChildren ? "hover:bg-muted" : "opacity-0 pointer-events-none"
                }`}
                aria-label={isOpen ? "Thu gọn" : "Mở rộng"}
              >
                {isOpen ? (
                  <ChevronDown className="size-3.5" />
                ) : (
                  <ChevronRight className="size-3.5" />
                )}
              </button>
              <NodeIcon kind={n.kind} />
              <button
                type="button"
                onClick={() => onOpen(n)}
                className="text-left flex-1 min-w-0 flex items-center gap-2 text-sm hover:underline"
              >
                <span className="truncate">{n.label}</span>
                {code && (
                  <span className="text-[10px] text-muted-foreground font-mono">{code}</span>
                )}
              </button>
              {status && status !== "ACTIVE" && (
                <Badge variant="secondary" className="text-[10px]">
                  {status}
                </Badge>
              )}
            </div>
            {hasChildren && isOpen && (
              <TreeNodes
                nodes={n.children}
                level={level + 1}
                expanded={expanded}
                autoExpandAll={autoExpandAll}
                onToggle={onToggle}
                onOpen={onOpen}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function NodeIcon({ kind }: { kind?: TreeNode["kind"] }) {
  if (kind === "tenant") return <Building2 className="size-4 text-primary" />;
  if (kind === "facility") return <Layers className="size-4 text-blue-600" />;
  if (kind === "department") return <Network className="size-4 text-emerald-600" />;
  return null;
}

function NodeDetail({ node }: { node: TreeNode }) {
  const rows: Array<[string, string | number | null | undefined]> = [];
  if (node.kind === "tenant") {
    const r = node.row;
    rows.push(
      ["Mã", r.code],
      ["Tên rút gọn", r.short_name],
      ["Trạng thái", r.status],
      ["Ngôn ngữ mặc định", r.default_locale],
      ["Múi giờ", r.timezone],
    );
  } else if (node.kind === "facility") {
    const r = node.row;
    rows.push(
      ["Mã", r.code],
      ["Loại cơ sở", r.facility_type],
      ["Trạng thái", r.status],
      ["Tỉnh/TP", r.province_code],
      ["SĐT", r.phone],
      ["Email", r.email],
      ["Múi giờ", r.timezone],
    );
  } else {
    const r = node.row;
    rows.push(
      ["Mã", r.code],
      ["Loại", r.department_type],
      ["Trạng thái", r.status],
      ["Thứ tự", r.sort_order],
      ["Khoa cha", r.parent_department_id ?? "—"],
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="space-y-0.5">
          <div className="text-xs text-muted-foreground">{k}</div>
          <div className="font-medium break-words">{v ?? "—"}</div>
        </div>
      ))}
      <div className="col-span-2 pt-2 text-[10px] font-mono text-muted-foreground break-all">
        ID: {node.id}
      </div>
    </div>
  );
}

// ---------------- Tenants ----------------
function TenantsPanel() {
  const { data: tenants = [], isLoading } = useAdminTenants();
  const [editing, setEditing] = useState<TenantRow | null>(null);
  const [creating, setCreating] = useState(false);
  const del = useDeleteTenant();

  const columns: Column<TenantRow>[] = [
    { key: "code", header: "Mã", cell: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: "name", header: "Tên", cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: "short_name", header: "Viết tắt", cell: (r) => r.short_name ?? "—" },
    { key: "timezone", header: "Múi giờ", cell: (r) => r.timezone },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>{r.status}</Badge>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right w-32",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>
            Sửa
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-destructive">
                <Trash2 className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xóa tenant {r.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Chỉ xóa được nếu chưa có cơ sở/vai trò tham chiếu.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={() => del.mutate(r.id)}>Xóa</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-end">
          <Button size="sm" className="gap-2" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Thêm tenant
          </Button>
        </div>
        <DataTable
          columns={columns}
          rows={tenants}
          empty={isLoading ? "Đang tải..." : "Chưa có tenant."}
        />
      </CardContent>
      <TenantFormDialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        tenant={editing}
      />
    </Card>
  );
}

function TenantFormDialog({
  open,
  onOpenChange,
  tenant,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tenant: TenantRow | null;
}) {
  const upsert = useUpsertTenant();
  const [code, setCode] = useState(tenant?.code ?? "");
  const [name, setName] = useState(tenant?.name ?? "");
  const [shortName, setShortName] = useState(tenant?.short_name ?? "");
  const [status, setStatus] = useState(tenant?.status ?? "ACTIVE");
  const [locale, setLocale] = useState(tenant?.default_locale ?? "vi");
  const [timezone, setTimezone] = useState(tenant?.timezone ?? "Asia/Ho_Chi_Minh");

  // Reset fields when opening/switching
  useMemo(() => {
    if (open) {
      setCode(tenant?.code ?? "");
      setName(tenant?.name ?? "");
      setShortName(tenant?.short_name ?? "");
      setStatus(tenant?.status ?? "ACTIVE");
      setLocale(tenant?.default_locale ?? "vi");
      setTimezone(tenant?.timezone ?? "Asia/Ho_Chi_Minh");
    }
  }, [open, tenant]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tenant ? "Sửa tenant" : "Thêm tenant"}</DialogTitle>
          <DialogDescription>Mã viết hoa, không dấu, tối thiểu 2 ký tự.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Mã" value={code} onChange={setCode} mono required />
          <FieldInput label="Trạng thái">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["ACTIVE", "SUSPENDED", "ARCHIVED"].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Tên" value={name} onChange={setName} required span={2} />
          <FieldInput label="Viết tắt" value={shortName} onChange={setShortName} />
          <FieldInput label="Locale" value={locale} onChange={setLocale} />
          <FieldInput label="Múi giờ" value={timezone} onChange={setTimezone} span={2} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            onClick={() =>
              upsert.mutate(
                {
                  id: tenant?.id ?? null,
                  code: code.trim().toUpperCase(),
                  name: name.trim(),
                  short_name: shortName.trim() || null,
                  status,
                  default_locale: locale,
                  timezone,
                },
                { onSuccess: () => onOpenChange(false) },
              )
            }
            disabled={upsert.isPending || !code || !name}
          >
            {tenant ? "Cập nhật" : "Tạo mới"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Facilities ----------------
function FacilitiesPanel() {
  const { data: tenants = [] } = useAdminTenants();
  const [tenantId, setTenantId] = useState<string>("");
  const { data: facilities = [], isLoading } = useAdminFacilities(tenantId || null);
  const [editing, setEditing] = useState<FacilityRow | null>(null);
  const [creating, setCreating] = useState(false);
  const del = useDeleteFacility();

  const columns: Column<FacilityRow>[] = [
    { key: "code", header: "Mã", cell: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: "name", header: "Tên", cell: (r) => <span className="font-medium">{r.name}</span> },
    {
      key: "facility_type",
      header: "Loại",
      cell: (r) => <Badge variant="outline">{r.facility_type}</Badge>,
    },
    { key: "province_code", header: "Tỉnh", cell: (r) => r.province_code ?? "—" },
    { key: "phone", header: "SĐT", cell: (r) => r.phone ?? "—" },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>{r.status}</Badge>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right w-32",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>
            Sửa
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-destructive">
                <Trash2 className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xóa cơ sở {r.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Chỉ xóa được nếu chưa có khoa phòng tham chiếu.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={() => del.mutate(r.id)}>Xóa</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px]">
            <Label className="text-xs">Lọc theo tenant</Label>
            <Select
              value={tenantId || "ALL"}
              onValueChange={(v) => setTenantId(v === "ALL" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả tenant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả tenant</SelectItem>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto">
            <Button
              size="sm"
              className="gap-2"
              onClick={() => setCreating(true)}
              disabled={!tenants.length}
            >
              <Plus className="size-4" /> Thêm cơ sở
            </Button>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={facilities}
          empty={isLoading ? "Đang tải..." : "Chưa có cơ sở."}
        />
      </CardContent>
      <FacilityFormDialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        facility={editing}
        tenants={tenants}
        defaultTenantId={tenantId}
      />
    </Card>
  );
}

function FacilityFormDialog({
  open,
  onOpenChange,
  facility,
  tenants,
  defaultTenantId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  facility: FacilityRow | null;
  tenants: TenantRow[];
  defaultTenantId?: string;
}) {
  const upsert = useUpsertFacility();
  const [tenantId, setTenantId] = useState(facility?.tenant_id ?? defaultTenantId ?? "");
  const [code, setCode] = useState(facility?.code ?? "");
  const [name, setName] = useState(facility?.name ?? "");
  const [shortName, setShortName] = useState(facility?.short_name ?? "");
  const [facilityType, setFacilityType] = useState(facility?.facility_type ?? "HOSPITAL");
  const [status, setStatus] = useState(facility?.status ?? "ACTIVE");
  const [province, setProvince] = useState(facility?.province_code ?? "");
  const [phone, setPhone] = useState(facility?.phone ?? "");
  const [email, setEmail] = useState(facility?.email ?? "");

  useMemo(() => {
    if (open) {
      setTenantId(facility?.tenant_id ?? defaultTenantId ?? "");
      setCode(facility?.code ?? "");
      setName(facility?.name ?? "");
      setShortName(facility?.short_name ?? "");
      setFacilityType(facility?.facility_type ?? "HOSPITAL");
      setStatus(facility?.status ?? "ACTIVE");
      setProvince(facility?.province_code ?? "");
      setPhone(facility?.phone ?? "");
      setEmail(facility?.email ?? "");
    }
  }, [open, facility, defaultTenantId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{facility ? "Sửa cơ sở" : "Thêm cơ sở"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Tenant" span={2}>
            <Select value={tenantId} onValueChange={setTenantId} disabled={!!facility}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn tenant" />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Mã" value={code} onChange={setCode} mono required />
          <FieldInput label="Loại">
            <Select value={facilityType} onValueChange={setFacilityType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FACILITY_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Tên" value={name} onChange={setName} required span={2} />
          <FieldInput label="Viết tắt" value={shortName} onChange={setShortName} />
          <FieldInput label="Trạng thái">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["ACTIVE", "SUSPENDED", "ARCHIVED"].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Mã tỉnh" value={province} onChange={setProvince} />
          <FieldInput label="SĐT" value={phone} onChange={setPhone} />
          <FieldInput label="Email" value={email} onChange={setEmail} span={2} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            onClick={() =>
              upsert.mutate(
                {
                  id: facility?.id ?? null,
                  tenant_id: tenantId,
                  code: code.trim().toUpperCase(),
                  name: name.trim(),
                  short_name: shortName.trim() || null,
                  facility_type: facilityType,
                  status,
                  province_code: province.trim() || null,
                  phone: phone.trim() || null,
                  email: email.trim() || null,
                },
                { onSuccess: () => onOpenChange(false) },
              )
            }
            disabled={upsert.isPending || !tenantId || !code || !name}
          >
            {facility ? "Cập nhật" : "Tạo mới"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Departments ----------------
function DepartmentsPanel() {
  const { data: tenants = [] } = useAdminTenants();
  const [tenantId, setTenantId] = useState<string>("");
  const { data: facilities = [] } = useAdminFacilities(tenantId || null);
  const [facilityId, setFacilityId] = useState<string>("");
  const { data: departments = [], isLoading } = useAdminDepartments(
    tenantId || null,
    facilityId || null,
  );
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [creating, setCreating] = useState(false);
  const del = useDeleteDepartment();

  const columns: Column<DepartmentRow>[] = [
    { key: "code", header: "Mã", cell: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: "name", header: "Tên", cell: (r) => <span className="font-medium">{r.name}</span> },
    {
      key: "department_type",
      header: "Loại",
      cell: (r) => <Badge variant="outline">{r.department_type}</Badge>,
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>{r.status}</Badge>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right w-32",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>
            Sửa
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-destructive">
                <Trash2 className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xóa khoa/phòng {r.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Không xóa được nếu còn phân công tham chiếu.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={() => del.mutate(r.id)}>Xóa</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px]">
            <Label className="text-xs">Tenant</Label>
            <Select
              value={tenantId || "ALL"}
              onValueChange={(v) => {
                setTenantId(v === "ALL" ? "" : v);
                setFacilityId("");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[220px]">
            <Label className="text-xs">Cơ sở</Label>
            <Select
              value={facilityId || "ALL"}
              onValueChange={(v) => setFacilityId(v === "ALL" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                {facilities.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto">
            <Button
              size="sm"
              className="gap-2"
              onClick={() => setCreating(true)}
              disabled={!facilities.length}
            >
              <Plus className="size-4" /> Thêm khoa/phòng
            </Button>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={departments}
          empty={isLoading ? "Đang tải..." : "Chưa có khoa/phòng."}
        />
      </CardContent>
      <DepartmentFormDialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        department={editing}
        tenants={tenants}
        facilities={facilities}
        departments={departments}
        defaultTenantId={tenantId}
        defaultFacilityId={facilityId}
      />
    </Card>
  );
}

function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
  tenants,
  facilities,
  departments,
  defaultTenantId,
  defaultFacilityId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  department: DepartmentRow | null;
  tenants: TenantRow[];
  facilities: FacilityRow[];
  departments: DepartmentRow[];
  defaultTenantId?: string;
  defaultFacilityId?: string;
}) {
  const upsert = useUpsertDepartment();
  const [tenantId, setTenantId] = useState(department?.tenant_id ?? defaultTenantId ?? "");
  const [facilityId, setFacilityId] = useState(department?.facility_id ?? defaultFacilityId ?? "");
  const [code, setCode] = useState(department?.code ?? "");
  const [name, setName] = useState(department?.name ?? "");
  const [shortName, setShortName] = useState(department?.short_name ?? "");
  const [type, setType] = useState(department?.department_type ?? "CLINICAL");
  const [status, setStatus] = useState(department?.status ?? "ACTIVE");
  const [parentId, setParentId] = useState(department?.parent_department_id ?? "");
  const [sortOrder, setSortOrder] = useState(String(department?.sort_order ?? 0));

  useMemo(() => {
    if (open) {
      setTenantId(department?.tenant_id ?? defaultTenantId ?? "");
      setFacilityId(department?.facility_id ?? defaultFacilityId ?? "");
      setCode(department?.code ?? "");
      setName(department?.name ?? "");
      setShortName(department?.short_name ?? "");
      setType(department?.department_type ?? "CLINICAL");
      setStatus(department?.status ?? "ACTIVE");
      setParentId(department?.parent_department_id ?? "");
      setSortOrder(String(department?.sort_order ?? 0));
    }
  }, [open, department, defaultTenantId, defaultFacilityId]);

  const facOptions = facilities.filter((f) => !tenantId || f.tenant_id === tenantId);
  const parentOptions = departments.filter(
    (d) => d.facility_id === facilityId && d.id !== department?.id,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{department ? "Sửa khoa/phòng" : "Thêm khoa/phòng"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Tenant">
            <Select value={tenantId} onValueChange={setTenantId} disabled={!!department}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn" />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Cơ sở">
            <Select value={facilityId} onValueChange={setFacilityId} disabled={!!department}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn" />
              </SelectTrigger>
              <SelectContent>
                {facOptions.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Mã" value={code} onChange={setCode} mono required />
          <FieldInput label="Loại">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Tên" value={name} onChange={setName} required span={2} />
          <FieldInput label="Viết tắt" value={shortName} onChange={setShortName} />
          <FieldInput label="Thứ tự" value={sortOrder} onChange={setSortOrder} />
          <FieldInput label="Khoa cha">
            <Select
              value={parentId || "NONE"}
              onValueChange={(v) => setParentId(v === "NONE" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">— Không có —</SelectItem>
                {parentOptions.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Trạng thái">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["ACTIVE", "SUSPENDED", "ARCHIVED"].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            onClick={() =>
              upsert.mutate(
                {
                  id: department?.id ?? null,
                  tenant_id: tenantId,
                  facility_id: facilityId,
                  code: code.trim().toUpperCase(),
                  name: name.trim(),
                  short_name: shortName.trim() || null,
                  department_type: type,
                  status,
                  parent_department_id: parentId || null,
                  sort_order: Number(sortOrder) || 0,
                },
                { onSuccess: () => onOpenChange(false) },
              )
            }
            disabled={upsert.isPending || !tenantId || !facilityId || !code || !name}
          >
            {department ? "Cập nhật" : "Tạo mới"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Memberships ----------------
function MembershipsPanel() {
  const { data: tenants = [] } = useAdminTenants();
  const [tenantId, setTenantId] = useState<string>("");
  const { data: users = [] } = useAdminUsers();
  const { data: memberships = [], isLoading } = useAdminMemberships({
    tenantId: tenantId || null,
  });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<MembershipRow | null>(null);
  const del = useDeleteMembership();

  const userMap = useMemo(() => new Map(users.map((u) => [u.auth_user_id, u])), [users]);

  const columns: Column<MembershipRow>[] = [
    {
      key: "user",
      header: "Người dùng",
      cell: (r) => {
        const u = userMap.get(r.user_id);
        return (
          <div>
            <div className="font-medium">{u?.display_name ?? r.user_id.slice(0, 8)}</div>
            <div className="text-xs text-muted-foreground">{u?.email_normalized ?? "—"}</div>
          </div>
        );
      },
    },
    {
      key: "type",
      header: "Loại",
      cell: (r) => <Badge variant="outline">{r.membership_type}</Badge>,
    },
    {
      key: "primary",
      header: "Chính",
      cell: (r) =>
        r.is_primary ? <Badge>Chính</Badge> : <span className="text-muted-foreground">—</span>,
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>{r.status}</Badge>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right w-32",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>
            Sửa
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-destructive">
                <Trash2 className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Gỡ phân công?</AlertDialogTitle>
                <AlertDialogDescription>
                  Xóa liên kết người dùng với tổ chức.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={() => del.mutate(r.id)}>Xóa</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px]">
            <Label className="text-xs">Tenant</Label>
            <Select
              value={tenantId || "ALL"}
              onValueChange={(v) => setTenantId(v === "ALL" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto">
            <Button size="sm" className="gap-2" onClick={() => setCreating(true)}>
              <Plus className="size-4" /> Phân công
            </Button>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={memberships}
          empty={isLoading ? "Đang tải..." : "Chưa có phân công."}
        />
      </CardContent>
      <MembershipFormDialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        membership={editing}
        tenants={tenants}
        users={users}
        defaultTenantId={tenantId}
      />
    </Card>
  );
}

function MembershipFormDialog({
  open,
  onOpenChange,
  membership,
  tenants,
  users,
  defaultTenantId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  membership: MembershipRow | null;
  tenants: TenantRow[];
  users: ReturnType<typeof useAdminUsers>["data"] extends infer T
    ? T extends readonly (infer U)[]
      ? U[]
      : never
    : never;
  defaultTenantId?: string;
}) {
  const upsert = useUpsertMembership();
  const [tenantId, setTenantId] = useState(membership?.tenant_id ?? defaultTenantId ?? "");
  const [userId, setUserId] = useState(membership?.user_id ?? "");
  const [facilityId, setFacilityId] = useState(membership?.facility_id ?? "");
  const [departmentId, setDepartmentId] = useState(membership?.department_id ?? "");
  const [type, setType] = useState(membership?.membership_type ?? "STAFF");
  const [status, setStatus] = useState(membership?.status ?? "ACTIVE");
  const [isPrimary, setIsPrimary] = useState(membership?.is_primary ?? false);

  useMemo(() => {
    if (open) {
      setTenantId(membership?.tenant_id ?? defaultTenantId ?? "");
      setUserId(membership?.user_id ?? "");
      setFacilityId(membership?.facility_id ?? "");
      setDepartmentId(membership?.department_id ?? "");
      setType(membership?.membership_type ?? "STAFF");
      setStatus(membership?.status ?? "ACTIVE");
      setIsPrimary(membership?.is_primary ?? false);
    }
  }, [open, membership, defaultTenantId]);

  const { data: facilities = [] } = useAdminFacilities(tenantId || null);
  const { data: departments = [] } = useAdminDepartments(tenantId || null, facilityId || null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{membership ? "Sửa phân công" : "Phân công người dùng"}</DialogTitle>
          <DialogDescription>Gán người dùng vào tenant/cơ sở/khoa phòng.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Tenant">
            <Select value={tenantId} onValueChange={setTenantId}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn" />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Người dùng">
            <Select value={userId} onValueChange={setUserId} disabled={!!membership}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn" />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {users.map((u) => (
                  <SelectItem key={u.auth_user_id} value={u.auth_user_id}>
                    {u.display_name} — {u.email_normalized ?? ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Cơ sở">
            <Select
              value={facilityId || "NONE"}
              onValueChange={(v) => {
                setFacilityId(v === "NONE" ? "" : v);
                setDepartmentId("");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">— Không có —</SelectItem>
                {facilities.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Khoa/Phòng">
            <Select
              value={departmentId || "NONE"}
              onValueChange={(v) => setDepartmentId(v === "NONE" ? "" : v)}
              disabled={!facilityId}
            >
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">— Không có —</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <FieldInput label="Vai trò tham gia">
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
          </FieldInput>
          <FieldInput label="Trạng thái">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["ACTIVE", "SUSPENDED", "EXPIRED", "REVOKED"].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldInput>
          <div className="col-span-2 flex items-center gap-3">
            <Switch checked={isPrimary} onCheckedChange={setIsPrimary} id="primary" />
            <Label htmlFor="primary">Đơn vị chính của người dùng trong tenant này</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            onClick={() =>
              upsert.mutate(
                {
                  id: membership?.id ?? null,
                  tenant_id: tenantId,
                  user_id: userId,
                  facility_id: facilityId || null,
                  department_id: departmentId || null,
                  membership_type: type,
                  is_primary: isPrimary,
                  status,
                },
                { onSuccess: () => onOpenChange(false) },
              )
            }
            disabled={upsert.isPending || !tenantId || !userId}
          >
            {membership ? "Cập nhật" : "Tạo mới"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- shared ----------------
function FieldInput({
  label,
  value,
  onChange,
  children,
  required,
  mono,
  span,
}: {
  label: string;
  value?: string;
  onChange?: (v: string) => void;
  children?: React.ReactNode;
  required?: boolean;
  mono?: boolean;
  span?: 1 | 2;
}) {
  return (
    <div className={span === 2 ? "col-span-2" : ""}>
      <Label className="text-xs">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children ?? (
        <Input
          value={value ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          className={mono ? "font-mono" : ""}
        />
      )}
    </div>
  );
}
