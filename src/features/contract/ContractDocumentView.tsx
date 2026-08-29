import React, { useRef } from "react";
import {
  Printer,
  Download,
  FileCheck2,
  CheckCircle2,
  Building2,
  ShieldCheck,
  Calendar,
  FileSignature,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type ContractConfig,
  type SignedContractRecord,
  getContractConfig,
  numberToVietnameseWords,
} from "./contract-config";
import { formatCurrencyVnd } from "@/features/registration/format";

interface ContractDocumentViewProps {
  config?: ContractConfig;
  contractData: {
    contractNumber?: string;
    studentName: string;
    studentDob?: string;
    citizenId?: string;
    citizenIssuedOn?: string;
    citizenIssuedAt?: string;
    jobTitle?: string;
    specialty?: string;
    organization?: string;
    address?: string;
    phone: string;
    email?: string;
    targetGroup?: string;
    className: string;
    classCode?: string;
    durationMonths?: number;
    startDate?: string;
    endDate?: string;
    tuitionFee: number;
    tuitionFeeInWords?: string;
    signatureDataUrl?: string;
    signedAt?: string;
  };
  isSigned?: boolean;
  onSignClick?: () => void;
  showActions?: boolean;
}

export function ContractDocumentView({
  config: propConfig,
  contractData,
  isSigned = false,
  onSignClick,
  showActions = true,
}: ContractDocumentViewProps) {
  const config = propConfig || getContractConfig();
  const printRef = useRef<HTMLDivElement | null>(null);

  const feeInWords =
    contractData.tuitionFeeInWords || numberToVietnameseWords(contractData.tuitionFee);

  const now = contractData.signedAt ? new Date(contractData.signedAt) : new Date();
  const signDay = String(now.getDate()).padStart(2, "0");
  const signMonth = String(now.getMonth() + 1).padStart(2, "0");
  const signYear = now.getFullYear();

  function handlePrint() {
    window.print();
  }

  // Render clause with placeholder substitutions
  function renderClauseContent(content: string): string {
    return content
      .replace(/\{\{class_name\}\}/g, contractData.className || "....................................................")
      .replace(/\{\{target_audience\}\}/g, contractData.jobTitle || "Bác sĩ, Dược sĩ, Điều dưỡng, Kỹ thuật viên y tế")
      .replace(/\{\{duration_months\}\}/g, String(contractData.durationMonths || 1))
      .replace(/\{\{start_date\}\}/g, contractData.startDate || "...../...../20.....")
      .replace(/\{\{end_date\}\}/g, contractData.endDate || "...../...../20.....")
      .replace(/\{\{tuition_fee\}\}/g, formatCurrencyVnd(contractData.tuitionFee))
      .replace(/\{\{tuition_fee_in_words\}\}/g, feeInWords)
      .replace(/\{\{bank_name\}\}/g, config.bankName)
      .replace(/\{\{bank_account\}\}/g, config.bankAccount)
      .replace(/\{\{account_holder\}\}/g, config.accountHolder)
      .replace(/\{\{payment_syntax\}\}/g, `${contractData.studentName} - ${contractData.className}`)
      .replace(/\{\{cancellation_notice_days\}\}/g, String(config.cancellationNoticeDays))
      .replace(/\{\{cancellation_refund_percent\}\}/g, String(config.cancellationRefundPercent));
  }

  return (
    <div className="space-y-4">
      {/* Top Action Bar (hidden when printing) */}
      {showActions && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/40 border rounded-xl print:hidden">
          <div className="flex items-center gap-2">
            <FileSignature className="w-5 h-5 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Hợp Đồng Đăng Ký Học Đào Tạo Liên Tục
              </h3>
              <p className="text-xs text-muted-foreground">
                Số: <strong className="font-mono text-foreground">{contractData.contractNumber || "Dự thảo / Chưa cấp số"}</strong>
                {" • "}
                Trạng thái:{" "}
                {isSigned || contractData.signatureDataUrl ? (
                  <span className="inline-flex items-center text-emerald-600 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Đã ký điện tử
                  </span>
                ) : (
                  <span className="text-amber-600 font-medium">Chờ ký kết</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isSigned && !contractData.signatureDataUrl && onSignClick && (
              <Button size="sm" onClick={onSignClick} className="h-8 gap-1.5 bg-primary text-xs shadow-sm">
                <FileSignature className="w-4 h-4" /> Ký hợp đồng ngay
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="h-8 gap-1.5 text-xs bg-background hover:bg-muted"
            >
              <Printer className="w-3.5 h-3.5 text-muted-foreground" /> In Hợp đồng A4
            </Button>
          </div>
        </div>
      )}

      {/* Printable A4 Document Paper */}
      <div
        ref={printRef}
        className="bg-white text-slate-900 shadow-xl border border-slate-200 rounded-lg p-8 sm:p-14 max-w-4xl mx-auto font-serif print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:rounded-none"
        style={{
          fontFamily: "'Times New Roman', Times, serif",
          lineHeight: 1.5,
          fontSize: "13.5pt",
        }}
      >
        {/* National Header */}
        <div className="text-center mb-6">
          <div className="font-bold text-[13pt] uppercase tracking-wider">
            {config.countryHeader}
          </div>
          <div className="font-bold text-[13pt]">
            {config.mottoHeader}
          </div>
          <div className="text-[12pt] my-1 font-sans">—o0o—</div>
          <h1 className="font-bold text-[16pt] uppercase mt-4 text-slate-900">
            {config.contractTitle}
          </h1>
          <p className="italic text-[13pt] text-slate-700">
            {config.contractSubtitle}
          </p>
          <p className="text-[12pt] mt-1 italic">
            Số: {contractData.contractNumber || "......../HĐĐK-TTĐT&CĐT"}
          </p>
        </div>

        {/* Legal Bases */}
        <div className="space-y-1 text-[12pt] italic text-slate-800 mb-5 text-justify">
          {config.legalBases.map((base, idx) => {
            const formatted = base
              .replace(/\{\{announcement_no\}\}/g, "........")
              .replace(/\{\{announcement_date\}\}/g, `...../...../20${signYear.toString().slice(-2)}`);
            return <p key={idx}>{formatted}</p>;
          })}
        </div>

        <p className="text-justify mb-4 text-[13pt]">
          Hôm nay, ngày <strong className="font-sans text-[12pt]">{signDay}</strong> tháng{" "}
          <strong className="font-sans text-[12pt]">{signMonth}</strong> năm{" "}
          <strong className="font-sans text-[12pt]">{signYear}</strong>, tại Bệnh viện Đa khoa Trung ương Cần Thơ, chúng tôi gồm:
        </p>

        {/* Party A */}
        <div className="mb-5 space-y-1.5 text-justify text-[13pt]">
          <div className="font-bold uppercase text-[13.5pt] text-blue-950">
            BÊN A (BÊN ĐÀO TẠO): {config.centerName} – {config.hospitalName}
          </div>
          <div className="pl-4 space-y-1">
            <p>
              • <strong>Địa chỉ:</strong> {config.hospitalAddress}
            </p>
            <p>
              • <strong>Điện thoại liên hệ:</strong> {config.hospitalPhone}
            </p>
            <p>
              • <strong>Đại diện:</strong> {config.hospitalRepName} &nbsp;&nbsp;&nbsp;&nbsp; 
              <strong>Chức vụ:</strong> {config.hospitalRepTitle}
            </p>
          </div>
        </div>

        {/* Party B */}
        <div className="mb-6 space-y-1.5 text-justify text-[13pt]">
          <div className="font-bold uppercase text-[13.5pt] text-blue-950">
            BÊN B (HỌC VIÊN):
          </div>
          <div className="pl-4 space-y-1">
            <p>
              • <strong>Họ và tên:</strong>{" "}
              <strong className="uppercase text-slate-950 text-[13.5pt]">
                {contractData.studentName || "...................................................."}
              </strong>
              &nbsp;&nbsp;&nbsp;&nbsp;
              <strong>Ngày sinh:</strong>{" "}
              {contractData.studentDob || "...../...../.........."}
            </p>
            <p>
              • <strong>Số CCCD/CMND:</strong>{" "}
              <span className="font-semibold text-slate-900">
                {contractData.citizenId || "...................................."}
              </span>
              &nbsp;&nbsp;&nbsp;&nbsp;
              <strong>Ngày cấp:</strong> {contractData.citizenIssuedOn || "...../...../.........."}
              &nbsp;&nbsp;&nbsp;&nbsp;
              <strong>Nơi cấp:</strong> {contractData.citizenIssuedAt || "...................."}
            </p>
            <p>
              • <strong>Chức danh nghề nghiệp:</strong>{" "}
              {contractData.jobTitle || "...................................................."}
              &nbsp;&nbsp;&nbsp;&nbsp;
              <strong>Chuyên khoa:</strong>{" "}
              {contractData.specialty || "...................................................."}
            </p>
            <p>
              • <strong>Đơn vị công tác:</strong>{" "}
              {contractData.organization || "Học viên tự do / Không công tác tại CSYT"}
            </p>
            <p>
              • <strong>Địa chỉ liên hệ:</strong>{" "}
              {contractData.address || "...................................................................................................."}
            </p>
            <p>
              • <strong>Điện thoại:</strong>{" "}
              <span className="font-semibold text-slate-900">{contractData.phone}</span>
              &nbsp;&nbsp;&nbsp;&nbsp;
              <strong>Email:</strong> {contractData.email || "...................................................."}
            </p>
            <p>
              • <strong>Nhóm đối tượng đăng ký:</strong>{" "}
              <span className="font-medium text-slate-900">
                ☑ {contractData.targetGroup || "Học viên tự do"}
              </span>
            </p>
          </div>
        </div>

        <p className="italic text-justify mb-5 font-medium">
          Sau khi bàn bạc và thống nhất, hai bên cùng ký kết hợp đồng đăng ký học với các điều khoản cụ thể sau:
        </p>

        {/* Dynamic Clauses */}
        <div className="space-y-4 mb-8 text-justify text-[13pt]">
          {config.clauses
            .filter((c) => c.isEnabled !== false)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
            .map((clause) => (
              <div key={clause.id} className="space-y-1">
                <h2 className="font-bold text-[13.5pt] text-slate-950">{clause.title}</h2>
                <div className="whitespace-pre-line text-[13pt] text-slate-900 pl-2">
                  {renderClauseContent(clause.content)}
                </div>
              </div>
            ))}
        </div>

        {/* Signature Area */}
        <div className="grid grid-cols-2 gap-8 pt-6 mt-6 border-t border-slate-300 text-center text-[13pt] break-inside-avoid">
          {/* Party A Signature */}
          <div className="flex flex-col items-center justify-between min-h-[220px]">
            <div>
              <div className="font-bold uppercase text-[13pt]">ĐẠI DIỆN BÊN A</div>
              <div className="italic text-[11pt] text-slate-600">(Ký, ghi rõ họ tên và đóng dấu)</div>
            </div>

            {/* Official Hospital Seal */}
            <div className="my-2 relative flex flex-col items-center justify-center">
              <div className="w-36 h-36 rounded-full border-2 border-red-600 flex flex-col items-center justify-center p-2 text-red-600 rotate-[-4deg] bg-red-50/20 shadow-xs">
                <span className="text-[8.5pt] font-bold uppercase tracking-tight text-center leading-tight">
                  BỆNH VIỆN ĐA KHOA
                </span>
                <span className="text-[7.5pt] font-bold uppercase text-center">
                  TRUNG ƯƠNG CẦN THƠ
                </span>
                <div className="my-1 border-t border-b border-red-500 w-16 text-center text-[8pt] font-bold py-0.5">
                  ★ ĐÃ KÝ ★
                </div>
                <span className="text-[7pt] font-semibold text-center uppercase">
                  TRUNG TÂM ĐÀO TẠO & CĐT
                </span>
              </div>
            </div>

            <div>
              <div className="font-bold text-[13pt] text-slate-950">
                {config.hospitalRepName}
              </div>
              <div className="text-[11pt] text-slate-600">{config.hospitalRepTitle}</div>
            </div>
          </div>

          {/* Party B Signature */}
          <div className="flex flex-col items-center justify-between min-h-[220px]">
            <div>
              <div className="font-bold uppercase text-[13pt]">BÊN B (HỌC VIÊN)</div>
              <div className="italic text-[11pt] text-slate-600">(Ký, ghi rõ họ tên)</div>
            </div>

            {/* Student Digital Signature */}
            <div className="my-2 flex flex-col items-center justify-center min-h-[100px]">
              {contractData.signatureDataUrl ? (
                <div className="flex flex-col items-center">
                  <img
                    src={contractData.signatureDataUrl}
                    alt="Chữ ký học viên"
                    className="max-h-24 max-w-[200px] object-contain"
                  />
                  <div className="inline-flex items-center gap-1 text-[10.5pt] text-emerald-700 font-sans font-medium mt-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" /> Xác nhận ký điện tử lúc{" "}
                    {now.toLocaleTimeString("vi-VN")} ngày {signDay}/{signMonth}/{signYear}
                  </div>
                </div>
              ) : (
                <div className="h-20 flex items-center justify-center text-slate-400 italic text-[11pt] border border-dashed border-slate-300 rounded px-4 py-2">
                  (Học viên ký điện tử tại bước đăng ký)
                </div>
              )}
            </div>

            <div>
              <div className="font-bold text-[13.5pt] text-slate-950 uppercase">
                {contractData.studentName || "........................................"}
              </div>
              <div className="text-[11pt] text-slate-600">Học viên</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
