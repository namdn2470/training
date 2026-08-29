import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { EditButton, DeleteButton } from "@/components/app/RowActions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useReferenceItemsPage,
  useUpsertReferenceItem,
  useDeleteReferenceItem,
  type ReferenceCatalogItem,
  type ReferenceItemSortKey,
} from "@/features/reference/use-reference-items";
import { useReferenceGroups } from "@/features/reference/use-reference-groups";
import { Settings2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/danh-muc/")({
  head: () => ({ meta: [{ title: "Danh mục" }] }),
  component: Page,
});

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}

function GroupPanel({ groupKey }: { groupKey: string }) {
  const { t } = useTranslation();
  const upsert = useUpsertReferenceItem();
  const remove = useDeleteReferenceItem();
  const [editing, setEditing] = useState<ReferenceCatalogItem | null>(null);

  const [q, setQ] = useState("");
  const search = useDebounced(q, 300);
  const [status, setStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [sortKey, setSortKey] = useState<ReferenceItemSortKey>("sort_order");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, status, sortKey, sortDir, pageSize, groupKey]);

  const { data, isLoading, isFetching } = useReferenceItemsPage({
    groupKey,
    search,
    status,
    sortKey,
    sortDir,
    page,
    pageSize,
  });
  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const fields: FieldDef[] = [
    { name: "code", label: t("form.fields.code"), required: true, colSpan: 1 },
    { name: "name", label: t("form.fields.name"), required: true, colSpan: 1 },
    { name: "sort_order", label: "Thứ tự", type: "number", defaultValue: "0", colSpan: 1 },
    {
      name: "status",
      label: t("form.fields.status"),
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

  const toggleSort = (key: ReferenceItemSortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };
  const sortIndicator = (key: ReferenceItemSortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  const headerBtn = (label: string, key: ReferenceItemSortKey) => (
    <button
      type="button"
      onClick={() => toggleSort(key)}
      className="inline-flex items-center gap-1 hover:text-foreground"
    >
      {label}
      <ArrowUpDown className="size-3 opacity-50" />
      <span className="text-xs">{sortIndicator(key)}</span>
    </button>
  );

  const columns: Column<ReferenceCatalogItem>[] = [
    {
      key: "code",
      header: headerBtn(t("form.fields.code"), "code"),
      cell: (r) => <span className="font-mono text-xs">{r.code}</span>,
    },
    { key: "name", header: headerBtn(t("form.fields.name"), "name"), cell: (r) => r.name },
    {
      key: "sort_order",
      header: headerBtn("Thứ tự", "sort_order"),
      cell: (r) => r.sort_order,
      className: "w-20 text-right",
    },
    {
      key: "status",
      header: headerBtn(t("form.fields.status"), "status"),
      cell: (r) => (
        <Badge variant={r.status === "ACTIVE" ? "default" : "secondary"}>
          {r.status === "ACTIVE" ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      className: "text-right w-24",
      cell: (r) => (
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
      ),
    },
  ];

  async function handleAdd(v: Record<string, string>) {
    try {
      await upsert.mutateAsync({
        group_key: groupKey,
        code: v.code,
        name: v.name,
        sort_order: Number(v.sort_order) || 0,
        status: (v.status as "ACTIVE" | "INACTIVE") ?? "ACTIVE",
        description: v.description || null,
      });
      toast.success(t("form.created"));
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    }
  }
  async function handleUpdate(v: Record<string, string>) {
    if (!editing) return;
    try {
      await upsert.mutateAsync({
        id: editing.id,
        group_key: groupKey,
        code: v.code,
        name: v.name,
        sort_order: Number(v.sort_order) || 0,
        status: (v.status as "ACTIVE" | "INACTIVE") ?? "ACTIVE",
        description: v.description || null,
      });
      setEditing(null);
      toast.success(t("form.updated"));
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    }
  }

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);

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
          <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="ACTIVE">{t("common.active")}</SelectItem>
              <SelectItem value="INACTIVE">{t("common.inactive")}</SelectItem>
            </SelectContent>
          </Select>
          <div className="md:ml-auto">
            <EntityFormDialog
              title={t("form.addCatalogItem")}
              fields={fields}
              onSubmit={handleAdd}
              trigger={
                <Button size="sm" className="gap-2">
                  <Plus className="size-4" /> {t("common.add")}
                </Button>
              }
            />
          </div>
        </div>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : (
          <DataTable
            columns={columns as unknown as Column<Record<string, unknown>>[]}
            rows={rows as unknown as Record<string, unknown>[]}
          />
        )}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-muted-foreground">
          <div>
            {rangeStart}–{rangeEnd} / {total}
            {isFetching && !isLoading ? " · đang tải…" : ""}
          </div>
          <div className="sm:ml-auto flex items-center gap-2">
            <span>Hiển thị</span>
            <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
              <SelectTrigger className="w-[80px] h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 50, 100].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-2"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span>
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-2"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardContent>

      {editing && (
        <EntityFormDialog
          title={t("form.editCatalogItem")}
          fields={fields}
          onSubmit={handleUpdate}
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
          hideTrigger
          initialValues={{
            code: editing.code,
            name: editing.name,
            sort_order: String(editing.sort_order),
            status: editing.status,
            description: editing.description ?? "",
          }}
          successMessage={t("form.updated")}
        />
      )}
    </Card>
  );
}

function Page() {
  const { t } = useTranslation();
  const { data: groupsData = [], isLoading } = useReferenceGroups({ onlyActive: true });
  const groups = groupsData.map((g) => ({ key: g.key, label: g.name }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.catalog")}
        crumbs={[{ label: t("nav.catalog") }]}
        actions={
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/danh-muc/nhom">
              <Settings2 className="size-4" /> Quản lý nhóm
            </Link>
          </Button>
        }
      />
      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
      ) : groups.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Chưa có nhóm danh mục nào. Vào{" "}
            <Link to="/danh-muc/nhom" className="underline">
              Quản lý nhóm
            </Link>{" "}
            để tạo mới.
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue={groups[0].key}>
          <TabsList className="flex flex-wrap h-auto">
            {groups.map((g) => (
              <TabsTrigger key={g.key} value={g.key}>
                {g.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {groups.map((g) => (
            <TabsContent key={g.key} value={g.key} className="mt-4">
              <GroupPanel groupKey={g.key} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
