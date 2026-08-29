import { formatCurrencyVnd } from "@/features/registration/format";

export type EmailProvider = "GMAIL_SMTP" | "CUSTOM_SMTP" | "OFFICE365" | "RESEND";

export type EmailConfig = {
  isEnabled: boolean;
  provider: EmailProvider;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string; // Mật khẩu ứng dụng (App password)
  fromName: string;
  fromEmail: string;
  replyTo: string;
  // Template đăng ký thành công
  regSubject: string;
  regBodyText?: string;
  regBodyHtml: string;
  // Template thanh toán thành công
  paySubject: string;
  payBodyText?: string;
  payBodyHtml: string;
};

export type EmailLog = {
  id: string;
  toEmail: string;
  toName: string;
  subject: string;
  bodyHtml: string;
  applicationCode?: string;
  type: "REGISTRATION_CONFIRM" | "PAYMENT_SUCCESS" | "TEST_EMAIL" | "OTHER";
  status: "SUCCESS" | "FAILED" | "PENDING";
  sentAt: string;
  errorMessage?: string;
};

export const DEFAULT_REG_BODY_TEXT = `Kính gửi Anh/Chị: {{student_name}},

Hệ thống đã tiếp nhận hồ sơ đăng ký tham gia khóa đào tạo y khoa liên tục của Anh/Chị tại Bệnh viện Đa khoa Trung ương Cần Thơ với các thông tin chi tiết như sau:

📌 THÔNG TIN HỒ SƠ ĐĂNG KÝ:
• Mã hồ sơ đăng ký: {{application_code}}
• Khóa / Lớp học: {{class_name}}
• Số điện thoại: {{student_phone}}
• Thời gian đăng ký: {{created_at}}
• Mức học phí: {{tuition_fee}}

🏦 THÔNG TIN CHUYỂN KHOẢN HỌC PHÍ TỰ ĐỘNG:
• Ngân hàng thụ hưởng: {{bank_name}}
• Số tài khoản: {{bank_account}}
• Chủ tài khoản: {{account_name}}
• Số tiền nộp: {{tuition_fee}}
• Nội dung chuyển khoản (Bắt buộc đúng cú pháp): {{payment_content}}

(*) Hệ thống tự động xác nhận ngay sau khi giao dịch chuyển khoản thành công.

Anh/Chị bấm vào liên kết sau để tra cứu hồ sơ và thanh toán bằng VietQR tự động:
{{lookup_url}}

Mọi thắc mắc xin vui lòng liên hệ: Trung tâm Đào tạo & Chỉ đạo tuyến
📍 Địa chỉ: 315 Nguyễn Văn Linh, P. An Khánh, Q. Ninh Kiều, TP. Cần Thơ
📞 Hotline: 0292.3820.071 - Email: daotao.bvdktwct@gmail.com`;

export const DEFAULT_PAY_BODY_TEXT = `Kính gửi Anh/Chị: {{student_name}},

Hệ thống Đào tạo & Chỉ đạo tuyến xin chúc mừng và xác nhận: Hồ sơ của Anh/Chị đã thanh toán đủ học phí và được ghi danh chính thức vào khóa đào tạo!

🎉 THÔNG TIN XÁC NHẬN NHẬP HỌC:
• Mã hồ sơ: {{application_code}}
• Học viên: {{student_name}} - SĐT: {{student_phone}}
• Khóa / Lớp học: {{class_name}} (Mã lớp: {{class_code}})
• Số tiền đã thanh toán: {{tuition_fee}}
• Thời gian xác nhận: {{created_at}}
• Trạng thái: ĐÃ THANH TOÁN & ĐƯỢC XÁC NHẬN NHẬP HỌC

📋 HƯỚNG DẪN CHUẨN BỊ NHẬP HỌC:
• Ban tổ chức lớp học sẽ gửi thông báo chi tiết về thời khóa biểu, giảng đường và danh sách giảng viên trước ngày khai giảng.
• Khi đến nhận lớp, Anh/Chị vui lòng mang theo CCCD và 02 ảnh thẻ 3x4 để làm thẻ học viên.
• Địa điểm học tập: Trung tâm Đào tạo và Chỉ đạo tuyến - BVĐK Trung ương Cần Thơ (315 Nguyễn Văn Linh, P. An Khánh, Q. Ninh Kiều, TP. Cần Thơ).

Xem phiếu biên nhận điện tử trực tuyến:
{{lookup_url}}

Mọi thắc mắc xin vui lòng liên hệ: Trung tâm Đào tạo & Chỉ đạo tuyến
📍 Địa chỉ: 315 Nguyễn Văn Linh, P. An Khánh, Q. Ninh Kiều, TP. Cần Thơ
📞 Hotline: 0292.3820.071 - Email: daotao.bvdktwct@gmail.com`;

