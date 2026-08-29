import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getRepositories } from "@/data/repository-provider";
import { DatePicker } from "@/components/app/DatePicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatBytes, type DocumentRow } from "./use-documents";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

type Field = "issued_date" | "created_at" | "updated_at";

type ColumnKey =
  | "name"
  | "category"
  | "file_type"
  | "current_version"
  | "size_bytes"
  | "issued_date"
  | "created_at"
  | "updated_at";

const ALL_COLUMNS: ColumnKey[] = [
  "name",
  "category",
  "file_type",
  "current_version",
  "size_bytes",
  "issued_date",
  "created_at",
  "updated_at",
];

function toCSV(rows: (string | number | null | undefined)[][]): string {
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

function download(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportDocumentsDialog({ tenantId }: { tenantId: string | null }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<"csv" | "xlsx" | "pdf">("csv");
  const [field, setField] = useState<Field>("issued_date");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [columns, setColumns] = useState<Record<ColumnKey, boolean>>({
    name: true,
    category: true,
    file_type: true,
    current_version: true,
    size_bytes: true,
    issued_date: true,
    created_at: true,
    updated_at: true,
  });

  const fieldLabel = useMemo(
    () => ({
      issued_date: t("form.fields.issued"),
      created_at: t("common.created", { defaultValue: "Ngày tạo" }),
      updated_at: t("common.updated", { defaultValue: "Cập nhật" }),
    }),
    [t],
  );

  const columnLabel = useMemo<Record<ColumnKey, string>>(
    () => ({
      name: t("form.fields.name"),
      category: t("docs.category"),
      file_type: t("docs.fileType"),
      current_version: t("docs.version"),
      size_bytes: t("docs.size"),
      issued_date: t("form.fields.issued"),
      created_at: t("common.created", { defaultValue: "Ngày tạo" }),
      updated_at: t("common.updated", { defaultValue: "Cập nhật" }),
    }),
    [t],
  );

  function cellValue(r: DocumentRow, key: ColumnKey): string | number {
    switch (key) {
      case "name":
        return r.name;
      case "category":
        return r.category;
      case "file_type":
        return r.file_type;
      case "current_version":
        return `v${r.current_version}`;
      case "size_bytes":
        return formatBytes(r.size_bytes);
      case "issued_date":
        return r.issued_date ?? "";
      case "created_at":
        return r.created_at ? new Date(r.created_at).toLocaleString() : "";
      case "updated_at":
        return r.updated_at ? new Date(r.updated_at).toLocaleString() : "";
    }
  }

  const selected = ALL_COLUMNS.filter((k) => columns[k]);
  const allOn = selected.length === ALL_COLUMNS.length;
  const noneOn = selected.length === 0;

  function toggleAll(on: boolean) {
    setColumns(
      ALL_COLUMNS.reduce((acc, k) => ({ ...acc, [k]: on }), {} as Record<ColumnKey, boolean>),
    );
  }

  async function handleExport() {
    if (!tenantId) return;
    if (noneOn) {
      toast.error(t("docs.export.pickColumn", { defaultValue: "Chọn ít nhất một cột" }));
      return;
    }
    setLoading(true);
    try {
      const rows = (await getRepositories().document.exportRows({
        tenantId,
        field,
        from: from || null,
        to: to || null,
      })) as DocumentRow[];
      if (!rows.length) {
        toast.info(t("common.noData", { defaultValue: "Không có dữ liệu" }));
        setLoading(false);
        return;
      }

      const stamp = new Date().toISOString().slice(0, 10);
      const base = `documents_${stamp}`;

      const headers = selected.map((k) => columnLabel[k]);
      const body = rows.map((r) => selected.map((k) => cellValue(r, k)));

      if (format === "csv") {
        const csv = "\uFEFF" + toCSV([headers, ...body]);
        download(`${base}.csv`, new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      } else if (format === "xlsx") {
        const xlsxBody = rows.map((r) =>
          selected.map((k) => {
            if (k === "size_bytes") return r.size_bytes ?? 0;
            if (k === "issued_date") return r.issued_date ?? "";
            if (k === "created_at" || k === "updated_at") {
              return r[k] ? new Date(r[k] as string) : "";
            }
            return cellValue(r, k);
          }),
        );
        const ws = XLSX.utils.aoa_to_sheet([headers, ...xlsxBody]);
        ws["!cols"] = selected.map((k) => ({
          wch: k === "name" ? 40 : k === "category" ? 20 : 16,
        }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Documents");
        const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
        download(
          `${base}.xlsx`,
          new Blob([buf], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          }),
        );
      } else {
        const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
        doc.setFontSize(14);
        doc.text(t("nav.documents"), 40, 40);
        doc.setFontSize(10);
        const range = `${fieldLabel[field]}: ${from || "…"} → ${to || "…"}`;
        doc.text(
          `${range}   ·   ${rows.length} ${t("common.results", { defaultValue: "kết quả" })}`,
          40,
          58,
        );
        const columnStyles: Record<number, { cellWidth: number }> = {};
        const nameIdx = selected.indexOf("name");
        if (nameIdx >= 0) columnStyles[nameIdx] = { cellWidth: 180 };
        autoTable(doc, {
          head: [headers],
          body,
          startY: 72,
          styles: { fontSize: 8, cellPadding: 4, overflow: "linebreak" },
          headStyles: { fillColor: [30, 41, 59] },
          columnStyles,
        });
        doc.save(`${base}.pdf`);
      }

      toast.success(t("common.exported", { defaultValue: "Đã xuất" }));
      setOpen(false);
    } catch (e) {
      toast.error(String((e as Error).message ?? e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" disabled={!tenantId}>
          <Download className="size-4" />
          {t("common.export", { defaultValue: "Xuất" })}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {t("docs.export.title", { defaultValue: "Xuất danh sách tài liệu" })}
          </DialogTitle>
          <DialogDescription>
            {t("docs.export.desc", {
              defaultValue: "Chọn khoảng thời gian, cột và định dạng để tải xuống.",
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("docs.export.field", { defaultValue: "Lọc theo" })}</Label>
            <RadioGroup
              value={field}
              onValueChange={(v) => setField(v as Field)}
              className="flex flex-wrap gap-4"
            >
              {(["issued_date", "created_at", "updated_at"] as Field[]).map((f) => (
                <label key={f} className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value={f} />
                  {fieldLabel[f]}
                </label>
              ))}
            </RadioGroup>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t("common.from", { defaultValue: "Từ" })}</Label>
              <DatePicker value={from} onChange={setFrom} />
            </div>
            <div className="space-y-2">
              <Label>{t("common.to", { defaultValue: "Đến" })}</Label>
              <DatePicker value={to} onChange={setTo} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>
                {t("docs.export.columns", { defaultValue: "Cột xuất" })}{" "}
                <span className="text-muted-foreground font-normal">
                  ({selected.length}/{ALL_COLUMNS.length})
                </span>
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => toggleAll(!allOn)}
              >
                {allOn
                  ? t("common.deselectAll", { defaultValue: "Bỏ chọn tất cả" })
                  : t("common.selectAll", { defaultValue: "Chọn tất cả" })}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
              {ALL_COLUMNS.map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox
                    checked={columns[k]}
                    onCheckedChange={(v) => setColumns((s) => ({ ...s, [k]: v === true }))}
                  />
                  {columnLabel[k]}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("docs.export.format", { defaultValue: "Định dạng" })}</Label>
            <RadioGroup
              value={format}
              onValueChange={(v) => setFormat(v as "csv" | "xlsx" | "pdf")}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            >
              <label
                className={`flex items-center gap-2 rounded-md border p-3 cursor-pointer text-sm ${
                  format === "csv" ? "border-primary bg-primary/5" : ""
                }`}
              >
                <RadioGroupItem value="csv" />
                <FileSpreadsheet className="size-4" /> CSV
              </label>
              <label
                className={`flex items-center gap-2 rounded-md border p-3 cursor-pointer text-sm ${
                  format === "xlsx" ? "border-primary bg-primary/5" : ""
                }`}
              >
                <RadioGroupItem value="xlsx" />
                <FileSpreadsheet className="size-4" /> XLSX
              </label>
              <label
                className={`flex items-center gap-2 rounded-md border p-3 cursor-pointer text-sm ${
                  format === "pdf" ? "border-primary bg-primary/5" : ""
                }`}
              >
                <RadioGroupItem value="pdf" />
                <FileText className="size-4" /> PDF
              </label>
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            {t("common.cancel", { defaultValue: "Huỷ" })}
          </Button>
          <Button onClick={handleExport} disabled={loading || noneOn} className="gap-2">
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {t("common.download", { defaultValue: "Tải xuống" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
