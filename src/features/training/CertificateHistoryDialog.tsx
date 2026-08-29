import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircle2,
  Ban,
  RotateCcw,
  Clock,
  PencilLine,
  User,
  Loader2,
  FileText,
  FileDown,
  X,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import {
  useCertificateHistory,
  type CertHistoryEvent,
  type CertRow,
} from "@/features/training/use-training";

const EVENT_META: Record<
  CertHistoryEvent["event_type"],
  { label: string; color: string; Icon: typeof CheckCircle2 }
> = {
  ISSUED: {
    label: "Cấp chứng nhận",
    color: "bg-success/10 text-success border-success/30",
    Icon: CheckCircle2,
  },
  REVOKED: {
    label: "Thu hồi",
    color: "bg-destructive/10 text-destructive border-destructive/30",
    Icon: Ban,
  },
  RESTORED: {
    label: "Khôi phục",
    color: "bg-primary/10 text-primary border-primary/30",
    Icon: RotateCcw,
  },
  EXPIRED: { label: "Hết hạn", color: "bg-muted text-muted-foreground", Icon: Clock },
  UPDATED: { label: "Cập nhật", color: "bg-secondary text-secondary-foreground", Icon: PencilLine },
};

const STATUS_LABELS: Record<string, string> = {
  ISSUED: "Đã cấp",
  REVOKED: "Đã thu hồi",
  EXPIRED: "Hết hạn",
};
const STATUS_OPTIONS = ["ISSUED", "REVOKED", "EXPIRED"];

