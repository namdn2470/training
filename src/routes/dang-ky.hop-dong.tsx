import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FileSignature,
  ArrowLeft,
  CheckCircle2,
  Printer,
  CreditCard,
  Building2,
  ShieldCheck,
  Search,
  AlertCircle,
  FileCheck2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  type ContractConfig,
  type SignedContractRecord,
  getContractConfig,
  saveSignedContract,
  getSignedContractByCode,
} from "@/features/contract/contract-config";
import { SignaturePad } from "@/features/contract/SignaturePad";
import { ContractDocumentView } from "@/features/contract/ContractDocumentView";
import { formatCurrencyVnd } from "@/features/registration/format";

export const Route = createFileRoute("/dang-ky/hop-dong")({
  validateSearch: (search: Record<string, unknown>) => ({
    code: typeof search.code === "string" ? search.code : undefined,
    phone: typeof search.phone === "string" ? search.phone : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Ký Hợp đồng Đào tạo Trực tuyến — Bệnh viện Đa khoa Trung ương Cần Thơ" },
      {
        name: "description",
        content:
          "Xem và ký kết hợp đồng đào tạo liên tục điện tử dành cho học viên đăng ký các khóa đào tạo y tế tại BVĐK Trung ương Cần Thơ.",
      },
    ],
  }),
  component: ContractSigningPage,
});

function ContractSigningPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [lookupCode, setLookupCode] = useState(search.code || "");
  const [lookupPhone, setLookupPhone] = useState(search.phone || "");
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [signatureDataUrl, setSignatureDataUrl] = useState<string | undefined>();
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmittingSignature, setIsSubmittingSignature] = useState(false);
  const [signedRecord, setSignedRecord] = useState<SignedContractRecord | null>(null);

  // Application and class info
  const [appInfo, setAppInfo] = useState<{
    applicationCode: string;
    fullName: string;
    phone: string;
    email?: string;
    citizenId?: string;
    dateOfBirth?: string;
    jobTitle?: string;
    organization?: string;
    address?: string;
    className: string;
    classCode?: string;
    classId: string;
    feeAmount: number;
    targetGroup?: string;
  } | null>(null);

  const contractConfig = getContractConfig();

  // Auto-search if query params provided
  useEffect(() => {
    if (search.code && search.phone) {
      handleLookup(search.code, search.phone);
    }
  }, [search.code, search.phone]);

  async function handleLookup(codeToSearch = lookupCode, phoneToSearch = lookupPhone) {
    if (!codeToSearch.trim() || !phoneToSearch.trim()) {
      toast.error("Vui lòng nhập cả Mã hồ sơ và Số điện thoại.");
      return;
    }

    setIsLoading(true);
    setSearched(true);
    try {
      // 1. Check if already signed in local registry
      const existing = getSignedContractByCode(codeToSearch);
      if (existing) {
        setSignedRecord(existing);
        setAppInfo({
          applicationCode: existing.applicationCode,
          fullName: existing.studentName,
          phone: existing.phone,
          email: existing.email,
          citizenId: existing.citizenId,
          dateOfBirth: existing.studentDob,
          jobTitle: existing.jobTitle,
          organization: existing.organization,
          address: existing.address,
          className: existing.className,
          classCode: existing.classCode,
          classId: existing.classId,
          feeAmount: existing.tuitionFee,
          targetGroup: existing.targetGroup,
        });
        toast.info("Đã tải hợp đồng đã ký của bạn.");
        setIsLoading(false);
        return;
      }

      // 2. Lookup application from repository
      const repo = getRepositories().trainingRegistration;
      const res = await repo.trackApplication(codeToSearch.trim(), phoneToSearch.trim());
      if (res.ok && res.value) {
        const val = res.value;
        setAppInfo({
          applicationCode: val.code,
          fullName: val.fullName,
          phone: phoneToSearch.trim(),
          className: val.className,
          classCode: val.classCode,
          classId: val.classCode,
          feeAmount: val.feeAmount,
          targetGroup: "Học viên tự do",
        });
      } else {
        toast.error("Không tìm thấy hồ sơ đăng ký tương ứng. Vui lòng kiểm tra lại mã hồ sơ hoặc số điện thoại.");
        setAppInfo(null);
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi tra cứu hồ sơ đăng ký.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleConfirmSign() {
    if (!appInfo) return;
    if (!signatureDataUrl) {
      toast.error("Vui lòng vẽ hoặc tải ảnh chữ ký tay của bạn trước khi xác nhận.");
      return;
    }
    if (!agreedToTerms) {
      toast.error("Vui lòng tích chọn đồng ý với các điều khoản của Hợp đồng.");
      return;
    }

    setIsSubmittingSignature(true);
    try {
      // 1. Save signed contract to local registry
      const record = saveSignedContract({
        applicationCode: appInfo.applicationCode,
        classId: appInfo.classId,
        className: appInfo.className,
        classCode: appInfo.classCode,
        studentName: appInfo.fullName,
        studentDob: appInfo.dateOfBirth,
        citizenId: appInfo.citizenId,
        jobTitle: appInfo.jobTitle,
        organization: appInfo.organization,
        address: appInfo.address,
        phone: appInfo.phone,
        email: appInfo.email,
        targetGroup: appInfo.targetGroup,
        durationMonths: 1,
        tuitionFee: appInfo.feeAmount,
        signatureDataUrl: signatureDataUrl,
        signatureType: "CANVAS",
      });

      // 2. Set repository contract status if possible
      try {
        const repo = getRepositories().trainingRegistration;
        await repo.setContractSigned(
          appInfo.applicationCode,
          true,
          `Học viên đã ký điện tử lúc ${new Date().toLocaleString("vi-VN")}`,
        );
      } catch {
        // ignore if mock doesn't need it
      }

      setSignedRecord(record);
      toast.success("🎉 Bạn đã ký kết Hợp đồng Đào tạo điện tử thành công!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi lưu chữ ký hợp đồng.");
    } finally {
      setIsSubmittingSignature(false);
    }
  }

  return (
    <PublicPage>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        {/* Navigation / Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <Link
            to="/dang-ky/tra-cuu"
            className="inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4 mr-1" /> Quay lại tra cứu hồ sơ
          </Link>

          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs w-fit">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Ký Hợp Đồng Điện Tử BVĐK TW Cần Thơ
          </Badge>
        </div>

        {/* Lookup Box if no active app loaded */}
        {!appInfo && (
          <div className="p-6 rounded-2xl bg-card border shadow-sm space-y-4 max-w-xl mx-auto print:hidden">
            <div className="text-center space-y-1">
              <FileSignature className="w-10 h-10 text-primary mx-auto mb-1" />
              <h2 className="text-lg font-bold text-foreground">Tra Cứu & Ký Hợp Đồng Đào Tạo</h2>
              <p className="text-xs text-muted-foreground">
                Nhập Mã hồ sơ (VD: APP-2026-xxxx) và Số điện thoại đăng ký của bạn để xem và ký kết hợp đồng.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Mã hồ sơ đăng ký *</Label>
                <Input
                  placeholder="VD: APP-2026-0812"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                  className="h-10 text-xs font-mono uppercase"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Số điện thoại đăng ký *</Label>
                <Input
                  placeholder="VD: 0901234567"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  className="h-10 text-xs font-mono"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleLookup();
                    }
                  }}
                />
              </div>

              <Button
                onClick={() => handleLookup()}
                disabled={isLoading}
                className="w-full h-10 text-xs font-semibold bg-primary hover:bg-primary/90 gap-1.5"
              >
                <Search className="w-4 h-4" /> {isLoading ? "Đang tra cứu..." : "Tra Cứu Hợp Đồng"}
              </Button>
            </div>
          </div>
        )}

        {/* Contract Loaded View */}
        {appInfo && (
          <div className="space-y-6">
            {/* Status Alert Banner */}
            <div
              className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 print:hidden ${
                signedRecord
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-300"
                  : "bg-blue-500/10 border-blue-500/30 text-blue-900 dark:text-blue-300"
              }`}
            >
              <div className="flex items-center gap-3">
                {signedRecord ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                ) : (
                  <FileSignature className="w-6 h-6 text-blue-600 shrink-0" />
                )}
                <div>
                  <h3 className="text-sm font-bold">
                    {signedRecord
                      ? "HỢP ĐỒNG ĐÃ ĐƯỢC KÝ KẾT ĐIỆN TỬ THÀNH CÔNG"
                      : "VUI LÒNG ĐỌC VÀ KÝ HỢP ĐỒNG ĐÀO TẠO"}
                  </h3>
                  <p className="text-xs opacity-90">
                    Học viên: <strong>{appInfo.fullName}</strong> • Khóa học:{" "}
                    <strong>{appInfo.className}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="h-8 text-xs gap-1.5 bg-background hover:bg-muted"
                >
                  <Printer className="w-3.5 h-3.5 text-muted-foreground" /> In Hợp đồng A4
                </Button>
              </div>
            </div>

            {/* Document Content View */}
            <ContractDocumentView
              config={contractConfig}
              contractData={{
                contractNumber:
                  signedRecord?.contractNumber ||
                  `${appInfo.applicationCode.replace(/^APP-/, "")}/${contractConfig.contractNumberPrefix}`,
                studentName: appInfo.fullName,
                studentDob: appInfo.dateOfBirth,
                citizenId: appInfo.citizenId,
                jobTitle: appInfo.jobTitle,
                organization: appInfo.organization,
                address: appInfo.address,
                phone: appInfo.phone,
                email: appInfo.email,
                targetGroup: appInfo.targetGroup,
                className: appInfo.className,
                classCode: appInfo.classCode,
                tuitionFee: appInfo.feeAmount,
                durationMonths: 1,
                signatureDataUrl: signedRecord?.signatureDataUrl || signatureDataUrl,
                signedAt: signedRecord?.signedAt,
              }}
              isSigned={!!signedRecord}
              showActions={false}
            />

            {/* Signature Area (shown only if not signed yet) */}
            {!signedRecord && (
              <div className="p-6 rounded-2xl bg-card border shadow-md space-y-6 max-w-4xl mx-auto print:hidden">
                <div className="border-b pb-3 space-y-1">
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                    <FileSignature className="w-5 h-5 text-primary" />
                    Thực Hiện Ký Hợp Đồng Điện Tử (Bên B)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Học viên vui lòng ký tên vào khung bên dưới để hoàn tất thủ tục đăng ký khóa học.
                  </p>
                </div>

                <SignaturePad
                  onSignatureChange={setSignatureDataUrl}
                  signerName={appInfo.fullName}
                />

                <div className="p-4 rounded-xl bg-muted/40 border space-y-3">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="agree-contract"
                      checked={agreedToTerms}
                      onCheckedChange={(c) => setAgreedToTerms(c === true)}
                      className="mt-0.5"
                    />
                    <label
                      htmlFor="agree-contract"
                      className="text-xs text-foreground font-medium leading-relaxed cursor-pointer select-none"
                    >
                      Tôi xác nhận các thông tin trên là hoàn toàn chính xác. Tôi đã đọc kỹ, hiểu rõ và
                      tự nguyện đồng ý với toàn bộ <strong>8 điều khoản</strong> trong Hợp đồng Đăng ký
                      học đào tạo liên tục của Bệnh viện Đa khoa Trung ương Cần Thơ.
                    </label>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <Link
                    to="/dang-ky/truc-tuyen"
                    search={{ classId: appInfo?.classId }}
                    className="text-xs text-muted-foreground hover:text-foreground font-medium"
                  >
                    ← Chỉnh sửa thông tin đăng ký
                  </Link>

                  <Button
                    size="lg"
                    onClick={handleConfirmSign}
                    disabled={!signatureDataUrl || !agreedToTerms || isSubmittingSignature}
                    className="w-full sm:w-auto h-11 px-8 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isSubmittingSignature ? "Đang ghi nhận..." : "Ký & Xác Nhận Hợp Đồng Ngay"}
                  </Button>
                </div>
              </div>
            )}

            {/* Next Steps after signing */}
            {signedRecord && (
              <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-900/10 via-teal-900/10 to-blue-900/10 border border-emerald-300 dark:border-emerald-800 space-y-4 max-w-4xl mx-auto print:hidden">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-600 text-white">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      Hợp Đồng Đã Hoàn Tất Ký Kết!
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Bạn có thể in lưu giữ bản hợp đồng này hoặc chuyển tiếp sang bước thanh toán học phí.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => window.print()}
                    className="text-xs h-9 gap-1.5 bg-background"
                  >
                    <Printer className="w-3.5 h-3.5" /> In Bản Hợp Đồng (A4)
                  </Button>

                  <Link
                    to="/dang-ky/tra-cuu"
                    className="inline-flex items-center text-xs font-semibold px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Chuyển sang Tra cứu & Nộp Học phí
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PublicPage>
  );
}
