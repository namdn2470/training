import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Printer, X } from "lucide-react";
import type { CertRow } from "@/features/training/use-training";
import { useDefaultCertTemplate } from "@/features/training/use-cert-templates";
import { buildCertPrintStyles, buildCertSheetHtml } from "./certificate-html";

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
  const ref = useRef<HTMLDivElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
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

  const previewHtml = useMemo(() => {
    if (!row) return "";
    return buildCertSheetHtml(row, qrDataUrl, publicUrl, tenantName, tpl.data ?? null);
  }, [row, qrDataUrl, publicUrl, tenantName, tpl.data]);

  const primary = tpl.data?.primary_color || "#0f4c81";

  const doPrint = () => {
    if (!row) return;
    const html = buildCertSheetHtml(row, qrDataUrl, publicUrl, tenantName, tpl.data ?? null);
    const w = window.open("", "_blank", "width=1000,height=800");
    if (!w) return;
    w.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${row.code}</title><style>${buildCertPrintStyles(primary)}</style></head><body>${html}</body></html>`,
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
      <DialogContent className="max-w-5xl p-0 gap-0">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="text-sm font-semibold">Mẫu chứng nhận — {row?.code}</div>
          <div className="flex gap-2">
            <Button size="sm" onClick={doPrint} disabled={!row}>
              <Printer className="size-4 mr-1" /> In / PDF
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>
              <X className="size-4" />
            </Button>
          </div>
        </div>
        <div className="p-4 bg-muted/30 max-h-[75vh] overflow-auto">
          <style>{buildCertPrintStyles(primary)}</style>
          <div ref={ref} dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
