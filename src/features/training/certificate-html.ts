import QRCode from "qrcode";
import type { CertRow } from "@/features/training/use-training";
import type { CertTemplate } from "@/features/training/use-cert-templates";
import { DEFAULT_CERT_TEMPLATE } from "@/features/training/use-cert-templates";

export type CertTemplateLike = Partial<CertTemplate>;

export function resolveTemplate(
  tpl: CertTemplateLike | null | undefined,
): Required<CertTemplateLike> {
  return {
    id: tpl?.id ?? "",
    tenant_id: tpl?.tenant_id ?? "",
    created_at: tpl?.created_at ?? "",
    updated_at: tpl?.updated_at ?? "",
    name: tpl?.name || DEFAULT_CERT_TEMPLATE.name,
    is_default: tpl?.is_default ?? DEFAULT_CERT_TEMPLATE.is_default,
    logo_url: tpl?.logo_url ?? null,
    header_title: tpl?.header_title || DEFAULT_CERT_TEMPLATE.header_title,
    subtitle: tpl?.subtitle || DEFAULT_CERT_TEMPLATE.subtitle,
    intro_text: tpl?.intro_text || DEFAULT_CERT_TEMPLATE.intro_text,
    body_text: tpl?.body_text || DEFAULT_CERT_TEMPLATE.body_text,
    footer_note: tpl?.footer_note ?? DEFAULT_CERT_TEMPLATE.footer_note,
    issuer_name: tpl?.issuer_name ?? DEFAULT_CERT_TEMPLATE.issuer_name,
    issuer_title: tpl?.issuer_title ?? DEFAULT_CERT_TEMPLATE.issuer_title,
    signer_name: tpl?.signer_name ?? DEFAULT_CERT_TEMPLATE.signer_name,
    signer_title: tpl?.signer_title || DEFAULT_CERT_TEMPLATE.signer_title || "GIÁM ĐỐC BỆNH VIỆN",
    signer_location: tpl?.signer_location ?? DEFAULT_CERT_TEMPLATE.signer_location ?? "Cần Thơ",
    primary_color: tpl?.primary_color || DEFAULT_CERT_TEMPLATE.primary_color,

    agency_name: tpl?.agency_name ?? DEFAULT_CERT_TEMPLATE.agency_name ?? "BỘ Y TẾ",
    hospital_name: tpl?.hospital_name ?? tpl?.issuer_name ?? DEFAULT_CERT_TEMPLATE.hospital_name ?? "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    center_name: tpl?.center_name ?? tpl?.issuer_title ?? DEFAULT_CERT_TEMPLATE.center_name ?? "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    facility_code: tpl?.facility_code ?? DEFAULT_CERT_TEMPLATE.facility_code ?? "Mã cơ sở đào tạo liên tục: C01.27",
    national_title: tpl?.national_title ?? DEFAULT_CERT_TEMPLATE.national_title ?? "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    national_motto: tpl?.national_motto ?? DEFAULT_CERT_TEMPLATE.national_motto ?? "Độc lập – Tự do – Hạnh phúc",
    show_national_header: tpl?.show_national_header ?? DEFAULT_CERT_TEMPLATE.show_national_header ?? true,
    student_info_format: tpl?.student_info_format ?? DEFAULT_CERT_TEMPLATE.student_info_format ?? "Mã học viên: {{student_code}} · Đơn vị công tác: Ngành Y tế / Tự do",
    course_detail_format: tpl?.course_detail_format ?? DEFAULT_CERT_TEMPLATE.course_detail_format ?? "Mã lớp: {{class_code}} · Thời lượng: 120 tiết (24 tín chỉ CME) · Xếp loại: GIỎI",
    second_signer_enabled: tpl?.second_signer_enabled ?? DEFAULT_CERT_TEMPLATE.second_signer_enabled ?? true,
    second_signer_title: tpl?.second_signer_title ?? DEFAULT_CERT_TEMPLATE.second_signer_title ?? "TRƯỞNG TRUNG TÂM ĐÀO TẠO & CĐT",
    second_signer_name: tpl?.second_signer_name ?? DEFAULT_CERT_TEMPLATE.second_signer_name ?? "BS.CKII. HUỲNH VĂN DŨNG",
    show_red_seal: tpl?.show_red_seal ?? DEFAULT_CERT_TEMPLATE.show_red_seal ?? true,
    seal_text: tpl?.seal_text ?? DEFAULT_CERT_TEMPLATE.seal_text ?? "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    show_qr_code: tpl?.show_qr_code ?? DEFAULT_CERT_TEMPLATE.show_qr_code ?? true,
    qr_note: tpl?.qr_note ?? DEFAULT_CERT_TEMPLATE.qr_note ?? "Quét mã QR để xác thực văn bằng gốc",
    cert_number_prefix: tpl?.cert_number_prefix ?? DEFAULT_CERT_TEMPLATE.cert_number_prefix ?? "BVCT-CME-{{year}}",
    log_book_prefix: tpl?.log_book_prefix ?? DEFAULT_CERT_TEMPLATE.log_book_prefix ?? "C01.27/{{year}}/CN-{{number}}",
    secondary_color: tpl?.secondary_color ?? DEFAULT_CERT_TEMPLATE.secondary_color ?? "#b45309",
    border_style: tpl?.border_style ?? DEFAULT_CERT_TEMPLATE.border_style ?? "DOUBLE_GOLD",
    bg_pattern: tpl?.bg_pattern ?? DEFAULT_CERT_TEMPLATE.bg_pattern ?? "GUILLOCHE",
  };
}

