import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { useTranslation } from "react-i18next";
import {
  BadgeCheck,
  Ban,
  Clock,
  HeartPulse,
  ShieldQuestion,
  Printer,
  Award,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ArrowLeft,
  Copy,
  Check,
  ShieldCheck,
} from "lucide-react";
import { getRepositories } from "@/data/repository-provider";
import type { CertificateVerification } from "@/data/contracts";
import type { CertRow } from "@/features/training/use-training";
import {
  buildCertPrintStyles,
  buildCertSheetHtml,
  generateBulkCertificateWindow,
} from "@/features/training/certificate-html";
import { CertificateTemplateDialog } from "@/features/training/CertificateTemplateDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/certificate/verify/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Xác thực chứng nhận ${params.code} — BVĐK Trung ương Cần Thơ` },
      {
        name: "description",
        content: `Tra cứu và xác thực tính hợp lệ của văn bằng/chứng nhận ${params.code} cấp bởi BVĐK Trung ương Cần Thơ.`,
      },
    ],
  }),
  component: CertificateVerifyPage,
});

function toCertRow(v: CertificateVerification): CertRow {
  return {
    id: v.code,
    code: v.code,
    status: v.status as "ISSUED" | "REVOKED" | "EXPIRED",
    issued_at: v.issuedAt,
    expire_at: v.expireAt,
    verification_hash: v.verificationHash,
    student_name: v.studentName,
    student_code: v.studentCode,
    class_code: v.classCode,
    class_name: v.className,
  };
}

