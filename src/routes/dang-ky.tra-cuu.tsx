import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Search, FileSignature } from "lucide-react";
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

export const Route = createFileRoute("/dang-ky/tra-cuu")({
  head: () => ({
    meta: [
      { title: "Tra cứu hồ sơ đăng ký — MobiFone" },
      {
        name: "description",
        content:
          "Tra cứu tình trạng hồ sơ đăng ký khóa đào tạo bằng mã hồ sơ và số điện thoại: hợp đồng, thanh toán học phí và kết quả duyệt.",
      },
      { property: "og:title", content: "Tra cứu hồ sơ đăng ký — MobiFone" },
      {
        property: "og:description",
        content: "Kiểm tra tình trạng hồ sơ đăng ký, hợp đồng và thanh toán học phí.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TrackApplicationPage,
});

const inputClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function TrackApplicationPage() {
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
    },
    onError: () => toast.error("Không tra cứu được hồ sơ. Vui lòng thử lại."),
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
      toast.success("Đã ghi nhận. Cán bộ đào tạo sẽ đối soát và xác nhận.");
      lookup.mutate();
    },
    onError: () => toast.error("Không ghi nhận được thanh toán."),
  });

  

  return (
    <PublicPage>
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <Link
          to="/dang-ky"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Danh sách khóa học
        </Link>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-lg font-semibold">Tra cứu hồ sơ đăng ký</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Nhập <strong>mã hồ sơ</strong> (dạng APP-…) và <strong>số điện thoại</strong> đã dùng
            khi đăng ký.
          </p>

          <form
            className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim().length < 4 || phone.trim().length < 8) {
                toast.error("Vui lòng nhập đủ mã hồ sơ và số điện thoại.");
                return;
              }
              lookup.mutate();
            }}
          >
            <input
              className={inputClass}
              placeholder="Mã hồ sơ, VD: APP-20260901-1234"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Mã hồ sơ"
            />
            <input
              className={inputClass}
              placeholder="Số điện thoại"
              inputMode="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-label="Số điện thoại"
            />
            <button
              type="submit"
              disabled={lookup.isPending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              <Search className="size-4" /> Tra cứu
            </button>
          </form>
        </div>

        {searched && !found ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Không tìm thấy hồ sơ khớp mã và số điện thoại đã nhập.
          </p>
        ) : null}

        {found ? (
          <div className="mt-4 space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-muted-foreground">{found.code}</div>
                <h2 className="text-base font-semibold">{found.fullName}</h2>
              </div>
              <span
                className={`rounded-md px-3 py-1 text-xs font-medium ${APPLICATION_STATUS_COLOR[found.status]}`}
              >
                {APPLICATION_STATUS_LABEL[found.status]}
              </span>
            </div>

            <dl className="space-y-1.5 text-sm">
              <Row label="Khóa học" value={`${found.classCode} — ${found.className}`} />
              <Row label="Đơn vị đào tạo" value={found.tenantName} />
              <Row label="Ngày nộp" value={formatDateVn(found.createdAt)} />
              <Row
                label="Học phí"
                value={found.feeAmount > 0 ? formatCurrencyVnd(found.feeAmount) : "Miễn phí"}
              />
              <Row
                label="Hợp đồng đào tạo"
                value={
                  found.contractRequired
                    ? found.contractSigned
                      ? "Đã ký / đã xác nhận"
                      : "Chờ ký hợp đồng"
                    : "Không yêu cầu"
                }
              />
              <Row
                label="Thanh toán"
                value={
                  found.paymentStatus
                    ? `${PAYMENT_STATUS_LABEL[found.paymentStatus]}${found.paidAt ? ` · ${formatDateVn(found.paidAt)}` : ""}`
                    : "Không áp dụng"
                }
              />
              {found.reviewNote ? <Row label="Ghi chú xét duyệt" value={found.reviewNote} /> : null}
            </dl>

            <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Văn bản pháp lý:</span>
              <Link
                to="/dang-ky/hop-dong"
                search={{ code: found.code, phone: phone.trim() }}
                className="inline-flex h-8 items-center justify-center rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 gap-1.5 shadow-sm"
              >
                <FileSignature className="size-3.5" />
                {found.contractSigned ? "Xem / In Hợp Đồng Đã Ký (A4)" : "Ký Hợp Đồng Đào Tạo Ngay"}
              </Link>
            </div>

            {found.paymentStatus === "PENDING" && found.paymentReference ? (
              <div className="space-y-3 rounded-lg border border-border p-4">
                <PaymentMethodPanel
                  amount={found.feeAmount}
                  reference={found.paymentReference}
                  applicationCode={found.code}
                />
                <button
                  onClick={() => declare.mutate()}
                  disabled={declare.isPending}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 shadow-xs"
                >
                  {declare.isPending ? "Đang xác nhận giao dịch…" : "✓ Tôi đã thanh toán (Xác nhận hoàn tất)"}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </PublicPage>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
