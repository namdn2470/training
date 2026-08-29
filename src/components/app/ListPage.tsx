import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, Filter, Download, X } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function ListPage<T extends Record<string, unknown>>({
  title,
  crumbs,
  columns,
  rows,
  searchKeys = ["name", "code", "title"],
  actions,
  extraFilters,
  initialQuery = "",
  activeFilter,
  addForm,
}: {
  title: string;
  crumbs: { label: string; to?: string }[];
  columns: Column<T>[];
  rows: T[];
  searchKeys?: string[];
  actions?: ReactNode;
  extraFilters?: ReactNode;
  initialQuery?: string;
  activeFilter?: { label: string; onClear: () => void } | null;
  addForm?: {
    title: string;
    description?: string;
    fields: FieldDef[];
    onSubmit: (values: Record<string, string>) => void;
  };
}) {
  const { t } = useTranslation();
  const [q, setQ] = useState(initialQuery);
  useEffect(() => {
    setQ(initialQuery);
  }, [initialQuery]);

  const ql = q.trim().toLowerCase();
  const filtered = ql
    ? rows.filter((r) =>
        searchKeys.some((k) =>
          String(r[k] ?? "")
            .toLowerCase()
            .includes(ql),
        ),
      )
    : rows;

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        crumbs={crumbs}
        actions={
          actions ?? (
            <>
              <Button variant="outline" size="sm" className="gap-2">
                <Download className="size-4" />
                {t("common.export")}
              </Button>
              {addForm && (
                <EntityFormDialog
                  title={addForm.title}
                  description={addForm.description}
                  fields={addForm.fields}
                  onSubmit={addForm.onSubmit}
                />
              )}
            </>
          )
        }
      />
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
            {extraFilters}
            <Button variant="outline" size="sm" className="gap-2 md:ml-auto">
              <Filter className="size-4" />
              {t("common.filter")}
            </Button>
          </div>
          {activeFilter && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1.5 pl-2 pr-1 py-1">
                {activeFilter.label}
                <button
                  type="button"
                  onClick={activeFilter.onClear}
                  className="rounded-sm hover:bg-muted-foreground/20 p-0.5"
                  aria-label="Clear"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            </div>
          )}
          <DataTable columns={columns} rows={filtered} />
          <div className="text-xs text-muted-foreground">
            {filtered.length} {t("table.of")} {rows.length}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