export function convertPlainTextToHospitalEmailHtml(
  plainText: string,
  type: "REG" | "PAY",
): string {
  const isPay = type === "PAY";
  const headerBg = isPay ? "#16a34a" : "#0284c7";
  const headerTitle = isPay
    ? "XÁC NHẬN NỘP HỌC PHÍ & THÔNG TIN KHÓA HỌC"
    : "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ";
  const headerSubtitle = isPay
    ? "Trung tâm Đào tạo và Chỉ đạo tuyến - Bệnh viện Đa khoa Trung ương Cần Thơ"
    : "Trung tâm Đào tạo và Chỉ đạo tuyến";
  const buttonText = isPay
    ? "Xem phiếu biên nhận điện tử trực tuyến"
    : "Tra cứu hồ sơ & Thanh toán VietQR";
  const buttonBg = isPay ? "#16a34a" : "#0284c7";

  const lines = plainText.split("\n");
  let bodyHtml = "";
  let inBulletList = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      if (inBulletList) {
        bodyHtml += `</div>\n`;
        inBulletList = false;
      }
      bodyHtml += `<div style="height: 12px;"></div>\n`;
      continue;
    }

    // Check if line is a lookup URL button placeholder
    if (trimmed.includes("{{lookup_url}}") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      if (inBulletList) {
        bodyHtml += `</div>\n`;
        inBulletList = false;
      }
      const url = trimmed.includes("{{lookup_url}}") ? "{{lookup_url}}" : trimmed;
      bodyHtml += `
<div style="text-align: center; margin: 24px 0;">
  <a href="${url}" style="display: inline-block; background-color: ${buttonBg}; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    ${buttonText}
  </a>
</div>\n`;
      continue;
    }

    // Check if line is a section header (e.g. 📌 THÔNG TIN..., 🏦 THÔNG TIN..., 📋 HƯỚNG DẪN...)
    if (
      trimmed.startsWith("📌") ||
      trimmed.startsWith("🏦") ||
      trimmed.startsWith("🎉") ||
      trimmed.startsWith("📋") ||
      trimmed.startsWith("1.") ||
      trimmed.startsWith("2.") ||
      trimmed.startsWith("3.") ||
      (trimmed.toUpperCase() === trimmed && trimmed.length > 5 && !trimmed.includes(":"))
    ) {
      if (inBulletList) {
        bodyHtml += `</div>\n`;
        inBulletList = false;
      }
      const cardBg = trimmed.includes("🏦")
        ? "#eff6ff"
        : trimmed.includes("🎉")
        ? "#f0fdf4"
        : "#f8fafc";
      const cardBorder = trimmed.includes("🏦")
        ? "#bfdbfe"
        : trimmed.includes("🎉")
        ? "#86efac"
        : "#e2e8f0";
      const titleColor = trimmed.includes("🏦")
        ? "#1e40af"
        : trimmed.includes("🎉")
        ? "#15803d"
        : "#0f172a";

      bodyHtml += `
<div style="background-color: ${cardBg}; border: 1px solid ${cardBorder}; border-radius: 6px; padding: 16px; margin: 16px 0;">
  <h3 style="margin: 0 0 10px 0; color: ${titleColor}; font-size: 14px; text-transform: uppercase; font-weight: bold;">
    ${escapeHtml(trimmed)}
  </h3>\n`;
      inBulletList = true;
      continue;
    }

    // Check if line is a bullet item
    if (trimmed.startsWith("•") || trimmed.startsWith("-") || trimmed.startsWith("*")) {
      const itemContent = trimmed.substring(1).trim();
      const formattedItem = formatKeyValLine(itemContent);
      bodyHtml += `  <p style="margin: 5px 0; font-size: 14px; line-height: 1.5;">• ${formattedItem}</p>\n`;
      continue;
    }

    // Regular text paragraph
    if (inBulletList) {
      bodyHtml += `</div>\n`;
      inBulletList = false;
    }

    const formattedPara = formatKeyValLine(trimmed);
    bodyHtml += `<p style="margin: 8px 0; font-size: 14px; line-height: 1.6;">${formattedPara}</p>\n`;
  }

  if (inBulletList) {
    bodyHtml += `</div>\n`;
  }

  return `
<div style="font-family: Arial, Helvetica, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
  <!-- Header -->
  <div style="background-color: ${headerBg}; padding: 22px; text-align: center; color: #ffffff;">
    <h2 style="margin: 0; font-size: 18px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">${headerTitle}</h2>
    <p style="margin: 5px 0 0 0; font-size: 13px; opacity: 0.95;">${headerSubtitle}</p>
  </div>
  
  <!-- Content Body -->
  <div style="padding: 24px; color: #334155; line-height: 1.6;">
    ${bodyHtml}
  </div>

  <!-- Footer -->
  <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 24px; font-size: 12px; color: #64748b; line-height: 1.5;">
    <p style="margin: 0 0 4px 0; font-weight: bold; color: #334155;">Trung tâm Đào tạo và Chỉ đạo tuyến – Bệnh viện Đa khoa Trung ương Cần Thơ</p>
    <p style="margin: 2px 0;">📍 Địa chỉ: 315 Nguyễn Văn Linh, P. An Khánh, Q. Ninh Kiều, TP. Cần Thơ</p>
    <p style="margin: 2px 0;">📞 Hotline: 0292.3820.071 | 📧 Email: daotao.bvdktwct@gmail.com</p>
  </div>
</div>
`.trim();
}

