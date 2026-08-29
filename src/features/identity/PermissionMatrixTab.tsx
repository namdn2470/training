import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Search, ShieldCheck } from "lucide-react";
import { getRepositories } from "@/data/repository-provider";
import { useAdminUsers } from "./use-admin-users";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const MODULE_LABELS: Record<string, string> = {
  identity: "Định danh",
  organization: "Đơn vị",
  training: "Đào tạo",
  referral: "Chỉ đạo tuyến",
  documents: "Tài liệu",
  audit: "Kiểm toán",
  notification: "Thông báo",
  background: "Nền",
  integration: "Tích hợp",
  system: "Hệ thống",
};

type RolePermRow = {
  role_id: string;
  roles: { code: string; name: string } | null;
  permissions: { code: string } | null;
};

function useRolePermissions() {
  return useQuery({
    queryKey: ["admin", "role-permissions-matrix"],
    queryFn: async () =>
      (await getRepositories().roleAdmin.listRolePermissionMatrix()) as RolePermRow[],
    staleTime: 60_000,
  });
}

export function PermissionMatrixTab() {
  const { data: users = [], isLoading: uLoad } = useAdminUsers();
  const { data: rolePerms = [], isLoading: rLoad } = useRolePermissions();
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // role_code -> Set(module)
  const roleModules = useMemo(() => {
    const map = new Map<string, Set<string>>();
    // role_code -> full permission codes
    const rolePermCodes = new Map<string, Set<string>>();
    for (const rp of rolePerms) {
      const code = rp.roles?.code;
      const perm = rp.permissions?.code;
      if (!code || !perm) continue;
      if (!map.has(code)) map.set(code, new Set());
      if (!rolePermCodes.has(code)) rolePermCodes.set(code, new Set());
      map.get(code)!.add(perm.split(".")[0]);
      rolePermCodes.get(code)!.add(perm);
    }
    return { modules: map, perms: rolePermCodes };
  }, [rolePerms]);

  const modules = useMemo(() => {
    const s = new Set<string>();
    roleModules.modules.forEach((set) => set.forEach((m) => s.add(m)));
    return Array.from(s).sort();
  }, [roleModules]);

  const allRoleCodes = useMemo(() => {
    const s = new Set<string>();
    rolePerms.forEach((rp) => rp.roles?.code && s.add(rp.roles.code));
    return Array.from(s).sort();
  }, [rolePerms]);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return users
      .filter((u) => {
        if (roleFilter !== "all" && !u.roles.some((r) => r.role_code === roleFilter)) return false;
        if (!ql) return true;
        return (
          u.display_name?.toLowerCase().includes(ql) ||
          u.email_normalized?.toLowerCase().includes(ql) ||
          u.employee_code?.toLowerCase().includes(ql)
        );
      })
      .map((u) => {
        const userModules = new Set<string>();
        const userPerms = new Set<string>();
        u.roles
          .filter((r) => r.status === "ACTIVE")
          .forEach((r) => {
            roleModules.modules.get(r.role_code)?.forEach((m) => userModules.add(m));
            roleModules.perms.get(r.role_code)?.forEach((p) => userPerms.add(p));
          });
        return { user: u, modules: userModules, perms: userPerms };
      });
  }, [users, q, roleFilter, roleModules]);

  const loading = uLoad || rLoad;

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5" /> Ma trận quyền
          </CardTitle>
          <CardDescription>
            Kiểm tra người dùng nào có thể truy cập module nào theo các vai trò đã gán (chỉ tính vai
            trò ở trạng thái ACTIVE).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên, email, mã nhân viên..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue placeholder="Lọc theo vai trò" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả vai trò</SelectItem>
                {allRoleCodes.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[240px]">Người dùng</TableHead>
                  <TableHead className="min-w-[200px]">Vai trò</TableHead>
                  {modules.map((m) => (
                    <TableHead key={m} className="text-center whitespace-nowrap">
                      {MODULE_LABELS[m] ?? m}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={2 + modules.length}
                      className="text-center text-muted-foreground py-8"
                    >
                      Đang tải...
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={2 + modules.length}
                      className="text-center text-muted-foreground py-8"
                    >
                      Không có người dùng phù hợp.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map(({ user, modules: um, perms }) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="font-medium">{user.display_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {user.email_normalized ?? user.employee_code ?? "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {user.roles.filter((r) => r.status === "ACTIVE").length === 0 ? (
                            <span className="text-xs text-muted-foreground">Chưa gán</span>
                          ) : (
                            user.roles
                              .filter((r) => r.status === "ACTIVE")
                              .map((r) => (
                                <Badge
                                  key={r.assignment_id}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {r.role_code}
                                </Badge>
                              ))
                          )}
                        </div>
                      </TableCell>
                      {modules.map((m) => {
                        const has = um.has(m);
                        const permList = Array.from(perms)
                          .filter((p) => p.startsWith(`${m}.`))
                          .sort();
                        return (
                          <TableCell key={m} className="text-center">
                            {has ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 size-6">
                                    <Check className="size-4" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <div className="text-xs font-medium mb-1">
                                    {permList.length} quyền trong module {MODULE_LABELS[m] ?? m}
                                  </div>
                                  <div className="text-xs space-y-0.5">
                                    {permList.slice(0, 12).map((p) => (
                                      <div key={p} className="font-mono">
                                        {p}
                                      </div>
                                    ))}
                                    {permList.length > 12 ? (
                                      <div>... +{permList.length - 12}</div>
                                    ) : null}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="text-xs text-muted-foreground">
            Tổng: {rows.length} người dùng · {modules.length} module · Di chuột lên dấu tick để xem
            chi tiết các quyền.
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
