import type {
  PaymentMethodRecord,
  PaymentMethodRepository,
  UpsertPaymentMethodValues,
} from "@/data/contracts/payment-method-repository";

const now = () => new Date().toISOString();

export const DEFAULT_PAYMENT_METHODS: PaymentMethodRecord[] = [
  {
    id: "pm-vietqr",
    code: "VIETQR",
    name: "Chuyển khoản ngân hàng (VietQR / Napas 247)",
    kind: "BANK_QR",
    enabled: true,
    sort_order: 10,
    bank_code: "970416",
    bank_name: "ACB (Ngân hàng TMCP Á Châu)",
    account_no: "44500077",
    account_name: "NGUYEN VAN NAM",
    phone: null,
    instructions: "Quét mã VietQR bằng app ACB ONE hoặc ứng dụng ngân hàng bất kỳ để tự động điền số tiền và nội dung chuyển khoản.",
    created_at: now(),
    updated_at: now(),
  },
  {
    id: "pm-vnpay",
    code: "VNPAY",
    name: "Cổng thanh toán VNPay QR",
    kind: "BANK_QR",
    enabled: true,
    sort_order: 20,
    bank_code: "VNPAYQR",
    bank_name: "Cổng thanh toán VNPAY (ACB)",
    account_no: "44500077",
    account_name: "NGUYEN VAN NAM",
    phone: "1900555577",
    instructions: "Quét mã VNPay-QR trên ứng dụng ngân hàng di động hoặc ví điện tử VNPAY.",
    created_at: now(),
    updated_at: now(),
  },
  {
    id: "pm-momo",
    code: "MOMO",
    name: "Ví điện tử MoMo",
    kind: "EWALLET",
    enabled: true,
    sort_order: 30,
    bank_code: null,
    bank_name: "Ví MoMo",
    account_no: "44500077",
    account_name: "NGUYEN VAN NAM",
    phone: "0900000000",
    instructions: "Mở ứng dụng MoMo → Chuyển tiền tới số tài khoản ACB / ví MoMo hoặc quét mã QR.",
    created_at: now(),
    updated_at: now(),
  },
  {
    id: "pm-zalopay",
    code: "ZALOPAY",
    name: "Ví điện tử ZaloPay",
    kind: "EWALLET",
    enabled: true,
    sort_order: 40,
    bank_code: null,
    bank_name: "Ví ZaloPay",
    account_no: "44500077",
    account_name: "NGUYEN VAN NAM",
    phone: "0900000000",
    instructions: "Mở app Zalo / ZaloPay → Chuyển tiền tới ví hoặc quét mã thanh toán ZaloPay.",
    created_at: now(),
    updated_at: now(),
  },
  {
    id: "pm-viettelmoney",
    code: "VIETTELMONEY",
    name: "Viettel Money (ViettelPay)",
    kind: "EWALLET",
    enabled: true,
    sort_order: 50,
    bank_code: null,
    bank_name: "Viettel Money",
    account_no: "44500077",
    account_name: "NGUYEN VAN NAM",
    phone: "0900000000",
    instructions: "Thanh toán qua ứng dụng Viettel Money bằng chuyển tiền đến số tài khoản hoặc quét mã QR.",
    created_at: now(),
    updated_at: now(),
  },
  {
    id: "pm-card",
    code: "CARD",
    name: "Thẻ quốc tế & Thẻ nội địa (Visa, Mastercard, JCB, Napas)",
    kind: "CARD",
    enabled: true,
    sort_order: 60,
    bank_code: null,
    bank_name: "Cổng liên minh thẻ ngân hàng",
    account_no: null,
    account_name: "NGUYEN VAN NAM",
    phone: null,
    instructions: "Thanh toán trực tuyến bảo mật 3D-Secure qua thẻ tín dụng/ghi nợ quốc tế hoặc thẻ ATM nội địa.",
    created_at: now(),
    updated_at: now(),
  },
  {
    id: "pm-cash",
    code: "CASH",
    name: "Tiền mặt tại Phòng Đào tạo / Quầy thu",
    kind: "CASH",
    enabled: true,
    sort_order: 70,
    bank_code: null,
    bank_name: null,
    account_no: null,
    account_name: null,
    phone: null,
    instructions: "Nộp tiền mặt trực tiếp tại Phòng Đào tạo — Bệnh viện Đa khoa TW Cần Thơ trong giờ hành chính (Thứ 2 – Thứ 6) để nhận phiếu thu.",
    created_at: now(),
    updated_at: now(),
  },
];

const seedRows: PaymentMethodRecord[] = [...DEFAULT_PAYMENT_METHODS];

export function createMockPaymentMethodRepository(
  seed: PaymentMethodRecord[] = seedRows,
): PaymentMethodRepository {
  const rows: PaymentMethodRecord[] = [...seed];
  const sorted = () =>
    [...rows].sort((a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code));

  return {
    async list() {
      return sorted();
    },
    async listEnabled() {
      return sorted().filter((r) => r.enabled);
    },
    async upsert(input: UpsertPaymentMethodValues) {
      const patch = {
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        kind: input.kind,
        enabled: input.enabled,
        sort_order: input.sort_order ?? 0,
        bank_code: input.bank_code ?? null,
        bank_name: input.bank_name ?? null,
        account_no: input.account_no ?? null,
        account_name: input.account_name ?? null,
        phone: input.phone ?? null,
        instructions: input.instructions ?? null,
        updated_at: now(),
      };
      if (input.id) {
        const idx = rows.findIndex((r) => r.id === input.id);
        if (idx < 0) return null;
        rows[idx] = { ...rows[idx], ...patch };
        return rows[idx];
      }
      const created: PaymentMethodRecord = {
        id: `pm-${rows.length + 1}`,
        created_at: now(),
        ...patch,
      };
      rows.push(created);
      return created;
    },
    async setEnabled(id: string, enabled: boolean) {
      const idx = rows.findIndex((r) => r.id === id);
      if (idx >= 0) rows[idx] = { ...rows[idx], enabled, updated_at: now() };
    },
    async remove(id: string) {
      const idx = rows.findIndex((r) => r.id === id);
      if (idx >= 0) rows.splice(idx, 1);
    },
  };
}