function formatKeyValLine(text: string): string {
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx < 45) {
    const label = text.substring(0, colonIdx);
    const value = text.substring(colonIdx + 1).trim();
    return `<strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}`;
  }
  return escapeHtml(text);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;&lt;/g, "{{")
    .replace(/&gt;&gt;/g, "}}")
    .replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, "{{$1}}");
}

export const DEFAULT_EMAIL_CONFIG: EmailConfig = {
  isEnabled: true,
  provider: "GMAIL_SMTP",
  smtpHost: "smtp.gmail.com",
  smtpPort: 587,
  smtpSecure: true,
  smtpUser: "namnv@unicomhub.com",
  smtpPassword: "sfjh jxag xhsu ijma", // Verified Google Workspace App Password
  fromName: "Trung tâm Đào tạo & CĐT - BVĐK Trung ương Cần Thơ",
  fromEmail: "namnv@unicomhub.com",
  replyTo: "namnv@unicomhub.com",
  regSubject: "[BVĐK Trung ương Cần Thơ] Xác nhận hồ sơ đăng ký & Hướng dẫn đóng học phí - Mã: {{application_code}}",
  regBodyText: DEFAULT_REG_BODY_TEXT,
  regBodyHtml: convertPlainTextToHospitalEmailHtml(DEFAULT_REG_BODY_TEXT, "REG"),
  paySubject: "[BVĐK Trung ương Cần Thơ] Xác nhận thanh toán học phí thành công & Thông tin khóa học - Mã: {{application_code}}",
  payBodyText: DEFAULT_PAY_BODY_TEXT,
  payBodyHtml: convertPlainTextToHospitalEmailHtml(DEFAULT_PAY_BODY_TEXT, "PAY"),
};

const CONFIG_STORAGE_KEY = "hospital_email_config_v1";
const LOGS_STORAGE_KEY = "hospital_email_outbox_logs_v1";

export function getEmailConfig(): EmailConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_EMAIL_CONFIG;
    const parsed = JSON.parse(raw);
    if (
      !parsed.smtpPassword ||
      parsed.smtpPassword.includes("••••") ||
      parsed.smtpPassword.includes("vcuc") ||
      parsed.smtpUser === "daotao.bvdktwct@gmail.com" ||
      parsed.smtpUser === "namnv@uniconhub.com" ||
      parsed.smtpUser === "thichlammau2025@gmail.com" ||
      parsed.smtpUser === "namnc@unicomhub.com"
    ) {
      parsed.smtpPassword = DEFAULT_EMAIL_CONFIG.smtpPassword;
      parsed.smtpUser = DEFAULT_EMAIL_CONFIG.smtpUser;
      parsed.fromEmail = DEFAULT_EMAIL_CONFIG.fromEmail;
      parsed.replyTo = DEFAULT_EMAIL_CONFIG.replyTo;
      parsed.smtpHost = "smtp.gmail.com";
      parsed.smtpPort = 587;
    }

    if (!parsed.regBodyText) {
      parsed.regBodyText = DEFAULT_REG_BODY_TEXT;
    }
    if (!parsed.payBodyText) {
      parsed.payBodyText = DEFAULT_PAY_BODY_TEXT;
    }

    return { ...DEFAULT_EMAIL_CONFIG, ...parsed };
  } catch {
    return DEFAULT_EMAIL_CONFIG;
  }
}

