import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Users, LayoutList, Loader2, Check, X, BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { DatePicker } from "@/components/app/DatePicker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { useAdminUsers } from "@/features/identity/use-admin-users";
import { getRepositories } from "@/data/repository-provider";
import type {
  IdpTemplateRecord,
  IdpTemplateItemRecord,
  IdpAssignmentWithTemplate,
  IdpItemRefKind,
} from "@/data/contracts";

export const Route = createFileRoute("/_authenticated/quan-tri/idp")({
  component: IdpAdminPage,
});

function IdpAdminPage() {
  const { user } = useAuth();
  const org = useOrganizationContext(user?.id ?? null);
  const tenantId = org.data?.primaryTenantId ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý Kế hoạch phát triển cá nhân (IDP)"
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/bao-cao/idp">
              <BarChart3 className="size-4 mr-2" />
              Báo cáo tổng hợp
            </Link>
          </Button>
        }
      />
      {!tenantId ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Đang tải thông tin đơn vị…
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="templates">
          <TabsList>
            <TabsTrigger value="templates">
              <LayoutList className="size-4 mr-2" />
              Khung lộ trình
            </TabsTrigger>
            <TabsTrigger value="assignments">
              <Users className="size-4 mr-2" />
              Phân công
            </TabsTrigger>
          </TabsList>
          <TabsContent value="templates" className="mt-4">
            <TemplatesTab tenantId={tenantId} />
          </TabsContent>
          <TabsContent value="assignments" className="mt-4">
            <AssignmentsTab tenantId={tenantId} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

/* ============ TEMPLATES ============ */

function TemplatesTab({ tenantId }: { tenantId: string }) {
  const [list, setList] = useState<IdpTemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<IdpTemplateRecord | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<IdpTemplateRecord | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getRepositories().idp.listTemplates(tenantId);
      setList(rows);
      if (selected) {
        const fresh = rows.find((r) => r.id === selected.id) ?? null;
        setSelected(fresh);
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [tenantId, selected]);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  async function remove(id: string) {
    if (!confirm("Xoá khung lộ trình này?")) return;
    try {
      await getRepositories().idp.deleteTemplate(id);
      toast.success("Đã xoá");
      if (selected?.id === id) setSelected(null);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Khung lộ trình</CardTitle>
          <Dialog
            open={openForm}
            onOpenChange={(o) => {
              setOpenForm(o);
              if (!o) setEditing(null);
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4 mr-1" />
                Thêm
              </Button>
            </DialogTrigger>
            <TemplateForm
              tenantId={tenantId}
              initial={editing}
              onSaved={async () => {
                setOpenForm(false);
                setEditing(null);
                await reload();
              }}
            />
          </Dialog>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-6 text-center text-sm text-muted-foreground">Đang tải…</div>
          ) : list.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">Chưa có khung nào</div>
          ) : (
            <ul className="divide-y">
              {list.map((t) => (
                <li
                  key={t.id}
                  className={`p-3 cursor-pointer rounded ${selected?.id === t.id ? "bg-accent" : "hover:bg-muted/50"}`}
                  onClick={() => setSelected(t)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium">{t.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">{t.code}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {t.specialty && <span>{t.specialty}</span>}
                        {t.position && <span> · {t.position}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Badge variant={t.status === "ACTIVE" ? "default" : "secondary"}>
                        {t.status === "ACTIVE" ? "Đang dùng" : "Ngưng"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing(t);
                        setOpenForm(true);
                      }}
                    >
                      Sửa
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        void remove(t.id);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {selected ? `Nội dung: ${selected.name}` : "Chọn một khung lộ trình"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {selected ? (
            <TemplateItems templateId={selected.id} />
          ) : (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Chọn một khung ở cột bên trái để xem/sửa các mục.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TemplateForm({
  tenantId,
  initial,
  onSaved,
}: {
  tenantId: string;
  initial: IdpTemplateRecord | null;
  onSaved: () => void | Promise<void>;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [specialty, setSpecialty] = useState(initial?.specialty ?? "");
  const [position, setPosition] = useState(initial?.position ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">(initial?.status ?? "ACTIVE");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!code.trim() || !name.trim()) {
      toast.error("Nhập mã và tên khung");
      return;
    }
    setSaving(true);
    try {
      await getRepositories().idp.upsertTemplate({
        id: initial?.id,
        tenant_id: tenantId,
        code,
        name,
        specialty: specialty || null,
        position: position || null,
        description: description || null,
        status,
      });
      toast.success("Đã lưu");
      await onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{initial ? "Sửa khung lộ trình" : "Thêm khung lộ trình"}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Mã</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="IDP-BS-NOI"
            />
          </div>
          <div>
            <Label>Trạng thái</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as "ACTIVE" | "INACTIVE")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Đang dùng</SelectItem>
                <SelectItem value="INACTIVE">Ngưng</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label>Tên khung</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Chuyên khoa</Label>
            <Input
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Nội khoa"
            />
          </div>
          <div>
            <Label>Vị trí công tác</Label>
            <Input
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Bác sĩ"
            />
          </div>
        </div>
        <div>
          <Label>Mô tả</Label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
      <DialogFooter>
        <Button onClick={submit} disabled={saving}>
          {saving && <Loader2 className="size-4 mr-2 animate-spin" />}
          Lưu
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function TemplateItems({ templateId }: { templateId: string }) {
  const [items, setItems] = useState<IdpTemplateItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refKind, setRefKind] = useState<IdpItemRefKind>("COURSE");
  const [refLabel, setRefLabel] = useState("");
  const [dueMonths, setDueMonths] = useState(6);
  const [required, setRequired] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getRepositories().idp.listTemplateItems(templateId);
      setItems(rows);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function add() {
    if (!refLabel.trim()) return;
    try {
      await getRepositories().idp.upsertTemplateItem({
        template_id: templateId,
        ref_kind: refKind,
        ref_label: refLabel,
        required,
        due_months: dueMonths,
        order_index: items.length,
      });
      setRefLabel("");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function remove(id: string) {
    try {
      await getRepositories().idp.deleteTemplateItem(id);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-md border p-3 grid gap-2 md:grid-cols-[140px_1fr_120px_120px_auto]">
        <Select value={refKind} onValueChange={(v) => setRefKind(v as IdpItemRefKind)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="COURSE">Khoá học</SelectItem>
            <SelectItem value="CERTIFICATE">Chứng chỉ</SelectItem>
            <SelectItem value="REFERENCE">Danh mục</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder="Tên khoá / chứng chỉ / mục"
          value={refLabel}
          onChange={(e) => setRefLabel(e.target.value)}
        />
        <Input
          type="number"
          min={1}
          value={dueMonths}
          onChange={(e) => setDueMonths(Number(e.target.value))}
          placeholder="Số tháng"
        />
        <Select value={required ? "yes" : "no"} onValueChange={(v) => setRequired(v === "yes")}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="yes">Bắt buộc</SelectItem>
            <SelectItem value="no">Tự chọn</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={add}>
          <Plus className="size-4 mr-1" />
          Thêm
        </Button>
      </div>

      {loading ? (
        <div className="py-4 text-center text-sm text-muted-foreground">Đang tải…</div>
      ) : items.length === 0 ? (
        <div className="py-4 text-center text-sm text-muted-foreground">Chưa có mục nào</div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Loại</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead>Hạn (tháng)</TableHead>
              <TableHead>Bắt buộc</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((it) => (
              <TableRow key={it.id}>
                <TableCell>
                  {it.ref_kind === "COURSE"
                    ? "Khoá học"
                    : it.ref_kind === "CERTIFICATE"
                      ? "Chứng chỉ"
                      : "Danh mục"}
                </TableCell>
                <TableCell>{it.ref_label}</TableCell>
                <TableCell>{it.due_months}</TableCell>
                <TableCell>{it.required ? "Có" : "Không"}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="ghost" onClick={() => void remove(it.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

/* ============ ASSIGNMENTS ============ */

function AssignmentsTab({ tenantId }: { tenantId: string }) {
  const { user } = useAuth();
  const usersQ = useAdminUsers();
  const [templates, setTemplates] = useState<IdpTemplateRecord[]>([]);
  const [assignments, setAssignments] = useState<IdpAssignmentWithTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [openAssign, setOpenAssign] = useState(false);
  const [selUsers, setSelUsers] = useState<string[]>([]);
  const [selTemplate, setSelTemplate] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [tpls, list] = await Promise.all([
        getRepositories().idp.listTemplates(tenantId),
        getRepositories().idp.listAssignmentsForTenant(tenantId),
      ]);
      setTemplates(tpls.filter((t) => t.status === "ACTIVE"));
      setAssignments(list);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function assignBulk() {
    if (!selTemplate || selUsers.length === 0) {
      toast.error("Chọn khung và nhân viên");
      return;
    }
    setSaving(true);
    try {
      const repo = getRepositories().idp;
      for (const uid of selUsers) {
        try {
          await repo.createAssignment({
            tenant_id: tenantId,
            user_id: uid,
            template_id: selTemplate,
            due_date: dueDate || null,
          });
        } catch (e) {
          // duplicate → skip
          console.warn("skip", uid, e);
        }
      }
      toast.success(`Đã phân công ${selUsers.length} người`);
      setOpenAssign(false);
      setSelUsers([]);
      setSelTemplate("");
      setDueDate("");
      await reload();
    } finally {
      setSaving(false);
    }
  }

  async function cancel(id: string) {
    if (!confirm("Huỷ phân công này?")) return;
    try {
      await getRepositories().idp.cancelAssignment(id);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function approve(id: string) {
    if (!user?.id) return;
    try {
      await getRepositories().idp.approveAssignment(id, user.id);
      toast.success("Đã duyệt");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function reject(id: string) {
    if (!user?.id) return;
    const reason = window.prompt("Lý do từ chối") ?? "";
    if (!reason.trim()) return;
    try {
      await getRepositories().idp.rejectAssignment(id, user.id, reason.trim());
      toast.success("Đã từ chối");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const userNameById = new Map(
    (usersQ.data ?? []).map((u) => [
      u.auth_user_id,
      u.display_name || u.full_name || u.email_normalized || u.auth_user_id,
    ]),
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Phân công IDP</CardTitle>
        <Dialog open={openAssign} onOpenChange={setOpenAssign}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4 mr-1" />
              Phân công mới
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Phân công IDP</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <div>
                <Label>Khung lộ trình</Label>
                <Select value={selTemplate} onValueChange={setSelTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn khung" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Hạn hoàn thành (tuỳ chọn)</Label>
                <DatePicker value={dueDate} onChange={setDueDate} />
              </div>
              <div>
                <Label>Chọn nhân viên ({selUsers.length})</Label>
                <div className="border rounded-md max-h-72 overflow-y-auto">
                  {(usersQ.data ?? []).map((u) => {
                    const on = selUsers.includes(u.auth_user_id);
                    return (
                      <label
                        key={u.auth_user_id}
                        className="flex items-center gap-2 px-3 py-2 hover:bg-muted cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={(e) =>
                            setSelUsers((s) =>
                              e.target.checked
                                ? [...s, u.auth_user_id]
                                : s.filter((x) => x !== u.auth_user_id),
                            )
                          }
                        />
                        <span className="text-sm">{u.display_name || u.full_name}</span>
                        {u.job_title && (
                          <span className="text-xs text-muted-foreground">· {u.job_title}</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={assignBulk} disabled={saving}>
                {saving && <Loader2 className="size-4 mr-2 animate-spin" />}
                Phân công
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-6 text-center text-sm text-muted-foreground">Đang tải…</div>
        ) : assignments.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">Chưa có phân công</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nhân viên</TableHead>
                <TableHead>Khung lộ trình</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead>Hạn</TableHead>
                <TableHead>Tiến độ</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>{userNameById.get(a.user_id) ?? a.user_id.slice(0, 8)}</TableCell>
                  <TableCell>{a.template?.name ?? "—"}</TableCell>
                  <TableCell>{a.start_date}</TableCell>
                  <TableCell>{a.due_date ?? "—"}</TableCell>
                  <TableCell className="w-32">
                    <Progress value={a.progress_pct} />
                    <div className="text-xs text-right text-muted-foreground">
                      {a.progress_pct}%
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        a.status === "COMPLETED"
                          ? "default"
                          : a.status === "OVERDUE" || a.status === "REJECTED"
                            ? "destructive"
                            : a.status === "CANCELLED"
                              ? "secondary"
                              : "outline"
                      }
                    >
                      {a.status === "PENDING_APPROVAL"
                        ? "Chờ duyệt"
                        : a.status === "IN_PROGRESS"
                          ? "Đang thực hiện"
                          : a.status === "COMPLETED"
                            ? "Hoàn thành"
                            : a.status === "OVERDUE"
                              ? "Quá hạn"
                              : a.status === "REJECTED"
                                ? "Từ chối"
                                : "Đã huỷ"}
                    </Badge>
                    {a.status === "REJECTED" && a.rejection_reason && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Lý do: {a.rejection_reason}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    {a.status === "PENDING_APPROVAL" && (
                      <>
                        <Button size="sm" variant="default" onClick={() => void approve(a.id)}>
                          <Check className="size-4 mr-1" /> Duyệt
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void reject(a.id)}>
                          <X className="size-4 mr-1" /> Từ chối
                        </Button>
                      </>
                    )}
                    {a.status !== "CANCELLED" && a.status !== "REJECTED" && (
                      <Button size="sm" variant="ghost" onClick={() => void cancel(a.id)}>
                        Huỷ
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
