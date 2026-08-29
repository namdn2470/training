import * as XLSX from "xlsx";

export type ExportColumn<T> = {
  header: string;
  value: (row: T) => string | number | null | undefined;
};

function safeTimestamp() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function buildAOA<T>(rows: T[], columns: ExportColumn<T>[]) {
  const header = columns.map((c) => c.header);
  const body = rows.map((r) => columns.map((c) => c.value(r) ?? ""));
  return [header, ...body];
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToCSV<T>(rows: T[], columns: ExportColumn<T>[], filename: string) {
  const aoa = buildAOA(rows, columns);
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `${filename}-${safeTimestamp()}.csv`);
}

export function exportToXLSX<T>(
  rows: T[],
  columns: ExportColumn<T>[],
  filename: string,
  sheetName = "Sheet1",
) {
  const aoa = buildAOA(rows, columns);
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = columns.map((c, i) => {
    const maxLen = Math.max(c.header.length, ...aoa.slice(1).map((r) => String(r[i] ?? "").length));
    return { wch: Math.min(Math.max(maxLen + 2, 8), 40) };
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, `${filename}-${safeTimestamp()}.xlsx`);
}

export function exportToPDF<T>(
  rows: T[],
  columns: ExportColumn<T>[],
  filename: string,
  title = "Báo cáo",
) {
  const esc = (v: unknown) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
    );
  const thead = columns.map((c) => `<th>${esc(c.header)}</th>`).join("");
  const tbody = rows
    .map((r) => `<tr>${columns.map((c) => `<td>${esc(c.value(r) ?? "")}</td>`).join("")}</tr>`)
    .join("");
  const now = new Date().toLocaleString("vi-VN");
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(filename)}</title>
<style>
  @page { size: A4 landscape; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 24px; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  .meta { color: #64748b; font-size: 11px; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
  thead th { background: #f1f5f9; font-weight: 600; }
  tbody tr:nth-child(even) td { background: #fafafa; }
</style></head><body>
<h1>${esc(title)}</h1>
<div class="meta">Xuất lúc: ${esc(now)} · Tổng: ${rows.length} dòng</div>
<table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
<script>window.onload=()=>{setTimeout(()=>window.print(),150);};</script>
</body></html>`;
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
}
