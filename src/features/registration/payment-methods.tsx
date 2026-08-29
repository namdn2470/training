import { useMemo, useState } from "react";
import { Banknote, Copy, CreditCard, Landmark, QrCode, Smartphone, Wallet } from "lucide-react";
import { toast } from "sonner";

import { buildVietQrImageUrl, formatCurrencyVnd, vietQrAccountInfo } from "./format";
import { useEnabledPaymentMethods, type PaymentMethodRecord } from "@/features/admin/use-payment-methods";

/**
 * Payment method codes. Supports standard methods and custom methods.
 */
export type PaymentMethod =
  | "VIETQR"
  | "MOMO"
  | "ZALOPAY"
  | "VNPAY"
  | "VIETTELMONEY"
  | "CARD"
  | "CASH"
  | (string & {});

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  VIETQR: "Chuyển khoản ngân hàng (VietQR)",
  VNPAY: "VNPay QR",
  MOMO: "Ví MoMo",
  ZALOPAY: "Ví ZaloPay",
  VIETTELMONEY: "Viettel Money",
  CARD: "Thẻ quốc tế / ATM",
  CASH: "Tiền mặt tại Phòng Đào tạo",
};

const METHOD_ICON: Record<string, typeof Landmark> = {
  VIETQR: Landmark,
  VNPAY: QrCode,
  MOMO: Smartphone,
  ZALOPAY: Wallet,
  VIETTELMONEY: Smartphone,
  CARD: CreditCard,
  CASH: Banknote,
};

