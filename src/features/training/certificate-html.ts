import QRCode from "qrcode";
import type { CertRow } from "@/features/training/use-training";
import type { CertTemplate } from "@/features/training/use-cert-templates";
import { DEFAULT_CERT_TEMPLATE } from "@/features/training/use-cert-templates";

export type CertTemplateLike = Partial<
  Pick<
    CertTemplate,
    | "logo_url"
    | "header_title"
    | "subtitle"
    | "intro_text"
    | "body_text"
    | "footer_note"
    | "issuer_name"
    | "issuer_title"
    | "signer_name"
    | "signer_title"
    | "signer_location"
    | "primary_color"
  >
>;

export function resolveTemplate(
  tpl: CertTemplateLike | null | undefined,
): Required<CertTemplateLike> {
  return {
    logo_url: tpl?.logo_url ?? null,
    header_title: tpl?.header_title || DEFAULT_CERT_TEMPLATE.header_title,
    subtitle: tpl?.subtitle || DEFAULT_CERT_TEMPLATE.subtitle,
    intro_text: tpl?.intro_text || DEFAULT_CERT_TEMPLATE.intro_text,
    body_text: tpl?.body_text || DEFAULT_CERT_TEMPLATE.body_text,
    footer_note: tpl?.footer_note ?? null,
    issuer_name: tpl?.issuer_name ?? null,
    issuer_title: tpl?.issuer_title ?? null,
    signer_name: tpl?.signer_name ?? null,
    signer_title: tpl?.signer_title || "Đại diện đơn vị",
    signer_location: tpl?.signer_location ?? null,
    primary_color: tpl?.primary_color || DEFAULT_CERT_TEMPLATE.primary_color,
  };
}

export function buildCertPrintStyles(primary: string): string {
  return `
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Georgia, 'Times New Roman', serif; color: #1a1a1a; }
    .sheet { width: 297mm; height: 210mm; padding: 20mm; position: relative;
      background: linear-gradient(135deg,#fff 0%,#f8fafc 100%);
      border: 8px double ${primary}; page-break-after: always; }
    .sheet:last-child { page-break-after: auto; }
    .inner { border: 1px solid ${primary}; height: 100%; padding: 15mm; display:flex; flex-direction:column; align-items:center; text-align:center; }
    .logo { max-height: 22mm; max-width: 60mm; object-fit: contain; margin-bottom: 4mm; }
    .issuer { font-size: 11pt; letter-spacing: 1px; text-transform: uppercase; color:#334155; margin-bottom: 2mm; font-weight:600; }
    .issuer-title { font-size: 10pt; color:#64748b; margin-bottom: 4mm; }
    h1 { font-size: 40pt; letter-spacing: 6px; margin: 0 0 3mm; color:${primary}; }
    h2 { font-size: 16pt; margin: 0 0 8mm; letter-spacing: 2px; color:#334155; font-weight:500; }
    .name { font-size: 32pt; margin: 4mm 0 2mm; font-style: italic; color:#0f172a; border-bottom:1px solid #94a3b8; padding-bottom:2mm; min-width:60%; }
    .lead { font-size: 12pt; color:#475569; margin: 2mm 0; }
    .course { font-size: 18pt; margin: 3mm 0; color:${primary}; font-weight:600; }
    .footnote { font-size: 10pt; color:#64748b; margin-top: 6mm; font-style: italic; max-width: 200mm; }
    .meta { display:flex; justify-content:space-between; align-items:flex-end; width:100%; margin-top:auto; padding-top:8mm; font-size:11pt; color:#334155; gap: 6mm; }
    .meta > div { flex:1; min-width: 0; }
    .meta .qrbox { flex: 0 0 auto; text-align:center; padding: 3mm; background:#fff; border:1px solid #e2e8f0; border-radius:2mm;
      -webkit-print-color-adjust: exact; print-color-adjust: exact; page-break-inside: avoid; break-inside: avoid; }
    .qrbox img { width: 30mm; height: 30mm; display:block; margin:0 auto; image-rendering: pixelated; image-rendering: crisp-edges; }
    .code { font-family: ui-monospace, Menlo, monospace; font-size: 9pt; color:#64748b; }
    .hash { font-family: ui-monospace, Menlo, monospace; font-size: 7pt; color:#94a3b8; word-break: break-all; max-width: 80mm; margin-top:2mm; }
    .verify { font-family: ui-monospace, Menlo, monospace; font-size: 8pt; color:${primary}; margin-top:1mm; word-break: break-all; max-width: 80mm; }
    .qrcap { font-family: ui-monospace, Menlo, monospace; font-size:7pt; color:#64748b; margin-top:2mm; }
    .sig { border-top:1px solid #334155; margin-top:10mm; padding-top:2mm; display:inline-block; min-width:60mm; }
    .sig-name { font-weight:700; margin-top:1mm; }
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
  const issued = new Date(row.issued_at).toLocaleDateString("vi-VN");
  const expire = row.expire_at ? new Date(row.expire_at).toLocaleDateString("vi-VN") : "";
  const signerName = t.signer_name || tenantName || "";
  return `<section class="sheet">
    <div class="inner">
      ${t.logo_url ? `<img class="logo" src="${escapeAttr(String(t.logo_url))}" alt="logo"/>` : ""}
      ${t.issuer_name ? `<div class="issuer">${escapeHtml(t.issuer_name)}</div>` : ""}
      ${t.issuer_title ? `<div class="issuer-title">${escapeHtml(t.issuer_title)}</div>` : ""}
      <h1>${escapeHtml(t.header_title)}</h1>
      <h2>${escapeHtml(t.subtitle)}</h2>
      <div class="lead">${escapeHtml(t.intro_text)}</div>
      <div class="name">${escapeHtml(row.student_name)}</div>
      <div class="lead" style="font-size:11pt;color:#64748b">Mã học viên: ${escapeHtml(row.student_code)}</div>
      <div class="lead" style="margin-top:5mm">${escapeHtml(t.body_text)}</div>
      <div class="course">${escapeHtml(row.class_name)}</div>
      <div class="lead" style="font-size:10pt;color:#64748b">Mã lớp: ${escapeHtml(row.class_code)}</div>
      ${t.footer_note ? `<div class="footnote">${escapeHtml(t.footer_note)}</div>` : ""}
      <div class="meta">
        <div style="text-align:left">
          <div class="code">Mã: ${escapeHtml(row.code)}</div>
          <div class="code">Cấp: ${issued}${t.signer_location ? " · " + escapeHtml(t.signer_location) : ""}</div>
          ${expire ? `<div class="code">Hết hạn: ${expire}</div>` : ""}
          <div class="hash">Hash: ${escapeHtml(row.verification_hash)}</div>
          <div class="verify">Xác thực: ${escapeHtml(publicUrl)}</div>
        </div>
        <div class="qrbox">
          ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR"/>` : ""}
          <div class="qrcap">Quét để xác thực</div>
        </div>
        <div style="text-align:right">
          <div class="sig">${escapeHtml(t.signer_title)}<br/><span class="sig-name">${escapeHtml(signerName)}</span></div>
        </div>
      </div>
    </div>
  </section>`;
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
export const CERT_PRINT_STYLES = buildCertPrintStyles("#0f4c81");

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
    `<!doctype html><html><head><meta charset="utf-8"><title>Chứng nhận hàng loạt (${rows.length})</title><style>${buildCertPrintStyles(t.primary_color)}</style></head><body>${sheets.join("")}</body></html>`,
  );
  w.document.close();
  w.focus();
  setTimeout(() => {
    w.print();
  }, 400);
}
