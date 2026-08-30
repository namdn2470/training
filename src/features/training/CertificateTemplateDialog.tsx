import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Printer, X, ZoomIn, ZoomOut, Maximize2, RotateCcw, Award, Sparkles } from "lucide-react";
import type { CertRow } from "@/features/training/use-training";
import { useDefaultCertTemplate } from "@/features/training/use-cert-templates";
import { buildCertPrintStyles, buildCertSheetHtml } from "./certificate-html";
import { Badge } from "@/components/ui/badge";

export function CertificateTemplateDialog({
  row,
  open,
  onOpenChange,
  tenantName,
  tenantId,
}: {
  row: CertRow | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenantName?: string;
  tenantId?: string | null;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [scale, setScale] = useState<number>(0.68);
  const containerRef = useRef<HTMLDivElement>(null);
  const tpl = useDefaultCertTemplate(tenantId ?? null);

  const publicUrl =
    typeof window !== "undefined" && row
      ? `${window.location.origin}/certificate/verify/${row.code}`
      : "";

  useEffect(() => {
    if (!open || !publicUrl) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(publicUrl, { width: 640, margin: 4, errorCorrectionLevel: "Q" })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [open, publicUrl]);

  // Tự động tính toán scale vừa khít màn hình khi mở dialog
  useEffect(() => {
    if (!open) return;
    const calculateFitScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Sheet A4 landscape: 297mm ≈ 1122.5px, 210mm ≈ 793.7px
      const targetW = Math.min(vw * 0.88, 1100);
      const targetH = vh * 0.72;
      const scaleW = targetW / 1122.5;
      const scaleH = targetH / 793.7;
      const fit = Math.min(scaleW, scaleH, 0.85);
      setScale(Math.max(0.4, Number(fit.toFixed(2))));
    };
    calculateFitScale();
    window.addEventListener("resize", calculateFitScale);
    return () => window.removeEventListener("resize", calculateFitScale);
  }, [open]);

  const previewHtml = useMemo(() => {
    if (!row) return "";
    return buildCertSheetHtml(row, qrDataUrl, publicUrl, tenantName, tpl.data ?? null);
  }, [row, qrDataUrl, publicUrl, tenantName, tpl.data]);

  const primary = tpl.data?.primary_color || "#0d5c91";
  const secondary = tpl.data?.secondary_color || "#b45309";

  const doPrint = () => {
    if (!row) return;
    const html = buildCertSheetHtml(row, qrDataUrl, publicUrl, tenantName, tpl.data ?? null);
    const w = window.open("", "_blank", "width=1000,height=800");
    if (!w) return;
    w.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>Chứng nhận - ${row.code}</title><style>${buildCertPrintStyles(primary, secondary)}</style></head><body>${html}</body></html>`,
    );
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
    }, 250);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        doPrint();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row, qrDataUrl, tpl.data]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[94vw] lg:max-w-6xl xl:max-w-7xl p-0 gap-0 overflow-hidden shadow-2xl rounded-2xl border">
        {/* Header thanh công cụ */}
        <div className="flex flex-wrap items-center justify-between px-4 py-3 border-b bg-card gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
              <Award className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-sm font-bold truncate flex items-center gap-2">
                Mẫu Chứng Nhận: <span className="font-mono text-primary">{row?.code}</span>
              </DialogTitle>
              <div className="text-xs text-muted-foreground truncate">
                Học viên: <strong className="text-foreground">{row?.student_name}</strong> ({row?.student_code}) · Lớp: {row?.class_name}
              </div>
            </div>
          </div>

          {/* Công cụ thu phóng & In ấn */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Bộ nút Zoom */}
            <div className="flex items-center bg-muted/60 rounded-lg p-0.5 border shadow-2xs">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setScale((s) => Math.max(0.35, s - 0.05))}
                className="h-7 w-7 rounded-md"
                title="Thu nhỏ"
              >
                <ZoomOut className="size-3.5" />
              </Button>
              <span className="text-[11px] font-mono font-bold w-12 text-center select-none">
                {Math.round(scale * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setScale((s) => Math.min(1.2, s + 0.05))}
                className="h-7 w-7 rounded-md"
                title="Phóng to"
              >
                <ZoomIn className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const vw = window.innerWidth;
                  const vh = window.innerHeight;
                  const targetW = Math.min(vw * 0.88, 1100);
                  const targetH = vh * 0.72;
                  const scaleW = targetW / 1122.5;
                  const scaleH = targetH / 793.7;
                  setScale(Math.max(0.4, Number(Math.min(scaleW, scaleH, 0.85).toFixed(2))));
                }}
                className="h-7 text-[11px] px-2 gap-1 rounded-md text-muted-foreground hover:text-foreground"
                title="Vừa màn hình bao quát"
              >
                <Maximize2 className="size-3" /> Bao quát
              </Button>
            </div>

            <Button
              size="sm"
              onClick={doPrint}
              disabled={!row}
              className="h-8 text-xs px-3 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs ml-1"
            >
              <Printer className="size-3.5" /> In / Xuất PDF
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 rounded-lg ml-1"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Khung hiển thị mô phỏng toàn màn hình bao quát */}
        <div
          ref={containerRef}
          className="p-4 md:p-6 bg-slate-200 dark:bg-slate-950 flex items-center justify-center overflow-auto shadow-inner"
          style={{ minHeight: "68vh", maxHeight: "80vh" }}
        >
          <style>{buildCertPrintStyles(primary, secondary)}</style>
          <div
            className="transition-transform duration-150 origin-center flex justify-center items-center shadow-2xl rounded-sm"
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "center center",
              width: "297mm",
              height: "210mm",
              flexShrink: 0,
            }}
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
