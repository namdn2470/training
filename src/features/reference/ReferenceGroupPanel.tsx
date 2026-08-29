import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/app/DataTable";
import { useReferenceList } from "@/features/reference/use-reference-list";
import type { ApplicationError } from "@/application/common";
import type { ReferenceItem } from "@/domain";

/**
 * Read-only demo of the BE-0.2 reference vertical slice. UI depends only on
 * the hook — never on Supabase, mock data, or the repository provider.
 */
export function ReferenceGroupPanel() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const query = useReferenceList({ page: 1, pageSize: 100, query: q });

  const items: ReferenceItem[] = query.data?.items ? [...query.data.items] : [];

  const rows = useMemo<Array<ReferenceItem & Record<string, unknown>>>(
    () => items.map((i) => ({ ...i })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query.data],
  );

  const columns: Column<ReferenceItem & Record<string, unknown>>[] = [
    { key: "code", header: t("form.fields.code"), cell: (row) => row.code },
    { key: "name", header: t("form.fields.name"), cell: (row) => row.name },
    {
      key: "status",
      header: t("form.fields.status"),
      cell: (row) => (
        <Badge variant={row.status === "ACTIVE" ? "default" : "secondary"}>
          {row.status === "ACTIVE" ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("common.search")}
              className="pl-8"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>

        {query.isLoading ? (
          <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
        ) : query.isError ? (
          <p className="text-sm text-destructive">{t(resolveErrorMessageKey(query.error))}</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("common.noData")}</p>
        ) : (
          <DataTable columns={columns} rows={rows} />
        )}
      </CardContent>
    </Card>
  );
}

function resolveErrorMessageKey(e: unknown): string {
  if (e && typeof e === "object" && "messageKey" in e) {
    const key = (e as ApplicationError).messageKey;
    if (typeof key === "string" && key.length > 0) return key;
  }
  return "errors.internal_error";
}