export function buildCertPrintStyles(primary: string, secondary = "#b45309"): string {
  return `
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Times New Roman', 'Liberation Serif', Times, Georgia, serif;
      color: #1e293b;
      background: #e2e8f0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .sheet {
      width: 297mm;
      height: 210mm;
      padding: 10mm;
      position: relative;
      background: #ffffff;
      background-image: 
        radial-gradient(circle at 50% 50%, rgba(13, 92, 145, 0.03) 0%, rgba(255, 255, 255, 1) 70%),
        repeating-linear-gradient(45deg, rgba(217, 119, 6, 0.015) 0, rgba(217, 119, 6, 0.015) 1px, transparent 0, transparent 8px);
      page-break-after: always;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      margin: 0 auto;
      overflow: hidden;
    }
    .sheet:last-child { page-break-after: auto; }

    /* KHUNG VIỀN HOA VĂN BẰNG KHEN KÉP SANG TRỌNG */
    .outer-border {
      width: 100%;
      height: 100%;
      border: 4px solid ${primary};
      padding: 3.5mm;
      position: relative;
      background: #ffffff;
    }
    .inner-border {
      width: 100%;
      height: 100%;
      border: 1.5px solid ${secondary};
      padding: 5mm 9mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      background: #fafaf9;
    }

    /* HOA VĂN 4 GÓC */
    .corner {
      position: absolute;
      width: 22mm;
      height: 22mm;
      pointer-events: none;
      z-index: 10;
    }
    .corner-tl { top: -2px; left: -2px; border-top: 3.5px solid ${secondary}; border-left: 3.5px solid ${secondary}; }
    .corner-tr { top: -2px; right: -2px; border-top: 3.5px solid ${secondary}; border-right: 3.5px solid ${secondary}; }
    .corner-bl { bottom: -2px; left: -2px; border-bottom: 3.5px solid ${secondary}; border-left: 3.5px solid ${secondary}; }
    .corner-br { bottom: -2px; right: -2px; border-bottom: 3.5px solid ${secondary}; border-right: 3.5px solid ${secondary}; }

    /* BỐ CỤC 2 CỘT HEADER CHUẨN VĂN BẢN Y TẾ */
    .cert-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      width: 100%;
      padding-bottom: 2mm;
    }
    .header-left {
      text-align: center;
      width: 48%;
    }
    .header-left .agency-name {
      font-size: 10.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #334155;
      letter-spacing: 0.5px;
    }
    .header-left .hospital-name {
      font-size: 11.5pt;
      font-weight: 800;
      text-transform: uppercase;
      color: ${primary};
      margin: 0.5mm 0;
      letter-spacing: 0.5px;
    }
    .header-left .center-name {
      font-size: 9.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #0f172a;
    }
    .header-left .facility-code {
      font-size: 8.5pt;
      color: #64748b;
      margin-top: 0.5mm;
      font-style: italic;
    }
    .header-left .line-divider {
      width: 35mm;
      height: 1px;
      background-color: ${primary};
      margin: 1.5mm auto 0 auto;
    }

    .header-right {
      text-align: center;
      width: 48%;
    }
    .header-right .nation-title {
      font-size: 10.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #0f172a;
      letter-spacing: 0.5px;
    }
    .header-right .nation-motto {
      font-size: 10.5pt;
      font-weight: 700;
      color: #0f172a;
      margin-top: 0.5mm;
    }
    .header-right .line-divider {
      width: 45mm;
      height: 1px;
      background-color: #0f172a;
      margin: 1.5mm auto 0 auto;
    }

    /* TIÊU ĐỀ CHỨNG NHẬN TRANG TRỌNG */
    .title-box {
      text-align: center;
      margin: 1mm 0;
    }
    .cert-main-title {
      font-size: 28pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 3px;
      color: ${primary};
      margin: 0;
      text-shadow: 1px 1px 0px rgba(0,0,0,0.08);
      font-family: 'Times New Roman', Georgia, serif;
    }
    .cert-sub-title {
      font-size: 13pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: ${secondary};
      margin: 1mm 0 0 0;
    }

    /* NỘI DUNG CHỨNG NHẬN */
    .cert-body {
      text-align: center;
      margin: 1.5mm 0;
      line-height: 1.45;
    }
    .cert-intro {
      font-size: 11.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #1e293b;
      letter-spacing: 0.5px;
      margin-bottom: 1.5mm;
    }
    .student-name-box {
      margin: 1.5mm 0 1mm 0;
    }
    .student-name {
      font-size: 24pt;
      font-weight: 800;
      text-transform: uppercase;
      color: ${primary};
      font-family: 'Times New Roman', Georgia, serif;
      letter-spacing: 1px;
      display: inline-block;
      border-bottom: 1.5px solid ${secondary};
      padding: 0 10mm 0.5mm 10mm;
    }
    .student-info-row {
      font-size: 10pt;
      color: #475569;
      margin-top: 1mm;
      font-style: italic;
    }
    .cert-lead {
      font-size: 11.5pt;
      color: #1e293b;
      margin: 2mm 0 1mm 0;
    }
    .course-title {
      font-size: 16pt;
      font-weight: 800;
      text-transform: uppercase;
      color: #0f172a;
      letter-spacing: 0.5px;
      margin: 1.5mm 0;
      padding: 0 8mm;
      line-height: 1.3;
    }
    .course-details {
      font-size: 10.5pt;
      color: #334155;
      margin-top: 1mm;
    }
    .cert-footnote {
      font-size: 9pt;
      color: #64748b;
      font-style: italic;
      margin-top: 1.5mm;
      max-width: 230mm;
      margin-left: auto;
      margin-right: auto;
      line-height: 1.3;
    }

    /* PHẦN KÝ TÊN, ĐÓNG DẤU & MÃ QR */
    .cert-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      width: 100%;
      margin-top: 1.5mm;
      padding-top: 1.5mm;
    }
    .footer-col-left {
      width: 28%;
      text-align: left;
      font-size: 8.5pt;
      color: #475569;
      line-height: 1.4;
    }
    .footer-col-left .meta-code {
      font-family: ui-monospace, 'Courier New', monospace;
      font-weight: 700;
      color: #0f172a;
    }
    .footer-col-left .meta-hash {
      font-family: ui-monospace, 'Courier New', monospace;
      font-size: 7pt;
      color: #94a3b8;
      word-break: break-all;
      margin-top: 0.5mm;
    }
    .footer-col-center {
      width: 32%;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .second-signer-box {
      text-align: center;
      margin-bottom: 2mm;
    }
    .second-signer-title {
      font-size: 9.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #0f172a;
    }
    .second-signer-name {
      font-size: 10pt;
      font-weight: 700;
      color: #0f172a;
      margin-top: 10mm;
      text-transform: uppercase;
    }
    .qr-container {
      padding: 1mm;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 1.5mm;
      display: inline-block;
    }
    .qr-container img {
      width: 22mm;
      height: 22mm;
      display: block;
    }
    .qr-caption {
      font-size: 7pt;
      color: #64748b;
      margin-top: 0.5mm;
      font-style: italic;
    }
    .footer-col-right {
      width: 32%;
      text-align: center;
      position: relative;
    }
    .signer-date {
      font-size: 10pt;
      font-style: italic;
      color: #334155;
      margin-bottom: 0.5mm;
    }
    .signer-title {
      font-size: 10.5pt;
      font-weight: 800;
      text-transform: uppercase;
      color: #0f172a;
      letter-spacing: 0.5px;
    }
    .signer-space {
      height: 15mm;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .red-seal-mock {
      position: absolute;
      width: 24mm;
      height: 24mm;
      border: 2px dashed #dc2626;
      border-radius: 50%;
      color: #dc2626;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 6pt;
      font-weight: bold;
      text-transform: uppercase;
      opacity: 0.75;
      transform: rotate(-8deg);
      left: 10%;
      pointer-events: none;
      line-height: 1.1;
      text-align: center;
      padding: 1mm;
    }
    .signer-name {
      font-size: 11pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  `;
}

