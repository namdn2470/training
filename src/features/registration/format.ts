import type {
  ApplicantType,
  ApplicationStatus,
  PaymentStatus,
} from "@/data/contracts/training-registration-repository";

export function formatCurrencyVnd(value: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export function formatDateVn(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN");
}

export const APPLICANT_TYPE_LABEL: Record<ApplicantType, string> = {
  STAFF_FEE: "Cán bộ y tế (có thu phí)",
  FINAL_YEAR_STUDENT: "Sinh viên năm cuối",
  INTERN: "Bác sĩ / KTV thực tập",
  OTHER: "Đối tượng khác",
};

export const APPLICANT_TYPE_SHORT: Record<ApplicantType, string> = {
  STAFF_FEE: "Cán bộ y tế",
  FINAL_YEAR_STUDENT: "SV năm cuối",
  INTERN: "Bác sĩ/KTV thực tập",
  OTHER: "Đối tượng khác",
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  SUBMITTED: "Đã nộp hồ sơ",
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  APPROVED: "Đã duyệt / đã ghi danh",
  REJECTED: "Từ chối",
  CANCELLED: "Đã hủy",
};

export const APPLICATION_STATUS_COLOR: Record<ApplicationStatus, string> = {
  SUBMITTED: "bg-muted text-muted-foreground",
  PENDING_PAYMENT: "bg-warning/10 text-warning",
  PAID: "bg-primary/10 text-primary",
  APPROVED: "bg-success/10 text-success",
  REJECTED: "bg-destructive/10 text-destructive",
  CANCELLED: "bg-muted text-muted-foreground",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thất bại",
  REFUNDED: "Đã hoàn tiền",
  CANCELLED: "Đã hủy",
};

/** VietQR quick-transfer image for the tuition payment step. */
export function buildVietQrImageUrl(amount: number, reference: string): string {
  const env = import.meta.env as Record<string, string | undefined>;
  const bank = env.VITE_VIETQR_BANK_ID ?? "970416";
  const account = env.VITE_VIETQR_ACCOUNT_NO ?? "44500077";
  const name = env.VITE_VIETQR_ACCOUNT_NAME ?? "NGUYEN VAN NAM";
  const params = new URLSearchParams({
    amount: String(Math.max(Math.round(amount), 0)),
    addInfo: reference,
    accountName: name,
  });
  return `https://img.vietqr.io/image/${bank}-${account}-compact2.png?${params.toString()}`;
}

export function vietQrAccountInfo(): { bank: string; account: string; name: string } {
  const env = import.meta.env as Record<string, string | undefined>;
  return {
    bank: env.VITE_VIETQR_BANK_NAME ?? "ACB (Ngân hàng TMCP Á Châu)",
    account: env.VITE_VIETQR_ACCOUNT_NO ?? "44500077",
    name: env.VITE_VIETQR_ACCOUNT_NAME ?? "NGUYEN VAN NAM",
  };
}

/** Standard intake checklist — documents an applicant may still owe. */
export const MISSING_DOCUMENT_OPTIONS: string[] = [
  "Bản sao CCCD/CMND",
  "Ảnh 3x4",
  "Bằng cấp/chứng chỉ chuyên môn",
  "Giấy giới thiệu của đơn vị",
  "Sơ yếu lý lịch",
  "Giấy khám sức khỏe",
  "Hợp đồng đào tạo đã ký",
  "Chứng từ nộp học phí",
];