export function CertificateHistoryDialog({
  row,
  open,
  onOpenChange,
}: {
  row: CertRow | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const q = useCertificateHistory(row?.id ?? null);
  const events = useMemo(() => q.data ?? [], [q.data]);
  const [eventFilter, setEventFilter] = useState<string>("__all");
  const [fromStatus, setFromStatus] = useState<string>("__all");
  const [toStatus, setToStatus] = useState<string>("__all");

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (eventFilter !== "__all" && e.event_type !== eventFilter) return false;
      if (fromStatus !== "__all" && e.from_status !== fromStatus) return false;
      if (toStatus !== "__all" && e.to_status !== toStatus) return false;
      return true;
    });
  }, [events, eventFilter, fromStatus, toStatus]);

  const activeFilters =
    (eventFilter !== "__all" ? 1 : 0) +
    (fromStatus !== "__all" ? 1 : 0) +
    (toStatus !== "__all" ? 1 : 0);
  const clearFilters = () => {
    setEventFilter("__all");
    setFromStatus("__all");
    setToStatus("__all");
  };

  const buildRows = (source: CertHistoryEvent[]) =>
    source.map((e) => ({
      time: new Date(e.changed_at).toLocaleString("vi-VN"),
      event: EVENT_META[e.event_type]?.label ?? e.event_type,
      transition:
        e.from_status && e.to_status && e.from_status !== e.to_status
          ? `${STATUS_LABELS[e.from_status] ?? e.from_status} → ${STATUS_LABELS[e.to_status] ?? e.to_status}`
          : "",
      reason: e.reason ?? "",
      user: e.changed_by_name ?? "",
    }));

  const exportCSV = (source: CertHistoryEvent[]) => {
    if (!row || source.length === 0) return;
    const header = ["Thời gian", "Sự kiện", "Chuyển trạng thái", "Lý do", "Người thực hiện"];
    const esc = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
    const rows = buildRows(source).map((r) =>
      [r.time, r.event, r.transition, r.reason, r.user].map(esc).join(","),
    );
    const csv = "\uFEFF" + [header.map(esc).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificate-history-${row.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất CSV");
  };

  const exportPDF = (source: CertHistoryEvent[]) => {
    if (!row || source.length === 0) return;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    doc.setFontSize(14);
    doc.text("Lich su chung nhan", 14, 15);
    doc.setFontSize(10);
    doc.text(
      `Ma: ${row.code}  |  Hoc vien: ${row.student_name}  |  Lop: ${row.class_name}`,
      14,
      22,
    );
    autoTable(doc, {
      startY: 28,
      head: [["Thoi gian", "Su kien", "Chuyen trang thai", "Ly do", "Nguoi thuc hien"]],
      body: buildRows(source).map((r) => [r.time, r.event, r.transition, r.reason, r.user]),
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [30, 64, 175] },
    });
    doc.save(`certificate-history-${row.code}.pdf`);
    toast.success("Đã xuất PDF");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Lịch sử chứng nhận</DialogTitle>
          <DialogDescription>
            {row ? (
              <>
                <span className="font-mono">{row.code}</span> — {row.student_name} ·{" "}
                {row.class_name}
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1 min-w-[140px]">
              <span className="text-xs text-muted-foreground">Loại sự kiện</span>
              <Select value={eventFilter} onValueChange={setEventFilter}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Tất cả</SelectItem>
                  {(Object.keys(EVENT_META) as CertHistoryEvent["event_type"][]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {EVENT_META[k].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1 min-w-[140px]">
              <span className="text-xs text-muted-foreground">Từ trạng thái</span>
              <Select value={fromStatus} onValueChange={setFromStatus}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Tất cả</SelectItem>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1 min-w-[140px]">
              <span className="text-xs text-muted-foreground">Sang trạng thái</span>
              <Select value={toStatus} onValueChange={setToStatus}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">Tất cả</SelectItem>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {activeFilters > 0 && (
              <Button size="sm" variant="ghost" className="h-8 px-2 text-xs" onClick={clearFilters}>
                <X className="size-3 mr-1" /> Xóa lọc ({activeFilters})
              </Button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {filteredEvents.length}/{events.length} sự kiện
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => exportCSV(filteredEvents)}
                disabled={filteredEvents.length === 0}
              >
                <FileDown className="size-4 mr-1" /> CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => exportPDF(filteredEvents)}
                disabled={filteredEvents.length === 0}
              >
                <FileText className="size-4 mr-1" /> PDF
              </Button>
            </div>
          </div>
        </div>

        {q.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-8 justify-center">
            <Loader2 className="size-4 animate-spin" /> Đang tải…
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-8">
            {events.length === 0 ? "Chưa có lịch sử" : "Không có sự kiện phù hợp với bộ lọc"}
          </div>
        ) : (
          <ScrollArea className="max-h-[60vh] pr-3">
            <ol className="relative border-l border-border ml-3 space-y-4 py-2">
              {filteredEvents.map((e) => {
                const meta = EVENT_META[e.event_type];
                const Icon = meta.Icon;
                return (
                  <li key={e.id} className="ml-4">
                    <span className="absolute -left-[9px] flex size-4 items-center justify-center rounded-full bg-background border border-border">
                      <Icon className="size-3" />
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={meta.color}>
                        {meta.label}
                      </Badge>
                      {e.from_status && e.to_status && e.from_status !== e.to_status && (
                        <span className="text-xs font-mono text-muted-foreground">
                          {STATUS_LABELS[e.from_status] ?? e.from_status} →{" "}
                          {STATUS_LABELS[e.to_status] ?? e.to_status}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {new Date(e.changed_at).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    {(e.reason || e.changed_by_name) && (
                      <div className="mt-1 text-sm space-y-0.5">
                        {e.reason && (
                          <div>
                            <span className="text-muted-foreground">Lý do:</span> {e.reason}
                          </div>
                        )}
                        {e.changed_by_name && (
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <User className="size-3" /> {e.changed_by_name}
                          </div>
                        )}
                      </div>
                    )}
                    {e.snapshot && Object.keys(e.snapshot).length > 0 && (
                      <details className="mt-1">
                        <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                          Chi tiết
                        </summary>
                        <pre className="mt-1 text-[10px] font-mono bg-muted/40 rounded p-2 overflow-auto max-h-40">
                          {JSON.stringify(e.snapshot, null, 2)}
                        </pre>
                      </details>
                    )}
                  </li>
                );
              })}
            </ol>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
