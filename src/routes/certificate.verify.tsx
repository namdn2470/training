import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode";
import {
  BadgeCheck,
  Ban,
  Clock,
  HeartPulse,
  Search,
  ShieldQuestion,
  Printer,
  Award,
  Maximize2,
  ZoomIn,
  ZoomOut,
  ExternalLink,
  Copy,
  Check,
  FileText,
} from "lucide-react";
import { PublicPage } from "@/components/app/PublicHeader";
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

export const Route = createFileRoute("/certificate/verify")({
  head: () => ({
    meta: [
      { title: "Tra cứu chứng nhận đào tạo — Bệnh viện Đa khoa Trung ương Cần Thơ" },
      {
        name: "description",
        content:
          "Cổng tra cứu công khai giấy chứng nhận đào tạo theo mã chứng nhận, họ tên học viên hoặc số CCCD.",
      },
      {
        property: "og:title",
        content: "Tra cứu chứng nhận đào tạo — Bệnh viện Đa khoa Trung ương Cần Thơ",
      },
      {
        property: "og:description",
        content:
          "Cổng tra cứu công khai giấy chứng nhận đào tạo theo mã chứng nhận, họ tên học viên hoặc số CCCD.",
      },
    ],
  }),
  component: CertificateLookupPage,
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

function CertificateLookupPage() {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [selectedCert, setSelectedCert] = useState<CertificateVerification | null>(null);
  const [previewScale, setPreviewScale] = useState<number>(0.68);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const q = useQuery({
    queryKey: ["cert-search", query],
    enabled: query.trim().length >= 2,
    queryFn: async () => {
      const res = await getRepositories().certificateVerification.searchCertificates(
        query.trim(),
      );
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  const results = q.data ?? [];

  // Tự động chọn kết quả đầu tiên khi tìm kiếm ra kết quả
  useEffect(() => {
    if (results.length > 0) {
      setSelectedCert(results[0]);
    } else {
      setSelectedCert(null);
    }
  }, [results]);

  // Tạo QR Code khi chọn chứng nhận
  useEffect(() => {
    if (!selectedCert) {
      setQrDataUrl("");
      return;
    }
    const publicUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/certificate/verify/${selectedCert.code}`
        : "";
    QRCode.toDataURL(publicUrl, { width: 480, margin: 2, errorCorrectionLevel: "Q" })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [selectedCert]);

  // Tính toán scale tự động vừa màn hình
  useEffect(() => {
    const handleResize = () => {
      const vw = window.innerWidth;
      const targetW = Math.min(vw - 64, 1000);
      const s = Math.min(targetW / 1122.5, 0.78);
      setPreviewScale(Math.max(0.38, Number(s.toFixed(2))));
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const selectedCertRow = useMemo(() => {
    return selectedCert ? toCertRow(selectedCert) : null;
  }, [selectedCert]);

  const previewHtml = useMemo(() => {
    if (!selectedCertRow || !selectedCert) return "";
    const publicUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/certificate/verify/${selectedCert.code}`
        : "";
    return buildCertSheetHtml(selectedCertRow, qrDataUrl, publicUrl, selectedCert.tenantName, null);
  }, [selectedCertRow, selectedCert, qrDataUrl]);

  const handlePrint = () => {
    if (!selectedCertRow || !selectedCert) return;
    try {
      generateBulkCertificateWindow([selectedCertRow], selectedCert.tenantName, window.location.origin, null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleCopyLink = () => {
    if (!selectedCert) return;
    const url = `${window.location.origin}/certificate/verify/${selectedCert.code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Đã sao chép liên kết xác thực vào bộ nhớ tạm");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PublicPage>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 space-y-6">
        {/* Header cổng tra cứu */}
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-xs">
            <Award className="size-6" />
          </div>
          <div>
            <div className="text-base font-bold text-foreground">
              Bệnh Viện Đa Khoa Trung Ương Cần Thơ — Cổng Đào Tạo & Chỉ Đạo Tuyến
            </div>
            <div className="text-xs text-muted-foreground">
              Tra cứu & Xác thực Giấy chứng nhận Đào tạo liên tục (CME) & Thực hành KBCB
            </div>
          </div>
        </div>

        {/* Khung tìm kiếm */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div>
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Search className="size-5 text-primary" /> Tra cứu giấy chứng nhận
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Nhập <strong>mã chứng nhận</strong> (VD: <code>CERT-2026...</code>), <strong>họ tên học viên</strong> hoặc{" "}
              <strong>số CCCD/CMND</strong> để kiểm tra tính hợp lệ và xem mẫu chứng nhận gốc.
            </p>
          </div>

          <form
            className="flex flex-col gap-2.5 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="VD: CERT-20260830-347E9D96, Nguyễn Đình Nam, 012345678901"
              className="h-11 flex-1 rounded-xl border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary shadow-2xs font-medium"
              aria-label="Từ khóa tra cứu"
            />
            <Button
              type="submit"
              className="h-11 px-6 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold gap-2 shadow-xs"
            >
              <Search className="size-4" />
              Tra cứu
            </Button>
          </form>

          {/* Trạng thái đang tải / lỗi / không tìm thấy */}
          {q.isLoading && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Đang tra cứu dữ liệu chứng nhận từ hệ thống...
            </div>
          )}
          {q.isError && (
            <div className="py-4 text-center text-sm text-destructive font-medium">
              Có lỗi khi tra cứu. Vui lòng kiểm tra lại kết nối và thử lại.
            </div>
          )}
          {q.isSuccess && results.length === 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
              <ShieldQuestion className="mt-0.5 size-5 text-muted-foreground shrink-0" />
              <div className="text-sm">
                <div className="font-semibold text-foreground">Không tìm thấy chứng nhận phù hợp</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Vui lòng kiểm tra lại chính xác Mã chứng nhận, Họ tên hoặc Số CCCD/CMND đã đăng ký khóa học.
                </div>
              </div>
            </div>
          )}

          {/* Danh sách các chứng nhận tìm thấy (nếu có nhiều hơn 1) */}
          {results.length > 1 && (
            <div className="space-y-2 pt-2 border-t">
              <div className="text-xs font-semibold text-muted-foreground">
                Tìm thấy {results.length} chứng nhận phù hợp (Bấm để xem mẫu phôi gốc):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.map((r) => {
                  const isCurrent = selectedCert?.code === r.code;
                  return (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => setSelectedCert(r)}
                      className={`text-left p-3 rounded-xl border transition-all flex flex-col gap-1 ${
                        isCurrent
                          ? "border-primary bg-primary/5 shadow-xs font-medium"
                          : "border-border bg-background hover:bg-muted/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-sm text-foreground">{r.studentName}</span>
                        <Badge
                          variant="outline"
                          className={
                            r.status === "REVOKED"
                              ? "bg-destructive/10 text-destructive text-[10px]"
                              : "bg-success/10 text-success text-[10px]"
                          }
                        >
                          {r.status === "REVOKED" ? "Đã thu hồi" : "Hiệu lực"}
                        </Badge>
                      </div>
                      <div className="font-mono text-xs text-primary font-semibold truncate">{r.code}</div>
                      <div className="text-xs text-muted-foreground truncate">{r.className}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* KHUNG HIỂN THỊ MẪU CHỨNG NHẬN GỐC (HOÀN THÀNH CHƯƠNG TRÌNH ĐÀO TẠO) */}
        {selectedCert && selectedCertRow && (
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden space-y-0">
            {/* Thanh tiêu đề kết quả chứng nhận */}
            <div className="p-4 bg-muted/40 border-b flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <BadgeCheck className="size-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-foreground flex items-center gap-2">
                    {selectedCert.studentName}
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                      {selectedCert.status === "REVOKED" ? "Đã thu hồi" : "Hợp lệ & Còn hiệu lực"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Mã chứng nhận: <span className="font-mono font-bold text-foreground">{selectedCert.code}</span> · {selectedCert.className}
                  </div>
                </div>
              </div>

              {/* Các nút hành động: In, Phóng to, Sao chép link */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Bộ điều khiển thu phóng */}
                <div className="flex items-center bg-background rounded-lg p-0.5 border shadow-2xs">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setPreviewScale((s) => Math.max(0.35, s - 0.05))}
                    className="h-7 w-7 rounded-md"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="size-3.5" />
                  </Button>
                  <span className="text-[11px] font-mono font-bold w-11 text-center select-none">
                    {Math.round(previewScale * 100)}%
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setPreviewScale((s) => Math.min(1.1, s + 0.05))}
                    className="h-7 w-7 rounded-md"
                    title="Phóng to"
                  >
                    <ZoomIn className="size-3.5" />
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                  className="h-8 text-xs px-2.5 gap-1.5"
                  title="Xem toàn màn hình"
                >
                  <Maximize2 className="size-3.5" /> Toàn màn hình
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  className="h-8 text-xs px-2.5 gap-1.5"
                  title="Sao chép liên kết"
                >
                  {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                  {copied ? "Đã chép" : "Link gốc"}
                </Button>

                <Button
                  size="sm"
                  onClick={handlePrint}
                  className="h-8 text-xs px-3 gap-1.5 bg-blue-600 hover:bg-blue-700 font-bold text-white shadow-xs"
                >
                  <Printer className="size-3.5" /> In / Tải PDF
                </Button>
              </div>
            </div>

            {/* KHUNG HIỂN THỊ PHÔI BẰNG KHEN A4 NGANG THỰC TẾ */}
            <div className="p-4 md:p-6 bg-slate-200 dark:bg-slate-950 flex justify-center items-center overflow-auto shadow-inner min-h-[460px]">
              <style>{buildCertPrintStyles("#0d5c91", "#b45309")}</style>
              <div
                className="transition-transform duration-150 origin-center flex justify-center items-center shadow-2xl rounded-sm"
                style={{
                  transform: `scale(${previewScale})`,
                  transformOrigin: "center center",
                  width: "297mm",
                  height: "210mm",
                  flexShrink: 0,
                }}
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>

            {/* Chân card thông tin chi tiết */}
            <div className="p-4 bg-muted/20 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted-foreground">
              <div>
                Cơ sở đào tạo: <strong>{selectedCert.tenantName || "Bệnh viện Đa khoa Trung ương Cần Thơ (Mã C01.27)"}</strong> · Cấp ngày: <strong>{new Date(selectedCert.issuedAt).toLocaleDateString("vi-VN")}</strong>
              </div>
              <Link
                to="/certificate/verify/$code"
                params={{ code: selectedCert.code }}
                className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
              >
                Mở trang xác thực độc lập <ExternalLink className="size-3" />
              </Link>
            </div>
          </div>
        )}

        {/* Modal xem toàn màn hình */}
        {selectedCertRow && (
          <CertificateTemplateDialog
            row={selectedCertRow}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            tenantName={selectedCert?.tenantName}
          />
        )}

        <div className="mt-4 text-center text-xs">
          <Link to="/auth/login" className="text-muted-foreground hover:text-foreground">
            {t("auth.backToLogin", "Quay lại đăng nhập")}
          </Link>
        </div>
      </div>
    </PublicPage>
  );
}
