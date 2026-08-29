import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Ẩn cột này ở chế độ thẻ (mobile) */
  hideOnCard?: boolean;
};

const ACTION_KEYS = new Set(["actions", "action", "__actions", "hanh-dong", "thao-tac", "menu"]);

function rowKey<T extends Record<string, unknown>>(row: T, i: number) {
  return String(row.code ?? row.id ?? row.name ?? i);
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  empty = "—",
  onRowClick,
  /** Cột dùng làm tiêu đề thẻ trên mobile (mặc định: cột đầu tiên) */
  cardTitleKey,
}: {
  columns: Column<T>[];
  rows: T[];
  empty?: string;
  onRowClick?: (row: T) => void;
  cardTitleKey?: string;
}) {
  const visible = columns.filter((c) => !c.hideOnCard);
  const titleCol = visible.find((c) => c.key === cardTitleKey) ?? visible[0];
  const actionCols = visible.filter((c) => ACTION_KEYS.has(c.key));
  const bodyCols = visible.filter((c) => c !== titleCol && !ACTION_KEYS.has(c.key));

  const handleClick = onRowClick
    ? (row: T) => (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.closest("button, a, input, select, [role='menuitem']")) return;
        onRowClick(row);
      }
    : undefined;

  return (
    <>
      {/* Mobile: chế độ xem dạng thẻ */}
      <div className="md:hidden">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-border px-4 py-8 text-center text-sm text-muted-foreground">
            {empty}
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {rows.map((row, i) => (
              <li key={rowKey(row, i)}>
                <div
                  className={cn(
                    "rounded-xl border border-border bg-card p-3.5 shadow-sm transition-colors",
                    onRowClick && "cursor-pointer active:bg-muted/50",
                  )}
                  onClick={handleClick?.(row)}
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0 text-sm font-semibold break-words">
                      {titleCol?.cell(row)}
                    </div>
                    {actionCols.length > 0 && (
                      <div className="flex shrink-0 items-center gap-1">
                        {actionCols.map((c) => (
                          <span key={c.key}>{c.cell(row)}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  {bodyCols.length > 0 && (
                    <dl className="mt-2.5 grid grid-cols-[minmax(6.5rem,auto)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
                      {bodyCols.map((c) => (
                        <div key={c.key} className="contents">
                          <dt className="text-xs text-muted-foreground pt-0.5">{c.header}</dt>
                          <dd className="min-w-0 break-words">{c.cell(row)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Tablet/Desktop: bảng */}
      <div className="hidden md:block overflow-x-auto overscroll-x-contain rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn("text-left font-medium px-4 py-2.5 whitespace-nowrap", c.className)}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  {empty}
                </td>
              </tr>
            )}
            {rows.map((row, i) => (
              <tr
                key={rowKey(row, i)}
                className={cn(
                  "border-t border-border hover:bg-muted/30 transition-colors",
                  onRowClick && "cursor-pointer",
                )}
                onClick={handleClick?.(row)}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3 align-middle", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