export function buildCertSheetHtml(
  row: CertRow,
  qrDataUrl: string,
  publicUrl: string,
  tenantName: string | undefined,
  tpl: CertTemplateLike | null | undefined,
): string {
  const t = resolveTemplate(tpl);
  const issued = new Date(row.issued_at).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const expire = row.expire_at
    ? new Date(row.expire_at).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";

  const signerName = t.signer_name || tenantName || "BS.CKII. NGUYỄN TRI THỨC";
  const location = t.signer_location || "Cần Thơ";
  const nowDay = new Date(row.issued_at).getDate().toString().padStart(2, "0");
  const nowMonth = (new Date(row.issued_at).getMonth() + 1).toString().padStart(2, "0");
  const nowYear = new Date(row.issued_at).getFullYear();
  const rawNum = row.student_code.replace(/[^0-9]/g, "").padStart(4, "0") || "0886";

  // Replace variables in format strings
  const studentInfo = (t.student_info_format || "Mã học viên: {{student_code}} · Đơn vị công tác: Ngành Y tế / Tự do")
    .replace(/{{student_code}}/g, row.student_code)
    .replace(/{{student_name}}/g, row.student_name)
    .replace(/{{workplace}}/g, "Ngành Y tế / Tự do");

  const courseDetails = (t.course_detail_format || "Mã lớp: {{class_code}} · Thời lượng: 120 tiết (24 tín chỉ CME) · Xếp loại: GIỎI")
    .replace(/{{class_code}}/g, row.class_code)
    .replace(/{{class_name}}/g, row.class_name)
    .replace(/{{duration}}/g, "120 tiết")
    .replace(/{{credits}}/g, "24")
    .replace(/{{grade}}/g, "GIỎI");

  const logBookNum = (t.log_book_prefix || "C01.27/{{year}}/CN-{{number}}")
    .replace(/{{year}}/g, String(nowYear))
    .replace(/{{number}}/g, rawNum);

  const certNum = (t.cert_number_prefix || "BVCT-CME-{{year}}")
    .replace(/{{year}}/g, String(nowYear))
    .replace(/{{number}}/g, rawNum)
    .concat(`-${rawNum}`);

  return `
<section class="sheet">
  <div class="outer-border">
    <!-- 4 Góc hoa văn viền vàng -->
    <div class="corner corner-tl"></div>
    <div class="corner corner-tr"></div>
    <div class="corner corner-bl"></div>
    <div class="corner corner-br"></div>

    <div class="inner-border">
      <!-- HEADER 2 CỘT QUỐC GIA & BỆNH VIỆN -->
      <div class="cert-header">
        <div class="header-left">
          ${t.logo_url ? `<img src="${escapeAttr(String(t.logo_url))}" style="max-height:14mm;max-width:35mm;margin-bottom:1mm;" alt="logo"/>` : ""}
          <div class="agency-name">${escapeHtml(t.agency_name)}</div>
          <div class="hospital-name">${escapeHtml(t.hospital_name)}</div>
          <div class="center-name">${escapeHtml(t.center_name)}</div>
          ${t.facility_code ? `<div class="facility-code">${escapeHtml(t.facility_code)}</div>` : ""}
          <div class="line-divider"></div>
        </div>

        ${
          t.show_national_header
            ? `<div class="header-right">
          <div class="nation-title">${escapeHtml(t.national_title)}</div>
          <div class="nation-motto">${escapeHtml(t.national_motto)}</div>
          <div class="line-divider"></div>
        </div>`
            : `<div class="header-right" style="visibility:hidden;"></div>`
        }
      </div>

      <!-- TIÊU ĐỀ CHÍNH -->
      <div class="title-box">
        <h1 class="cert-main-title">${escapeHtml(t.header_title)}</h1>
        <h2 class="cert-sub-title">${escapeHtml(t.subtitle)}</h2>
      </div>

      <!-- NỘI DUNG CHỨNG NHẬN -->
      <div class="cert-body">
        <div class="cert-intro">${escapeHtml(t.intro_text)}:</div>
        
        <div class="student-name-box">
          <span class="student-name">${escapeHtml(row.student_name)}</span>
        </div>

        <div class="student-info-row">${escapeHtml(studentInfo)}</div>

        <div class="cert-lead">${escapeHtml(t.body_text)}</div>

        <div class="course-title">${escapeHtml(row.class_name)}</div>

        <div class="course-details">${escapeHtml(courseDetails)}</div>

        ${
          t.footer_note
            ? `<div class="cert-footnote">${escapeHtml(t.footer_note)}</div>`
            : ""
        }
      </div>

      <!-- CHÂN TRANG: MÃ SỐ, QR CODE & CHỮ KÝ ĐÓNG DẤU ĐỎ -->
      <div class="cert-footer">
        <!-- Cột trái: Mã chứng nhận & Số vào sổ -->
        <div class="footer-col-left">
          <div>Số vào sổ: <span class="meta-code">${escapeHtml(logBookNum)}</span></div>
          <div>Mã chứng nhận: <span class="meta-code">${escapeHtml(certNum || row.code)}</span></div>
          <div>Ngày cấp: <span class="meta-code">${issued}</span></div>
          ${expire ? `<div>Giá trị đến: <span class="meta-code">${expire}</span></div>` : ""}
          <div class="meta-hash">Xác thực: ${escapeHtml(row.verification_hash.substring(0, 30))}...</div>
        </div>

        <!-- Cột giữa: Chữ ký 2 (nếu bật) hoặc Mã QR tra cứu -->
        <div class="footer-col-center">
          ${
            t.second_signer_enabled
              ? `<div class="second-signer-box">
                  <div class="second-signer-title">${escapeHtml(t.second_signer_title)}</div>
                  <div class="second-signer-name">${escapeHtml(t.second_signer_name)}</div>
                </div>`
              : ""
          }
          ${
            t.show_qr_code
              ? `<div class="qr-container">
                  ${
                    qrDataUrl
                      ? `<img src="${qrDataUrl}" alt="QR Tra cứu"/>`
                      : `<div style="width:20mm;height:20mm;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:6.5pt;color:#64748b;">MÃ QR XÁC THỰC</div>`
                  }
                </div>
                <div class="qr-caption">${escapeHtml(t.qr_note)}</div>`
              : ""
          }
        </div>

        <!-- Cột phải: Ngày tháng & Chữ ký Giám đốc BV kèm dấu đỏ -->
        <div class="footer-col-right">
          <div class="signer-date">${escapeHtml(location)}, ngày ${nowDay} tháng ${nowMonth} năm ${nowYear}</div>
          <div class="signer-title">${escapeHtml(t.signer_title)}</div>
          
          <div class="signer-space">
            ${
              t.show_red_seal
                ? `<div class="red-seal-mock">
                    <span>${escapeHtml(t.agency_name || "BỘ Y TẾ")}</span>
                    <span style="font-size:4.5pt;margin:1px 0;">BỆNH VIỆN ĐA KHOA</span>
                    <span style="font-weight:900;">TRUNG ƯƠNG</span>
                    <span>CẦN THƠ</span>
                    <span style="font-size:4pt;margin-top:1px;">★ ĐÃ KÝ SỐ ★</span>
                  </div>`
                : ""
            }
          </div>

          <div class="signer-name">${escapeHtml(signerName)}</div>
        </div>
      </div>
    </div>
  </div>
</section>
  `.trim();
}