function CertificateVerifyPage() {
  const { t } = useTranslation();
  const { code } = Route.useParams();
  const [scale, setScale] = useState<number>(0.72);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const q = useQuery({
    queryKey: ["cert-verify", code],
    queryFn: async () => {
      const res = await getRepositories().certificateVerification.verifyByCode(code);
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  const record = q.data;
  const now = Date.now();
  const expired = record?.expireAt ? new Date(record.expireAt).getTime() < now : false;
  const revoked = record?.status === "REVOKED";
  const valid = !!record && !revoked && !expired;

  useEffect(() => {
    if (typeof window === "undefined" || !code) return;
    const url = `${window.location.origin}/certificate/verify/${code}`;
    QRCode.toDataURL(url, { width: 480, margin: 2, errorCorrectionLevel: "Q" })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [code]);

  // Tự động tính toán scale vừa màn hình
  useEffect(() => {
    const handleResize = () => {
      const vw = window.innerWidth;
      const targetW = Math.min(vw - 64, 1050);
      const s = Math.min(targetW / 1122.5, 0.82);
      setScale(Math.max(0.38, Number(s.toFixed(2))));
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const certRow = useMemo(() => {
    return record ? toCertRow(record) : null;
  }, [record]);

  const previewHtml = useMemo(() => {
    if (!certRow || !record) return "";
    const publicUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/certificate/verify/${record.code}`
        : "";
    return buildCertSheetHtml(certRow, qrDataUrl, publicUrl, record.tenantName, null);
  }, [certRow, record, qrDataUrl]);

  const handlePrint = () => {
    if (!certRow || !record) return;
    try {
      generateBulkCertificateWindow([certRow], record.tenantName, window.location.origin, null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleCopyHash = () => {
    if (!record?.verificationHash) return;
    navigator.clipboard.writeText(record.verificationHash);
    setCopied(true);
    toast.success("Đã sao chép mã Hash xác thực SHA-256");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 md:py-12">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Header trên cùng */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/certificate/verify"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
          >
            <ArrowLeft className="size-4" /> Tra cứu chứng nhận khác
          </Link>
          <div className="text-xs text-muted-foreground">
            Cổng Thông Tin Đào Tạo — BVĐK Trung Ương Cần Thơ (Mã C01.27)
          </div>
        </div>

        {/* Trạng thái xác thực */}
        {q.isLoading && (
          <div className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">
            Đang xác thực thông tin văn bằng điện tử...
          </div>
        )}

        {!q.isLoading && !record && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center space-y-3">
            <ShieldQuestion className="mx-auto size-12 text-destructive" />
            <div className="text-lg font-bold text-destructive">Không tìm thấy chứng nhận</div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Mã chứng nhận <strong>{code}</strong> không tồn tại trên hệ thống văn bằng điện tử của Bệnh viện hoặc đã bị hủy bỏ.
            </p>
            <Link to="/certificate/verify">
              <Button variant="outline" size="sm" className="mt-2 text-xs">
                Quay lại trang tra cứu
              </Button>
            </Link>
          </div>
        )}

        {record && certRow && (
          <div className="space-y-6">
            {/* Banner trạng thái xác thực */}
            <div
              className={`rounded-2xl border p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                valid
                  ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20"
                  : revoked
                    ? "border-destructive/30 bg-destructive/5"
                    : "border-warning/30 bg-warning/5"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`size-12 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                    valid
                      ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                      : revoked
                        ? "bg-destructive/20 text-destructive"
                        : "bg-warning/20 text-warning"
                  }`}
                >
                  {valid ? (
                    <ShieldCheck className="size-7" />
                  ) : revoked ? (
                    <Ban className="size-7" />
                  ) : (
                    <Clock className="size-7" />
                  )}
                </div>
                <div>
                  <div className="text-base font-bold flex items-center gap-2">
                    {valid
                      ? "CHỨNG NHẬN ĐÀO TẠO HỢP LỆ & CÒN HIỆU LỰC"
                      : revoked
                        ? "CHỨNG NHẬN ĐÃ BỊ THU HỒI / HUỶ BỎ"
                        : "CHỨNG NHẬN ĐÃ HẾT HẠN"}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Học viên: <strong className="text-foreground">{record.studentName}</strong> ({record.studentCode}) · Mã CN: <strong className="text-foreground font-mono">{record.code}</strong>
                  </div>
                </div>
              </div>

              {/* Nút hành động */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyHash}
                  className="h-9 text-xs px-3 gap-1.5"
                  title="Sao chép Hash xác thực"
                >
                  {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                  {copied ? "Đã chép SHA-256" : "Mã Hash"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                  className="h-9 text-xs px-3 gap-1.5"
                >
                  <Maximize2 className="size-3.5" /> Toàn màn hình
                </Button>
                <Button
                  size="sm"
                  onClick={handlePrint}
                  className="h-9 text-xs px-3.5 gap-1.5 bg-blue-600 hover:bg-blue-700 font-bold text-white shadow-xs"
                >
                  <Printer className="size-3.5" /> In / Tải PDF
                </Button>
              </div>
            </div>

            {/* KHUNG HIỂN THỊ PHÔI BẰNG KHEN A4 LANDSCAPE CHUẨN */}
            <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
              {/* Header thanh công cụ của viewer */}
              <div className="px-4 py-3 bg-muted/40 border-b flex items-center justify-between">
                <div className="text-xs font-bold text-foreground flex items-center gap-2">
                  <Award className="size-4 text-primary" /> Mẫu Giấy Chứng Nhận Đào Tạo (Bản Gốc Điện Tử)
                </div>

                {/* Bộ điều khiển thu phóng */}
                <div className="flex items-center bg-background rounded-lg p-0.5 border shadow-2xs">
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
                    onClick={() => setScale((s) => Math.min(1.15, s + 0.05))}
                    className="h-7 w-7 rounded-md"
                    title="Phóng to"
                  >
                    <ZoomIn className="size-3.5" />
                  </Button>
                </div>
              </div>

              {/* Phôi bằng khen thực tế */}
              <div className="p-4 md:p-6 bg-slate-200 dark:bg-slate-950 flex justify-center items-center overflow-auto shadow-inner min-h-[500px]">
                <style>{buildCertPrintStyles("#0d5c91", "#b45309")}</style>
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

              {/* Thông tin tra cứu điện tử chân trang */}
              <div className="p-4 bg-muted/20 border-t grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground block">Đơn vị cấp phát:</span>
                  <span className="font-semibold text-foreground">{record.tenantName || "Bệnh viện Đa khoa Trung ương Cần Thơ"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Khóa / Lớp đào tạo:</span>
                  <span className="font-semibold text-foreground">{record.className}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Ngày cấp văn bằng:</span>
                  <span className="font-semibold text-foreground">{new Date(record.issuedAt).toLocaleDateString("vi-VN")}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Mã hash xác thực SHA-256:</span>
                  <span className="font-mono text-[10.5px] text-muted-foreground truncate block" title={record.verificationHash}>
                    {record.verificationHash}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal xem toàn màn hình */}
        {certRow && (
          <CertificateTemplateDialog
            row={certRow}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            tenantName={record?.tenantName}
          />
        )}
      </div>
    </div>
  );
}
