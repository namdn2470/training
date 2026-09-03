import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Search,
  FileSignature,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  AlertCircle,
  Globe,
  ExternalLink,
  MapPin,
  Sparkles,
} from "lucide-react";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";
import type { ApplicationTracking } from "@/data/contracts/training-registration-repository";
import {
  APPLICATION_STATUS_COLOR,
  APPLICATION_STATUS_LABEL,
  formatCurrencyVnd,
  formatDateVn,
  PAYMENT_STATUS_LABEL,
} from "@/features/registration/format";
import { PaymentMethodPanel } from "@/features/registration/payment-methods";
import { usePortalConfig } from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/dang-ky/tra-cuu")({
  head: () => ({
    meta: [
      { title: "Tra cứu hồ sơ đào tạo — BV Đa khoa Trung ương Cần Thơ" },
      {
        name: "description",
        content:
          "Cổng tra cứu tình trạng hồ sơ đăng ký đào tạo y khoa, hợp đồng đào tạo và đối soát học phí của Bệnh viện Đa khoa Trung ương Cần Thơ.",
      },
      {
        property: "og:title",
        content: "Tra cứu hồ sơ đào tạo — BV Đa khoa Trung ương Cần Thơ",
      },
      {
        property: "og:description",
        content: "Kiểm tra tình trạng duyệt hồ sơ, hợp đồng và thanh toán học phí trực tuyến.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: TrackApplicationPage,
});

function TrackApplicationPage() {
  const config = usePortalConfig();
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [found, setFound] = useState<ApplicationTracking | null>(null);
  const [searched, setSearched] = useState(false);

  const lookup = useMutation({
    mutationFn: async () => {
      const res = await getRepositories().trainingRegistration.trackApplication(
        code.trim(),
        phone.trim(),
      );
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
    onSuccess: (value) => {
      setFound(value);
      setSearched(true);
      toast.success("Đã tìm thấy thông tin hồ sơ đào tạo");
    },
    onError: () => {
      setFound(null);
      setSearched(true);
      toast.error("Không tìm thấy hồ sơ khớp mã và số điện thoại đã nhập.");
    },
  });

  const declare = useMutation({
    mutationFn: async () => {
      const res = await getRepositories().trainingRegistration.declarePayment(
        code.trim(),
        phone.trim(),
        "Học viên xác nhận đã chuyển khoản học phí.",
      );
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã ghi nhận thanh toán. Cán bộ Trung tâm Đào tạo sẽ đối soát.");
      lookup.mutate();
    },
    onError: () => toast.error("Không ghi nhận được thanh toán. Vui lòng thử lại."),
  });

  return (
    <PublicPage>
      <div className="mx-auto w-full max-w-4xl px-4 py-8 space-y-6">
        {/* Navigation quay lại */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/dang-ky"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
          >
            <ArrowLeft className="size-4" /> Danh mục lớp tuyển sinh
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

        {/* Header Quốc hiệu Bệnh viện */}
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
                Cổng tra cứu tiến trình duyệt hồ sơ, hợp đồng đào tạo & biên lai học phí
              </div>
            </div>
          </div>

          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold px-3 py-1 border-emerald-500/30 shrink-0">
            <ShieldCheck className="size-3.5 mr-1" /> Xác thực trực tuyến
          </Badge>
        </div>

        {/* Khung tìm kiếm hồ sơ */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div>
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Search className="size-5 text-primary" /> Tra cứu hồ sơ đăng ký đào tạo
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Nhập <strong>mã hồ sơ</strong> (VD: <code>APP-2026...</code>) và <strong>số điện thoại</strong> đã đăng ký khi nộp hồ sơ.
            </p>
          </div>

          <form
            className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim().length < 3 || phone.trim().length < 8) {
                toast.error("Vui lòng nhập đầy đủ mã hồ sơ và số điện thoại.");
                return;
              }
              lookup.mutate();
            }}
          >
            <Input
              className="h-11 rounded-xl text-xs font-mono font-semibold"
              placeholder="Mã hồ sơ (VD: APP-20260901-1234)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Mã hồ sơ"
            />
            <Input
              className="h-11 rounded-xl text-xs font-medium"
              placeholder="Số điện thoại đã đăng ký"
              inputMode="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-label="Số điện thoại"
            />
            <Button
              type="submit"
              disabled={lookup.isPending}
              className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2 shadow-xs"
            >
              <Search className="size-4" />
              {lookup.isPending ? "Đang tra cứu..." : "Tra cứu"}
            </Button>
          </form>
        </div>

        {/* Không tìm thấy */}
        {searched && !found && !lookup.isPending && (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center space-y-2">
            <AlertCircle className="size-8 text-destructive mx-auto" />
            <div className="font-bold text-sm text-destructive">Không tìm thấy thông tin hồ sơ</div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Không có hồ sơ đào tạo nào khớp với mã <strong>{code}</strong> và số điện thoại <strong>{phone}</strong>. Vui lòng kiểm tra lại thông tin.
            </p>
          </div>
        )}

        {/* KẾT QUẢ TRA CỨU HỒ SƠ */}
        {found && (
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden space-y-0">
            {/* Header Kết Quả */}
            <div className="p-4 bg-muted/30 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="size-6" />
                </div>
                <div>
                  <div className="text-base font-bold text-foreground flex items-center gap-2">
                    {found.fullName}
                    <Badge variant="outline" className={`${APPLICATION_STATUS_COLOR[found.status]} text-xs font-semibold`}>
                      {APPLICATION_STATUS_LABEL[found.status] ?? found.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Mã hồ sơ: <span className="font-mono font-bold text-foreground">{found.code}</span> · Ngày nộp: {formatDateVn(found.createdAt)}
                  </div>
                </div>
              </div>

              <div className="text-right text-xs">
                <span className="text-muted-foreground block">Đơn vị tiếp nhận:</span>
                <span className="font-bold text-foreground">Trung tâm Đào tạo & CĐT (C01.27)</span>
              </div>
            </div>

            {/* Chi tiết Lớp học & Học phí */}
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border bg-muted/10 space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">
                    Thông tin lớp đào tạo
                  </span>
                  <div className="font-bold text-sm text-foreground">{found.className}</div>
                  <div className="text-muted-foreground">
                    Mã lớp: <span className="font-mono font-bold text-foreground">{found.classCode}</span>
                  </div>
                  <div className="text-muted-foreground">
                    Cơ sở đào tạo: <strong className="text-foreground">{found.tenantName || "BV Đa khoa Trung ương Cần Thơ"}</strong>
                  </div>
                </div>

                <div className="p-4 rounded-xl border bg-muted/10 space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">
                    Học phí & Hợp đồng đào tạo
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Học phí toàn khóa:</span>
                    <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      {formatCurrencyVnd(found.feeAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Trạng thái học phí:</span>
                    <Badge variant="outline" className="text-[11px] font-semibold">
                      {PAYMENT_STATUS_LABEL[found.paymentStatus ?? "PENDING"] ?? "Chưa thanh toán"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Hợp đồng đào tạo:</span>
                    <Badge variant="outline" className={found.contractSigned ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}>
                      {found.contractSigned ? "Đã ký điện tử" : "Chưa ký"}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Bảng Thanh Toán VietQR Tự Động (Nếu cần thanh toán) */}
              {found.paymentStatus === "PENDING" && found.feeAmount > 0 && (
                <div className="rounded-xl border border-blue-500/20 bg-blue-50/30 dark:bg-blue-950/20 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <CreditCard className="size-5 text-blue-600" />
                    <h3 className="font-bold text-sm text-foreground">
                      Thanh Toán Học Phí Trực Tuyến Qua Chuyển Khoản VietQR Tự Động
                    </h3>
                  </div>

                  <PaymentMethodPanel
                    amount={found.feeAmount}
                    reference={found.paymentReference ?? found.code}
                    applicationCode={found.code}
                  />

                  <div className="flex justify-end pt-2">
                    <Button
                      size="sm"
                      onClick={() => declare.mutate()}
                      disabled={declare.isPending}
                      className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    >
                      {declare.isPending ? "Đang ghi nhận..." : "Tôi đã chuyển khoản học phí"}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Chân Card */}
            <div className="p-4 bg-muted/20 border-t flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <div>
                Hỗ trợ học viên: <strong>{config.hotline}</strong> · Email: <strong>{config.email}</strong>
              </div>
              <a
                href={config.websiteUrl || "http://bvtwct.vn/"}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-primary hover:underline inline-flex items-center gap-1"
              >
                Website Bệnh viện ĐKTW Cần Thơ <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        )}

        {/* Chân trang liên hệ */}
        <div className="rounded-2xl border bg-card p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="space-y-1">
            <div className="font-bold text-foreground">
              {config.hospitalName} — {config.subTitle}
            </div>
            <div>{config.address}</div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`tel:${config.hotline.split("—")[0].trim()}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
            >
              <Phone className="size-3" /> {config.hotline.split("—")[0].trim()}
            </a>
          </div>
        </div>
      </div>
    </PublicPage>
  );
}