export function saveEmailConfig(config: EmailConfig) {
  const updated = { ...config };
  if (updated.regBodyText) {
    updated.regBodyHtml = convertPlainTextToHospitalEmailHtml(updated.regBodyText, "REG");
  }
  if (updated.payBodyText) {
    updated.payBodyHtml = convertPlainTextToHospitalEmailHtml(updated.payBodyText, "PAY");
  }
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("hospital_email_config_updated"));
}

export function getEmailLogs(): EmailLog[] {
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveEmailLog(log: {
  toEmail: string;
  toName: string;
  subject: string;
  bodyHtml: string;
  applicationCode?: string;
  type: "REGISTRATION_CONFIRM" | "PAYMENT_SUCCESS" | "TEST_EMAIL" | "OTHER";
  status: "SUCCESS" | "FAILED" | "PENDING";
  sentAt?: string;
  errorMessage?: string;
}): EmailLog {
  const newLog: EmailLog = {
    ...log,
    id: `elog-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    sentAt: log.sentAt || new Date().toISOString(),
  };
  try {
    const logs = getEmailLogs();
    logs.unshift(newLog);
    if (logs.length > 200) logs.length = 200;
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    window.dispatchEvent(new Event("hospital_email_logs_updated"));
  } catch (err) {
    console.error("Failed to save email log:", err);
  }
  return newLog;
}

export function clearEmailLogs() {
  localStorage.removeItem(LOGS_STORAGE_KEY);
  window.dispatchEvent(new Event("hospital_email_logs_updated"));
}

export function renderEmailTemplate(template: string, data: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`{{${key}}}`, "g");
    result = result.replace(regex, value ?? "");
  }
  return result;
}

async function performSmtpSend(payload: {
  config: EmailConfig;
  to: string;
  toName: string;
  subject: string;
  html: string;
}): Promise<{ success: boolean; error?: string; isRealSent?: boolean; isPlaceholderAuth?: boolean; messageId?: string }> {
  try {
    const res = await fetch("/api/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { success: false, error: `HTTP ${res.status}: ${res.statusText}` };
    }
    const data = await res.json();
    return {
      success: data.success,
      error: data.error,
      isRealSent: data.success,
      isPlaceholderAuth: data.isPlaceholderAuth,
      messageId: data.messageId,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || "Không thể kết nối máy chủ gửi email" };
  }
}

/**
 * Gửi email xác nhận đăng ký khóa học tự động cho học viên
 */
export async function sendRegistrationEmail(params: {
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  applicationCode: string;
  className: string;
  classCode?: string;
  tuitionFee: number;
  bankName?: string;
  bankAccount?: string;
  accountName?: string;
  paymentContent?: string;
  lookupUrl?: string;
}): Promise<{ success: boolean; error?: string; isRealSent?: boolean; isPlaceholderAuth?: boolean }> {
  const config = getEmailConfig();
  if (!config.isEnabled) {
    return { success: false, error: "Dịch vụ gửi email tự động đang tắt trong cài đặt." };
  }

  const lookupUrl =
    params.lookupUrl ||
    `${typeof window !== "undefined" ? window.location.origin : ""}/dang-ky/tra-cuu?code=${encodeURIComponent(
      params.applicationCode,
    )}`;

  const templateData: Record<string, string> = {
    student_name: params.studentName,
    student_email: params.studentEmail,
    student_phone: params.studentPhone,
    application_code: params.applicationCode,
    class_name: params.className,
    class_code: params.classCode || "CME",
    tuition_fee: formatCurrencyVnd(params.tuitionFee),
    bank_name: params.bankName || "BIDV – Chi nhánh Cần Thơ",
    bank_account: params.bankAccount || "7410504840",
    account_name: params.accountName || "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    payment_content: params.paymentContent || `${params.studentName} ${params.applicationCode}`,
    lookup_url: lookupUrl,
    created_at: new Date().toLocaleDateString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }),
  };

  const subject = renderEmailTemplate(config.regSubject, templateData);
  const rawHtml = config.regBodyText
    ? convertPlainTextToHospitalEmailHtml(config.regBodyText, "REG")
    : config.regBodyHtml;
  const html = renderEmailTemplate(rawHtml, templateData);

  const res = await performSmtpSend({
    config,
    to: params.studentEmail,
    toName: params.studentName,
    subject,
    html,
  });

  saveEmailLog({
    toEmail: params.studentEmail,
    toName: params.studentName,
    subject,
    bodyHtml: html,
    applicationCode: params.applicationCode,
    type: "REGISTRATION_CONFIRM",
    status: res.success ? "SUCCESS" : "FAILED",
    sentAt: new Date().toISOString(),
    errorMessage: res.error,
  });

  return res;
}

/**
 * Gửi email biên nhận thanh toán học phí thành công cho học viên
 */
export async function sendPaymentSuccessEmail(params: {
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  applicationCode: string;
  className: string;
  classCode?: string;
  amount?: number;
  tuitionFee?: number;
  paymentMethod?: string;
  transactionId?: string;
  lookupUrl?: string;
}): Promise<{ success: boolean; error?: string; isRealSent?: boolean; isPlaceholderAuth?: boolean }> {
  const config = getEmailConfig();
  if (!config.isEnabled) {
    return { success: false, error: "Dịch vụ gửi email tự động đang tắt trong cài đặt." };
  }

  const lookupUrl =
    params.lookupUrl ||
    `${typeof window !== "undefined" ? window.location.origin : ""}/dang-ky/tra-cuu?code=${encodeURIComponent(
      params.applicationCode,
    )}`;

  const finalAmount = params.amount ?? params.tuitionFee ?? 0;

  const templateData: Record<string, string> = {
    student_name: params.studentName,
    student_email: params.studentEmail,
    student_phone: params.studentPhone,
    application_code: params.applicationCode,
    class_name: params.className,
    class_code: params.classCode || "CME",
    tuition_fee: formatCurrencyVnd(finalAmount),
    payment_method: params.paymentMethod || "Chuyển khoản QR",
    transaction_id: params.transactionId || `GD-${Date.now().toString().slice(-6)}`,
    lookup_url: lookupUrl,
    created_at: new Date().toLocaleDateString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }),
  };

  const subject = renderEmailTemplate(config.paySubject, templateData);
  const rawHtml = config.payBodyText
    ? convertPlainTextToHospitalEmailHtml(config.payBodyText, "PAY")
    : config.payBodyHtml;
  const html = renderEmailTemplate(rawHtml, templateData);

  const res = await performSmtpSend({
    config,
    to: params.studentEmail,
    toName: params.studentName,
    subject,
    html,
  });

  saveEmailLog({
    toEmail: params.studentEmail,
    toName: params.studentName,
    subject,
    bodyHtml: html,
    applicationCode: params.applicationCode,
    type: "PAYMENT_SUCCESS",
    status: res.success ? "SUCCESS" : "FAILED",
    sentAt: new Date().toISOString(),
    errorMessage: res.error,
  });

  return res;
}

/**
 * Gửi email kiểm tra kết nối SMTP
 */
export async function sendTestEmail(
  targetEmail: string,
  configOverride?: EmailConfig,
): Promise<{ success: boolean; error?: string; isRealSent?: boolean; isPlaceholderAuth?: boolean }> {
  const config = configOverride || getEmailConfig();

  const testData = {
    student_name: "Học Viên Thử Nghiệm",
    student_email: targetEmail,
    student_phone: "0901234567",
    application_code: "APP-TEST-9999",
    class_name: "Lớp Cấp cứu Tim mạch nâng cao (ACLS)",
    class_code: "ACLS-2026",
    tuition_fee: "3.000.000 đ",
    bank_name: "BIDV – Chi nhánh Cần Thơ",
    bank_account: "7410504840",
    account_name: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    payment_content: "Hoc Vien Thu Nghiem APP-TEST-9999",
    lookup_url: `${typeof window !== "undefined" ? window.location.origin : ""}/dang-ky/tra-cuu`,
    created_at: new Date().toLocaleString("vi-VN"),
  };

  const subject = `[KIỂM TRA GỬI EMAIL] Kết nối SMTP Thành Công - ${new Date().toLocaleTimeString("vi-VN")}`;
  const rawHtml = config.regBodyText
    ? convertPlainTextToHospitalEmailHtml(config.regBodyText, "REG")
    : config.regBodyHtml;
  const html = renderEmailTemplate(rawHtml, testData);

  const res = await performSmtpSend({
    config,
    to: targetEmail,
    toName: "Học Viên Test",
    subject,
    html,
  });

  saveEmailLog({
    toEmail: targetEmail,
    toName: "Học Viên Test",
    subject,
    bodyHtml: html,
    applicationCode: "APP-TEST-9999",
    type: "TEST_EMAIL",
    status: res.success ? "SUCCESS" : "FAILED",
    sentAt: new Date().toISOString(),
    errorMessage: res.error,
  });

  return res;
}
