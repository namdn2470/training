import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode";
import {
  BadgeCheck,
  Ban,
  Clock,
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
  Globe,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  Sparkles,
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
import { usePortalConfig } from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/certificate/verify")({
  head: () => ({
    meta: [
      { title: "Tra cứu chứng nhận đào tạo y khoa — BV Đa khoa Trung ương Cần Thơ" },
      {
        name: "description",
        content:
          "Cổng tra cứu công khai và xác thực tính hợp lệ của Giấy chứng nhận Đào tạo liên tục (CME) & Thực hành khám chữa bệnh cấp bởi Bệnh viện Đa khoa Trung ương Cần Thơ (Mã cơ sở: C01.27).",
      },
      {
        property: "og:title",
        content: "Tra cứu chứng nhận đào tạo y khoa — BV Đa khoa Trung ương Cần Thơ",
      },
      {
        property: "og:description",
        content:
          "Cổng tra cứu công khai và xác thực tính hợp lệ của Giấy chứng nhận Đào tạo liên tục (CME) & Thực hành khám chữa bệnh cấp bởi Bệnh viện Đa khoa Trung ương Cần Thơ.",
      },
      { property: "og:type", content: "website" },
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
  const config = usePortalConfig();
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
        {/* Header cổng tra cứu với Logo Chuẩn Bệnh Viện */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-card border shadow-xs">
          <div className="flex items-center gap-3.5">
            <HospitalLogo className="size-13 shrink-0 shadow-md" />
            <div>
              <div className="text-xs uppercase font-extrabold tracking-wider text-primary">
                BỘ Y TẾ — BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ
              </div>
              <div className="text-sm sm:text-base font-bold text-foreground">
                TRUNG TÂM ĐÀO TẠO & CHỈ ĐẠO TUYẾN — MÃ CƠ SỞ: C01.27
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Cổng tra cứu & xác thực văn bằng điện tử, Giấy chứng nhận Đào tạo liên tục (CME)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={config.websiteUrl || "http://bvtwct.vn/"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-bold transition-all border border-blue-500/20"
            >
              <Globe className="size-3.5" />
              <span>Website bvtwct.vn</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        {/* Khung tìm kiếm chứng nhận */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div>
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Search className="size-5 text-primary" /> Tra cứu giấy chứng nhận đào tạo
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Nhập <strong>mã chứng nhận</strong> (VD: <code>CERT-20260830-347E9D96</code>), <strong>họ tên học viên</strong> hoặc{" "}
              <strong>số CCCD/CMND</strong> để kiểm tra tính hợp lệ và xem mẫu phôi chứng chỉ gốc.
            </p>
          </div>

          <form
            className="flex flex-col gap-2.5 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(input);
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="VD: CERT-20260830-347E9D96, Nguyễn Đình Nam, 012345678901"
              className="h-11 flex-1 rounded-xl text-xs font-semibold shadow-2xs"
              aria-label="Từ khóa tra cứu"
            />
            <Button
              type="submit"
              className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2 shadow-xs"
            >
              <Search className="size-4" />
              Tra cứu
            </Button>
          </form>

          {/* Trạng thái đang tải / lỗi / không tìm thấy */}
          {q.isLoading && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Đang tra cứu dữ liệu chứng nhận từ hệ thống văn bằng điện tử Bệnh viện...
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
                Cơ sở cấp phát: <strong>{selectedCert.tenantName || "Bệnh viện Đa khoa Trung ương Cần Thơ (Mã C01.27)"}</strong> · Cấp ngày: <strong>{new Date(selectedCert.issuedAt).toLocaleDateString("vi-VN")}</strong>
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
    </PublicPage>
  );
}
