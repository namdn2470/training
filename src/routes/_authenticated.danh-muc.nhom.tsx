import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Search, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { EditButton, DeleteButton } from "@/components/app/RowActions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  useReferenceGroups,
  useUpsertReferenceGroup,
  useDeleteReferenceGroup,
  type ReferenceGroup,
} from "@/features/reference/use-reference-groups";
import { useHasPermission } from "@/features/identity";
import { PermissionDenied } from "@/components/shared/states/PermissionDenied";

export const Route = createFileRoute("/_authenticated/danh-muc/nhom")({
  head: () => ({ meta: [{ title: "Nhóm danh mục" }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const canManage = useHasPermission({ permissionCode: "reference.group.manage" }).data === true;
  const canRead = useHasPermission({ permissionCode: "reference.item.read" }).data !== false;
  const { data = [], isLoading } = useReferenceGroups();
  const upsert = useUpsertReferenceGroup();
  const remove = useDeleteReferenceGroup();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<ReferenceGroup | null>(null);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return ql ? data.filter((g) => `${g.key} ${g.name}`.toLowerCase().includes(ql)) : data;
  }, [q, data]);

  if (!canRead) return <PermissionDenied />;

  const fields: FieldDef[] = [
    { name: "key", label: "Mã nhóm (key)", required: true, colSpan: 1 },
    { name: "name", label: "Tên nhóm", required: true, colSpan: 1 },
    { name: "sort_order", label: "Thứ tự", type: "number", defaultValue: "0", colSpan: 1 },
    {
      name: "status",
      label: "Trạng thái",
      type: "select",
      options: [
        { value: "ACTIVE", label: t("common.active") },
        { value: "INACTIVE", label: t("common.inactive") },
      ],
      defaultValue: "ACTIVE",
      colSpan: 1,
    },
    { name: "description", label: "Mô tả", type: "textarea", colSpan: 2 },
  ];

  const columns: Column<ReferenceGroup>[] = [
    {
      key: "key",
      header: "Mã nhóm",
      cell: (r) => <span className="font-mono text-xs">{r.key}</span>,
    },
    { key: "name", header: "Tên nhóm", cell: (r) => r.name },
    {
      key: "sort_order",
      header: "Thứ tự",
      cell: (r) => r.sort_order,
      className: "w-20 text-right",
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>
          {r.status === "ACTIVE" ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
    {
      key: "description",
      header: "Mô tả",
      cell: (r) => <span className="text-muted-foreground text-sm">{r.description ?? "—"}</span>,
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      className: "text-right w-24",
      cell: (r) =>
        canManage ? (
          <div className="flex justify-end gap-1">
            <EditButton onClick={() => setEditing(r)} />
            <DeleteButton
              onConfirm={async () => {
                try {
                  await remove.mutateAsync(r.id);
                  toast.success(t("form.deleted"));
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            />
          </div>
        ) : null,
    },
  ];

  async function handleAdd(v: Record<string, string>) {
    await upsert.mutateAsync({
      key: v.key,
      name: v.name,
      sort_order: Number(v.sort_order) || 0,
      status: (v.status as "ACTIVE" | "INACTIVE") ?? "ACTIVE",
      description: v.description || null,
    });
    toast.success(t("form.created"));
  }
  async function handleUpdate(v: Record<string, string>) {
    if (!editing) return;
    await upsert.mutateAsync({
      id: editing.id,
      key: v.key,
      name: v.name,
      sort_order: Number(v.sort_order) || 0,
      status: (v.status as "ACTIVE" | "INACTIVE") ?? "ACTIVE",
      description: v.description || null,
    });
    setEditing(null);
    toast.success(t("form.updated"));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nhóm danh mục"
        crumbs={[{ label: t("nav.catalog"), to: "/danh-muc" }, { label: "Nhóm" }]}
      />
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <Button asChild variant="ghost" size="sm" className="gap-2 w-fit">
              <Link to="/danh-muc">
                <ArrowLeft className="size-4" /> {t("nav.catalog")}
              </Link>
            </Button>
            <div className="relative flex-1 max-w-sm">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("common.search")}
                className="pl-9"
              />
            </div>
            {canManage && (
              <div className="md:ml-auto">
                <EntityFormDialog
                  title="Thêm nhóm danh mục"
                  fields={fields}
                  onSubmit={handleAdd}
                  trigger={
                    <Button size="sm" className="gap-2">
                      <Plus className="size-4" /> {t("common.add")}
                    </Button>
                  }
                />
              </div>
            )}
          </div>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
          ) : (
            <DataTable
              columns={columns as unknown as Column<Record<string, unknown>>[]}
              rows={filtered as unknown as Record<string, unknown>[]}
            />
          )}
          <div className="text-xs text-muted-foreground">
            {filtered.length} / {data.length}
          </div>
        </CardContent>
      </Card>

      {editing && (
        <EntityFormDialog
          title="Chỉnh sửa nhóm danh mục"
          fields={fields}
          onSubmit={handleUpdate}
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
          hideTrigger
          initialValues={{
            key: editing.key,
            name: editing.name,
            sort_order: String(editing.sort_order),
            status: editing.status,
            description: editing.description ?? "",
          }}
          successMessage={t("form.updated")}
        />
      )}
    </div>
  );
}