const METHOD_BADGE: Record<string, string> = {
  VIETQR: "bg-primary/10 text-primary",
  VNPAY: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  MOMO: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
  ZALOPAY: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  VIETTELMONEY: "bg-red-500/10 text-red-600 dark:text-red-400",
  CARD: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  CASH: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

function copy(text: string, label: string) {
  void navigator.clipboard
    ?.writeText(text)
    .then(() => toast.success(`Đã sao chép ${label}.`))
    .catch(() => toast.error("Không sao chép được. Vui lòng sao chép thủ công."));
}

/** Controlled radio-card picker for payment methods, dynamically fed from Admin configuration. */
export function PaymentMethodPicker({
  value,
  onChange,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}) {
  const { data: enabledMethods = [] } = useEnabledPaymentMethods();

  const methodsList = useMemo(() => {
    if (enabledMethods.length > 0) {
      return enabledMethods.map((m) => ({
        code: m.code as PaymentMethod,
        name: m.name,
        kind: m.kind,
      }));
    }
    // Fallback to defaults if not yet loaded
    return [
      { code: "VIETQR", name: PAYMENT_METHOD_LABEL.VIETQR, kind: "BANK_QR" },
      { code: "VNPAY", name: PAYMENT_METHOD_LABEL.VNPAY, kind: "BANK_QR" },
      { code: "MOMO", name: PAYMENT_METHOD_LABEL.MOMO, kind: "EWALLET" },
      { code: "ZALOPAY", name: PAYMENT_METHOD_LABEL.ZALOPAY, kind: "EWALLET" },
      { code: "CASH", name: PAYMENT_METHOD_LABEL.CASH, kind: "CASH" },
    ];
  }, [enabledMethods]);

  return (
    <div
      role="radiogroup"
      aria-label="Phương thức thanh toán"
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      {methodsList.map((m) => {
        const Icon = METHOD_ICON[m.code] ?? Landmark;
        const badgeClass = METHOD_BADGE[m.code] ?? "bg-primary/10 text-primary";
        const active = m.code === value;
        return (
          <button
            key={m.code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(m.code)}
            className={`flex min-h-14 flex-col items-start gap-1 rounded-lg border p-2.5 text-left text-xs font-medium transition-colors ${
              active
                ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary"
                : "border-border bg-background text-muted-foreground hover:bg-accent"
            }`}
          >
            <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 ${badgeClass}`}>
              <Icon className="size-3.5" />
            </span>
            <span className="leading-tight">{m.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PaymentMethodPanel({
  amount,
  reference,
  applicationCode,
  defaultMethod,
}: {
  amount: number;
  reference: string;
  applicationCode: string;
  /** Pre-selected method (e.g. chosen on the registration form). */
  defaultMethod?: PaymentMethod;
}) {
  const [method, setMethod] = useState<PaymentMethod>(defaultMethod ?? "VIETQR");
  const { data: enabledMethods = [] } = useEnabledPaymentMethods();

  const currentMethodRecord = useMemo(() => {
    return enabledMethods.find((m) => m.code === method);
  }, [enabledMethods, method]);

  const defaultAccount = vietQrAccountInfo();

  const isOldDummy =
    currentMethodRecord?.account_no === "00987654321" ||
    currentMethodRecord?.account_no === "0000000000" ||
    currentMethodRecord?.account_name === "BENH VIEN DKTW CAN THO" ||
    currentMethodRecord?.bank_name === "Vietcombank" ||
    currentMethodRecord?.bank_name === "Vietcombank (Ngoại thương Việt Nam)";

  const bankName = isOldDummy
    ? "ACB (Ngân hàng TMCP Á Châu)"
    : currentMethodRecord?.bank_name ?? defaultAccount.bank;
  const bankCode = isOldDummy ? "970416" : currentMethodRecord?.bank_code ?? "970416";
  const accountNo = isOldDummy ? "44500077" : currentMethodRecord?.account_no ?? defaultAccount.account;
  const accountName = isOldDummy ? "NGUYEN VAN NAM" : currentMethodRecord?.account_name ?? defaultAccount.name;
  const phone = currentMethodRecord?.phone ?? "0900000000";
  const instructions = currentMethodRecord?.instructions;

  const dynamicVietQrUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(Math.max(Math.round(amount), 0)),
      addInfo: reference,
      accountName: accountName,
    });
    return `https://img.vietqr.io/image/${bankCode}-${accountNo}-compact2.png?${params.toString()}`;
  }, [bankCode, accountNo, amount, reference, accountName]);

  const isBankQr = method === "VIETQR" || method === "VNPAY" || currentMethodRecord?.kind === "BANK_QR";
  const isEWallet =
    method === "MOMO" ||
    method === "ZALOPAY" ||
    method === "VIETTELMONEY" ||
    currentMethodRecord?.kind === "EWALLET";
  const isCard = method === "CARD" || currentMethodRecord?.kind === "CARD";
  const isCash = method === "CASH" || currentMethodRecord?.kind === "CASH";

  return (
    <div className="space-y-3 text-left">
      <h3 className="text-sm font-semibold">Thanh toán học phí — {formatCurrencyVnd(amount)}</h3>

      <PaymentMethodPicker value={method} onChange={setMethod} />

      {isBankQr ? (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <img
            src={dynamicVietQrUrl}
            alt={`Mã VietQR thanh toán học phí cho hồ sơ ${applicationCode}`}
            className="mx-auto w-56 rounded-md border border-border bg-white p-1"
            loading="lazy"
          />
          <dl className="space-y-1 text-sm">
            <Row label="Số tiền" value={formatCurrencyVnd(amount)} />
            <Row label="Ngân hàng" value={bankName} />
            <Row
              label="Số tài khoản"
              value={accountNo}
              onCopy={() => copy(accountNo, "số tài khoản")}
            />
            <Row label="Chủ tài khoản" value={accountName} />
            <Row
              label="Nội dung chuyển khoản"
              value={reference}
              onCopy={() => copy(reference, "nội dung chuyển khoản")}
            />
          </dl>
          <p className="text-xs text-muted-foreground">
            {instructions ??
              "Mở app ngân hàng bất kỳ hoặc ví điện tử, quét mã QR — số tiền và nội dung sẽ được tự động điền sẵn."}
          </p>
        </div>
      ) : null}

      {isEWallet ? (
        <div className="space-y-2 rounded-lg border border-border p-4 text-sm">
          <p>
            {instructions ?? (
              <>
                Mở ứng dụng <strong>{currentMethodRecord?.name ?? PAYMENT_METHOD_LABEL[method] ?? "Ví điện tử"}</strong> →{" "}
                <strong>Chuyển tiền</strong> đến số điện thoại bên dưới, nhập đúng số tiền và nội dung:
              </>
            )}
          </p>
          <dl className="space-y-1">
            <Row
              label="Số điện thoại nhận"
              value={phone}
              onCopy={() => copy(phone, "số điện thoại")}
            />
            <Row label="Tên tài khoản" value={accountName} />
            <Row label="Số tiền" value={formatCurrencyVnd(amount)} />
            <Row
              label="Nội dung"
              value={reference}
              onCopy={() => copy(reference, "nội dung chuyển tiền")}
            />
          </dl>
          <p className="text-xs text-muted-foreground">
            Giao dịch được đối soát tự động theo mã nội dung chuyển tiền.
          </p>
        </div>
      ) : null}

      {isCard ? (
        <div className="space-y-2 rounded-lg border border-border p-4 text-sm">
          <p>
            {instructions ??
              "Thanh toán trực tuyến bảo mật qua thẻ quốc tế (Visa, Mastercard, JCB) hoặc thẻ ATM Napas liên ngân hàng."}
          </p>
          <dl className="space-y-1">
            <Row label="Số tiền" value={formatCurrencyVnd(amount)} />
            <Row label="Mã hồ sơ" value={applicationCode} onCopy={() => copy(applicationCode, "mã hồ sơ")} />
            <Row label="Nội dung" value={reference} onCopy={() => copy(reference, "nội dung")} />
            <Row label="Đơn vị thụ hưởng" value={accountName} />
          </dl>
          <p className="text-xs text-muted-foreground">
            Hệ thống hỗ trợ xác thực bảo mật 3D-Secure 2.0 theo tiêu chuẩn ngân hàng.
          </p>
        </div>
      ) : null}

      {isCash ? (
        <div className="space-y-2 rounded-lg border border-border p-4 text-sm">
          <p>
            {instructions ?? (
              <>
                Nộp tiền mặt trực tiếp tại <strong>Phòng Đào tạo — Bệnh viện Đa khoa TW Cần Thơ</strong>{" "}
                trong giờ hành chính (Thứ 2 – Thứ 6).
              </>
            )}
          </p>
          <dl className="space-y-1">
            <Row label="Số tiền" value={formatCurrencyVnd(amount)} />
            <Row label="Mã hồ sơ" value={applicationCode} onCopy={() => copy(applicationCode, "mã hồ sơ")} />
            <Row label="Nội dung" value={reference} onCopy={() => copy(reference, "nội dung")} />
          </dl>
          <p className="text-xs text-muted-foreground">
            Vui lòng cung cấp mã hồ sơ khi nộp tiền để nhận phiếu thu. Hồ sơ chỉ được duyệt sau khi
            cán bộ đào tạo xác nhận đã nhận tiền.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Row({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1.5 text-right font-medium">
        <span className="break-all">{value}</span>
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            aria-label={`Sao chép ${label}`}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Copy className="size-3.5" />
          </button>
        ) : null}
      </dd>
    </div>
  );
}