function escapeHtml(s: string | null | undefined): string {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
}

function escapeAttr(s: string | null | undefined): string {
  return escapeHtml(s);
}

// Legacy export
export const CERT_PRINT_STYLES = buildCertPrintStyles("#0d5c91", "#b45309");

export async function generateBulkCertificateWindow(
  rows: CertRow[],
  tenantName: string | undefined,
  origin: string,
  tpl?: CertTemplateLike | null,
): Promise<void> {
  const t = resolveTemplate(tpl);
  const sheets: string[] = [];
  for (const r of rows) {
    const publicUrl = `${origin}/certificate/verify/${r.code}`;
    let qr = "";
    try {
      qr = await QRCode.toDataURL(publicUrl, { width: 640, margin: 4, errorCorrectionLevel: "Q" });
    } catch {
      /* ignore */
    }
    sheets.push(buildCertSheetHtml(r, qr, publicUrl, tenantName, tpl));
  }
  const w = window.open("", "_blank", "width=1000,height=800");
  if (!w) throw new Error("Popup bị chặn. Vui lòng cho phép cửa sổ mới để in.");
  w.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>Chứng nhận đào tạo - BVĐK Trung ương Cần Thơ (${rows.length})</title><style>${buildCertPrintStyles(t.primary_color, t.secondary_color || undefined)}</style></head><body>${sheets.join("")}</body></html>`,
  );
  w.document.close();
  w.focus();
  setTimeout(() => {
    w.print();
  }, 400);
}
