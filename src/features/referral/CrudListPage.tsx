import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Trash2, History, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { DatePicker } from "@/components/app/DatePicker";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EntityFormDialog, type FieldDef } from "@/components/app/EntityFormDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useStatusHistory, useTransitionStatus } from "@/features/referral/use-referral";

const PRIO_ORDER: Record<string, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

export type CrudRow = { id: string; status?: string };

export function CrudListPage<T extends CrudRow>({
  title,
  crumbs,
  columns,
  rows,
  isLoading,
  searchKeys,
  addFields,
  onCreate,
  onUpdate,
  onDelete,
  transitionEntity,
  statusOptions,
  unitOptions,
  unitFilterKey = "unit_id",
  unitFilterAllLabel,
  dateFilterFields,
  sortOptions,
  completionStatusOptions,
  completionStatusKey = "completion_status",
  tenantId,
  rowExtraActions,
  headerActions,
  onRowClick,
  searchPlaceholder,
  dialogClassName,
}: {
  title: string;
  crumbs: { label: string; to?: string }[];
  columns: Column<T>[];
  rows: T[];
  isLoading?: boolean;
  searchKeys: string[];
  addFields: FieldDef[];
  onCreate: (v: Record<string, string>) => Promise<void>;
  onUpdate?: (id: string, v: Record<string, string>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  transitionEntity?: "plan" | "activity" | "recommendation";
  statusOptions?: { value: string; label: string }[];
  unitOptions?: { value: string; label: string }[];
  unitFilterKey?: string;
  unitFilterAllLabel?: string;
  dateFilterFields?: { value: string; label: string }[];
  sortOptions?: {
    value: string;
    label: string;
    field: string;
    dir: "asc" | "desc";
    kind?: "date" | "string" | "priority" | "dueUrgency" | "number";
    doneStatuses?: string[];
  }[];
  completionStatusOptions?: { value: string; label: string }[];
  completionStatusKey?: string;

  rowExtraActions?: (row: T) => ReactNode;
  headerActions?: ReactNode | ((filteredRows: T[]) => ReactNode);
  onRowClick?: (row: T) => void;
  searchPlaceholder?: string;
  tenantId: string | null;
  dialogClassName?: string;
}) {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("__ALL__");
  const [unitFilter, setUnitFilter] = useState<string>("__ALL__");
  const [dateField, setDateField] = useState<string>(dateFilterFields?.[0]?.value ?? "");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [sortValue, setSortValue] = useState<string>(sortOptions?.[0]?.value ?? "");
  const [completionStatusFilter, setCompletionStatusFilter] = useState<string>("__ALL__");
  // Keep sort valid whenever sortOptions changes so search/filter never drop the active order.
  const effectiveSort = useMemo(() => {
    if (!sortOptions || sortOptions.length === 0) return "";
    return sortOptions.some((s) => s.value === sortValue) ? sortValue : sortOptions[0].value;
  }, [sortOptions, sortValue]);
  const [editRow, setEditRow] = useState<T | null>(null);
  const [historyRow, setHistoryRow] = useState<T | null>(null);
  const [transitionRow, setTransitionRow] = useState<T | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [transitionNote, setTransitionNote] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const transition = useTransitionStatus(tenantId);
  const history = useStatusHistory(tenantId, transitionEntity ?? "plan", historyRow?.id ?? null);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const result = rows.filter((r) => {
      if (statusFilter !== "__ALL__" && (r.status ?? "") !== statusFilter) return false;
      if (unitFilter !== "__ALL__") {
        const uv = (r as Record<string, unknown>)[unitFilterKey];
        if ((uv ?? "") !== unitFilter) return false;
      }
      if (completionStatusFilter !== "__ALL__") {
        const cv = (r as Record<string, unknown>)[completionStatusKey];
        if (String(cv ?? "") !== completionStatusFilter) return false;
      }
      if (dateField && (dateFrom || dateTo)) {
        const dv = (r as Record<string, unknown>)[dateField];
        const ds = dv ? String(dv).slice(0, 10) : "";
        if (!ds) return false;
        if (dateFrom && ds < dateFrom) return false;
        if (dateTo && ds > dateTo) return false;
      }
      if (!ql) return true;
      return searchKeys.some((k) =>
        String((r as Record<string, unknown>)[k] ?? "")
          .toLowerCase()
          .includes(ql),
      );
    });
    const active = sortOptions?.find((s) => s.value === effectiveSort);
    if (active) {
      const { field, dir, kind, doneStatuses } = active;
      const mul = dir === "asc" ? 1 : -1;
      const today = new Date().toISOString().slice(0, 10);
      const bucket = (r: T): number => {
        const dv = (r as Record<string, unknown>)[field];
        const ds = dv ? String(dv).slice(0, 10) : "";
        const st = String(r.status ?? "");
        const done = doneStatuses?.includes(st);
        if (!ds) return 3;
        if (done) return 2;
        if (ds < today) return 0; // overdue
        return 1; // upcoming
      };
      result.sort((a, b) => {
        if (kind === "dueUrgency") {
          const ba = bucket(a);
          const bb = bucket(b);
          if (ba !== bb) return ba - bb;
          const av = String((a as Record<string, unknown>)[field] ?? "");
          const bv = String((b as Record<string, unknown>)[field] ?? "");
          if (!av && !bv) return 0;
          if (!av) return 1;
          if (!bv) return -1;
          return av < bv ? -1 : av > bv ? 1 : 0;
        }
        const av = (a as Record<string, unknown>)[field];
        const bv = (b as Record<string, unknown>)[field];
        const aEmpty = av == null || av === "";
        const bEmpty = bv == null || bv === "";
        if (aEmpty && bEmpty) return 0;
        if (aEmpty) return 1;
        if (bEmpty) return -1;
        if (kind === "priority") {
          return ((PRIO_ORDER[String(av)] ?? 0) - (PRIO_ORDER[String(bv)] ?? 0)) * mul;
        }
        if (kind === "number") {
          return (Number(av) - Number(bv)) * mul;
        }
        const as = String(av);
        const bs = String(bv);
        if (as < bs) return -1 * mul;
        if (as > bs) return 1 * mul;
        return 0;
      });
    }
    return result;
  }, [
    rows,
    q,
    statusFilter,
    unitFilter,
    unitFilterKey,
    completionStatusFilter,
    completionStatusKey,
    dateField,
    dateFrom,
    dateTo,
    searchKeys,
    sortOptions,
    effectiveSort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  useEffect(() => {
    setPage(1);
  }, [
    q,
    statusFilter,
    unitFilter,
    completionStatusFilter,
    dateFrom,
    dateTo,
    effectiveSort,
    rows.length,
  ]);

  const actionCol: Column<T> = {
    key: "__actions",
    header: t("common.actions", "Thao tác"),
    cell: (r) => (
      <div className="flex items-center gap-1 justify-end">
        {rowExtraActions?.(r)}
        {transitionEntity && statusOptions && (
          <Button
            variant="ghost"
            size="icon"
            title="Chuyển trạng thái"
            onClick={() => {
              setTransitionRow(r);
              setNewStatus("");
              setTransitionNote("");
            }}
          >
            <ArrowRight className="size-4" />
          </Button>
        )}
        {transitionEntity && (
          <Button variant="ghost" size="icon" title="Lịch sử" onClick={() => setHistoryRow(r)}>
            <History className="size-4" />
          </Button>
        )}
        {onUpdate && (
          <Button
            variant="ghost"
            size="icon"
            title={t("common.edit", "Sửa")}
            onClick={() => setEditRow(r)}
          >
            <Pencil className="size-4" />
          </Button>
        )}
        {onDelete && (
          <Button
            variant="ghost"
            size="icon"
            title={t("common.delete", "Xóa")}
            onClick={async () => {
              if (!window.confirm(t("common.confirmDelete", "Bạn có chắc muốn xoá?"))) return;
              try {
                await onDelete(r.id);
                toast.success(t("common.deleted", "Đã xoá"));
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        )}
      </div>
    ),
    className: "text-right w-[140px]",
  };

  const cols = [...columns, actionCol];
  const editInitial: Record<string, string> = editRow
    ? Object.fromEntries(
        addFields.map((f) => [
          f.name,
          String((editRow as unknown as Record<string, unknown>)[f.name] ?? ""),
        ]),
      )
    : {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        crumbs={crumbs}
        actions={
          <div className="flex items-center gap-2">
            {typeof headerActions === "function" ? headerActions(filtered) : headerActions}
            <EntityFormDialog
              title={t("common.add", "Thêm mới")}
              fields={addFields}
              dialogClassName={dialogClassName}
              onSubmit={async (v) => {
                try {
                  await onCreate(v);
                  toast.success(t("common.created", "Đã tạo"));
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            />
          </div>
        }
      />
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 flex-wrap">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={searchPlaceholder ?? t("common.search", "Tìm kiếm...")}
                className="max-w-sm"
              />
              {statusOptions && statusOptions.length > 0 && (
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">
                      {t("common.allStatuses", "Tất cả trạng thái")}
                    </SelectItem>
                    {statusOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {completionStatusOptions && completionStatusOptions.length > 0 && (
                <Select value={completionStatusFilter} onValueChange={setCompletionStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue
                      placeholder={t("common.completionStatus", "Trạng thái hoàn thành")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">
                      {t("common.allCompletionStatuses", "Tất cả trạng thái hoàn thành")}
                    </SelectItem>
                    {completionStatusOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {unitOptions && unitOptions.length > 0 && (
                <Select value={unitFilter} onValueChange={setUnitFilter}>
                  <SelectTrigger className="w-full sm:w-[220px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">
                      {unitFilterAllLabel ?? t("common.allUnits", "Tất cả đơn vị")}
                    </SelectItem>
                    {unitOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {dateFilterFields && dateFilterFields.length > 0 && (
                <>
                  {dateFilterFields.length > 1 ? (
                    <Select value={dateField} onValueChange={setDateField}>
                      <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {dateFilterFields.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                  <DatePicker
                    className="w-full sm:w-[160px]"
                    value={dateFrom}
                    onChange={setDateFrom}
                    placeholder={t("common.fromDate", "Từ ngày")}
                  />
                  <span className="text-sm text-muted-foreground">—</span>
                  <DatePicker
                    className="w-full sm:w-[160px]"
                    value={dateTo}
                    onChange={setDateTo}
                    placeholder={t("common.toDate", "Đến ngày")}
                  />
                </>
              )}
              {sortOptions && sortOptions.length > 0 && (
                <Select value={effectiveSort} onValueChange={setSortValue}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder={t("common.sortBy", "Sắp xếp")} />
                  </SelectTrigger>
                  <SelectContent>
                    {sortOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {(q ||
                statusFilter !== "__ALL__" ||
                unitFilter !== "__ALL__" ||
                completionStatusFilter !== "__ALL__" ||
                dateFrom ||
                dateTo) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQ("");
                    setStatusFilter("__ALL__");
                    setUnitFilter("__ALL__");
                    setCompletionStatusFilter("__ALL__");
                    setDateFrom("");
                    setDateTo("");
                  }}
                >
                  {t("common.clear", "Xoá lọc")}
                </Button>
              )}
            </div>
            <Badge variant="secondary">{filtered.length}</Badge>
          </div>

          {isLoading ? (
            <div className="text-sm text-muted-foreground p-6 text-center">
              {t("common.loading", "Đang tải...")}
            </div>
          ) : (
            <>
              <DataTable
                columns={cols as Column<Record<string, unknown>>[]}
                rows={pageRows as Record<string, unknown>[]}
                onRowClick={onRowClick as ((row: Record<string, unknown>) => void) | undefined}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm">
                <div className="text-muted-foreground">
                  {filtered.length === 0
                    ? t("common.noResults", "Không có kết quả")
                    : `${startIdx + 1}–${Math.min(startIdx + pageSize, filtered.length)} / ${filtered.length}`}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">
                    {t("common.rowsPerPage", "Số dòng")}
                  </span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(v) => {
                      setPageSize(Number(v));
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-[84px] h-10 sm:h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[10, 20, 50, 100, 200].map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ‹
                  </Button>
                  <span className="tabular-nums">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    ›
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {editRow && onUpdate && (
        <EntityFormDialog
          title={t("common.edit", "Sửa")}
          fields={addFields}
          initialValues={editInitial}
          open
          onOpenChange={(o) => !o && setEditRow(null)}
          hideTrigger
          dialogClassName={dialogClassName}
          onSubmit={async (v) => {
            try {
              await onUpdate(editRow.id, v);
              toast.success(t("common.saved", "Đã lưu"));
              setEditRow(null);
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        />
      )}

      {historyRow && transitionEntity && (
        <Dialog open onOpenChange={(o) => !o && setHistoryRow(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t("common.history", "Lịch sử trạng thái")}</DialogTitle>
              <DialogDescription>
                {String(
                  (historyRow as unknown as Record<string, unknown>).code ??
                    (historyRow as unknown as Record<string, unknown>).title ??
                    historyRow.id,
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-96 overflow-auto space-y-2">
              {(history.data ?? []).length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-6">
                  {t("common.empty", "Chưa có dữ liệu")}
                </div>
              ) : (
                history.data?.map((h) => (
                  <div key={h.id} className="border border-border rounded-md p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {h.previous_status ?? "—"} → {h.new_status}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(h.changed_at).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    {h.note && <div className="text-muted-foreground mt-1">{h.note}</div>}
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {transitionRow && transitionEntity && statusOptions && (
        <Dialog open onOpenChange={(o) => !o && setTransitionRow(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("common.changeStatus", "Chuyển trạng thái")}</DialogTitle>
              <DialogDescription>
                {t("common.currentStatus", "Hiện tại")}: <b>{transitionRow.status ?? "—"}</b>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>{t("common.newStatus", "Trạng thái mới")}</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions
                      .filter((o) => o.value !== transitionRow.status)
                      .map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.note", "Ghi chú")}</Label>
                <Textarea
                  value={transitionNote}
                  onChange={(e) => setTransitionNote(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setTransitionRow(null)}>
                {t("common.cancel", "Huỷ")}
              </Button>
              <Button
                disabled={!newStatus || transition.isPending}
                onClick={async () => {
                  try {
                    await transition.mutateAsync({
                      entityType: transitionEntity,
                      entityId: transitionRow.id,
                      newStatus,
                      note: transitionNote || undefined,
                    });
                    toast.success(t("common.saved", "Đã cập nhật"));
                    setTransitionRow(null);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                {t("common.confirm", "Xác nhận")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
