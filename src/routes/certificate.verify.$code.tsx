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
  Globe,
  ExternalLink,
  Phone,
  Building2,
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
import { usePortalConfig } from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/certificate/verify/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Xác thực chứng nhận ${params.code} — BV Đa khoa Trung ương Cần Thơ` },
      {
        name: "description",
        content: `Tra cứu và xác thực tính hợp lệ của văn bằng/chứng nhận ${params.code} cấp bởi Bệnh viện Đa khoa Trung ương Cần Thơ.`,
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
  const config = usePortalConfig();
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

  const handleCopyLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success("Đã sao chép liên kết xác thực vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 py-8 px-4">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header trên cùng & Logo BV ĐKTW Cần Thơ */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border shadow-xs">
          <div className="flex items-center gap-3">
            <HospitalLogo className="size-11 shrink-0" />
            <div>
              <div className="text-xs uppercase font-extrabold text-primary">
                BỘ Y TẾ — BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ
              </div>
              <div className="text-sm font-bold text-foreground">
                TRUNG TÂM ĐÀO TẠO & CHỈ ĐẠO TUYẾN (MÃ C01.27)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/certificate/verify"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
            >
              <ArrowLeft className="size-4" /> Tra cứu chứng nhận khác
            </Link>

            <a
              href={config.websiteUrl || "http://bvtwct.vn/"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
            >
              <Globe className="size-3.5" /> Website bvtwct.vn <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        {/* Trạng thái xác thực */}
        {q.isLoading && (
          <div className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">
            Đang xác thực thông tin văn bằng điện tử từ máy chủ Bệnh viện...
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
                  onClick={handleCopyLink}
                  className="h-9 text-xs gap-1.5"
                >
                  {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                  {copied ? "Đã sao chép" : "Sao chép link"}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                  className="h-9 text-xs gap-1.5"
                >
                  <Maximize2 className="size-3.5" /> Toàn màn hình
                </Button>

                <Button
                  size="sm"
                  onClick={handlePrint}
                  className="h-9 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs"
                >
                  <Printer className="size-3.5" /> In / Tải PDF
                </Button>
              </div>
            </div>

            {/* Khung hiển thị chứng chỉ thực tế */}
            <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden space-y-0">
              {/* Thanh điều khiển thu phóng */}
              <div className="p-3 bg-muted/40 border-b flex items-center justify-between gap-3 text-xs">
                <div className="font-semibold text-foreground flex items-center gap-2">
                  <Award className="size-4 text-primary" /> Bản thể hiện Giấy chứng nhận điện tử
                </div>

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
                  <span className="text-[11px] font-mono font-bold w-11 text-center select-none">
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
                </div>
              </div>

              {/* Viewport Certificate */}
              <div className="p-4 md:p-6 bg-slate-200 dark:bg-slate-950 flex justify-center items-center overflow-auto min-h-[460px] shadow-inner">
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

              {/* Thông tin kỹ thuật xác thực số */}
              <div className="p-4 bg-muted/20 border-t grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[11px]">Khóa học hoàn thành:</span>
                  <strong className="text-foreground">{record.className}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Ngày cấp phát:</span>
                  <strong className="text-foreground">
                    {new Date(record.issuedAt).toLocaleDateString("vi-VN")}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Hạn hiệu lực:</span>
                  <strong className="text-foreground">
                    {record.expireAt
                      ? new Date(record.expireAt).toLocaleDateString("vi-VN")
                      : "Vô thời hạn"}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Chữ ký số băm (SHA-256):</span>
                  <code className="font-mono text-[10px] text-muted-foreground block truncate">
                    {record.verificationHash}
                  </code>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Toàn Màn Hình */}
        {certRow && (
          <CertificateTemplateDialog
            row={certRow}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            tenantName={record?.tenantName}
          />
        )}

        {/* Chân trang liên hệ */}
        <div className="rounded-2xl border bg-card p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="space-y-1">
            <div className="font-bold text-foreground">
              {config.hospitalName} — {config.subTitle}
            </div>
            <div>{config.address}</div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`tel:${config.hotline.split("—")[0].trim()}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
            >
              <Phone className="size-3" /> {config.hotline.split("—")[0].trim()}
            </a>
            <a
              href={config.websiteUrl || "http://bvtwct.vn/"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              <Globe className="size-3" /> bvtwct.vn
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
