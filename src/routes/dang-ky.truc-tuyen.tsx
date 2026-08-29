import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Printer,
  Search,
  CreditCard,
  Building2,
  User,
  Phone,
  Mail,
  FileText,
  Calendar,
  Sparkles,
  FileSignature,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";
import type {
  ApplicantType,
  SubmitApplicationResult,
} from "@/data/contracts/training-registration-repository";
import {
  APPLICANT_TYPE_LABEL,
  APPLICATION_STATUS_LABEL,
  formatCurrencyVnd,
  formatDateVn,
} from "@/features/registration/format";
import {
  PaymentMethodPanel,
  PaymentMethodPicker,
  type PaymentMethod,
} from "@/features/registration/payment-methods";
import {
  sendRegistrationEmail,
  sendPaymentSuccessEmail,
} from "@/features/email/email-config";
import {
  type ContractConfig,
  getContractConfig,
  saveSignedContract,
  getSignedContractByCode,
} from "@/features/contract/contract-config";
import { SignaturePad } from "@/features/contract/SignaturePad";
import { ContractDocumentView } from "@/features/contract/ContractDocumentView";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export const Route = createFileRoute("/dang-ky/truc-tuyen")({
  validateSearch: (search: Record<string, unknown>) => ({
    classId: typeof search.classId === "string" ? search.classId : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Đăng ký nộp hồ sơ trực tuyến — Bệnh viện Đa khoa" },
      {
        name: "description",
        content: "Điền đầy đủ thông tin để nộp hồ sơ đăng ký khóa đào tạo trực tuyến.",
      },
      { property: "og:title", content: "Đăng ký nộp hồ sơ trực tuyến — Bệnh viện Đa khoa" },
      {
        property: "og:description",
        content: "Nộp hồ sơ đăng ký khóa đào tạo trực tuyến.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnlineIntakePage,
});

type FormState = {
  classId: string;
  applicantType: ApplicantType;
  fullName: string;
  gender: "MALE" | "FEMALE" | "";
  dateOfBirth: string;
  citizenId: string;
  citizenIssuedOn: string;
  citizenIssuedAt: string;
  address: string;
  organization: string;
  phone: string;
  email: string;
  note: string;
};

const EMPTY: FormState = {
  classId: "",
  applicantType: "STAFF_FEE",
  fullName: "",
  gender: "",
  dateOfBirth: "",
  citizenId: "",
  citizenIssuedOn: "",
  citizenIssuedAt: "",
  address: "",
  organization: "",
  phone: "",
  email: "",
  note: "",
};

function OnlineIntakePage() {
  const { classId: presetClassId } = Route.useSearch();
  const [form, setForm] = useState<FormState>(() =>
    presetClassId ? { ...EMPTY, classId: presetClassId } : EMPTY,
  );
  const [submitting, setSubmitting] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  // Result object returned from submitApplication
  const [result, setResult] = useState<SubmitApplicationResult | null>(null);

  // Tracks whether the applicant has confirmed payment transfer
  const [isPaymentConfirmed, setIsPaymentConfirmed] = useState(false);

  // Contract signing states (Step 2)
  const [isContractSigned, setIsContractSigned] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | undefined>();
  const [agreedToContractTerms, setAgreedToContractTerms] = useState(false);
  const [isSigningContract, setIsSigningContract] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("VIETQR");

  const classesQuery = useQuery({
    queryKey: ["public-open-classes"],
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listOpenClasses();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });
  const classes = useMemo(() => classesQuery.data ?? [], [classesQuery.data]);
  const selected = classes.find((c) => c.id === form.classId) ?? null;

  const configQuery = useQuery({
    queryKey: ["public-registration-config", form.classId],
    enabled: Boolean(form.classId),
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.getRegistrationConfig(form.classId);
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });
  const fees = configQuery.data?.fees ?? [];
  const feeAmount =
    fees.find((f) => f.applicantType === form.applicantType)?.feeAmount ??
    selected?.tuitionFee ??
    0;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.classId) return toast.error("Vui lòng chọn khóa học.");
    if (form.fullName.trim().length < 2) return toast.error("Vui lòng nhập họ tên.");
    if (!/^\+?[0-9\s]{8,15}$/.test(form.phone)) return toast.error("Số điện thoại không hợp lệ.");
    if (form.citizenId && !/^[0-9]{9,12}$/.test(form.citizenId.replace(/\s/g, ""))) {
      return toast.error("Số CCCD phải gồm 9–12 chữ số.");
    }

    setSubmitting(true);
    try {
      const repo = getRepositories().trainingRegistration;
      const res = await repo.submitApplication({
        classId: form.classId,
        applicantType: form.applicantType || "STAFF_FEE",
        fullName: form.fullName.trim(),
        gender: form.gender || null,
        dateOfBirth: form.dateOfBirth && form.dateOfBirth.trim() ? form.dateOfBirth.trim() : null,
        citizenId: form.citizenId ? form.citizenId.replace(/\s/g, "") : null,
        citizenIssuedOn:
          form.citizenIssuedOn && form.citizenIssuedOn.trim() ? form.citizenIssuedOn.trim() : null,
        citizenIssuedAt: form.citizenIssuedAt ? form.citizenIssuedAt.trim() : null,
        address: form.address ? form.address.trim() : null,
        organization: form.organization ? form.organization.trim() : null,
        phone: form.phone.replace(/\s/g, ""),
        email: form.email ? form.email.trim() : null,
        note: form.note ? form.note.trim() : null,
      });
      if (!res.ok) {
        const errorMsg =
          res.error.messageKey && !res.error.messageKey.startsWith("errors.")
            ? res.error.messageKey
            : res.error.code === "CONFLICT"
              ? "Số điện thoại hoặc CCCD này đã nộp hồ sơ cho khóa học này trước đó."
              : "Nộp hồ sơ không thành công. Vui lòng kiểm tra lại thông tin.";
        toast.error(errorMsg);
        return;
      }
      const value = res.value;
      setResult(value);

      // If fee is 0, auto-confirm immediately and send confirmation email
      if (value.feeAmount <= 0) {
        setIsPaymentConfirmed(true);
        if (form.email && form.email.trim()) {
          sendPaymentSuccessEmail({
            studentName: form.fullName.trim(),
            studentEmail: form.email.trim(),
            studentPhone: form.phone.replace(/\s/g, ""),
            applicationCode: value.applicationCode,
            className: selected?.name || form.classId,
            classCode: selected?.code,
            tuitionFee: 0,
          })
            .then((sendRes) => {
              if (sendRes.isRealSent) {
                toast.success(`📧 Đã gửi thông tin khóa học tới email: ${form.email}`);
              }
            })
            .catch((err) => console.error("Lỗi khi gửi email:", err));
        }
      }

      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  // TỰ ĐỘNG KIỂM TRA TRẠNG THÁI THANH TOÁN TỪ NGÂN HÀNG (POLLING MỖI 3 GIÂY)
  useEffect(() => {
    if (!result || isPaymentConfirmed || result.feeAmount <= 0) return;

    let active = true;
    const interval = setInterval(async () => {
      try {
        const repo = getRepositories().trainingRegistration;
        const res = await repo.trackApplication(
          result.applicationCode,
          form.phone.replace(/\s/g, ""),
        );
        if (active && res.ok && res.value) {
          const s = res.value.status;
          const ps = res.value.paymentStatus;
          if (s === "PAID" || s === "APPROVED" || ps === "PAID") {
            setIsPaymentConfirmed(true);
            toast.success("🎉 Hệ thống đã nhận được tiền học phí qua Ngân hàng ACB! Xác nhận tự động thành công.");

            // Tự động gửi email thông tin khóa học & biên nhận khi chuyển khoản thành công
            if (form.email && form.email.trim()) {
              sendPaymentSuccessEmail({
                studentName: form.fullName.trim(),
                studentEmail: form.email.trim(),
                studentPhone: form.phone.replace(/\s/g, ""),
                applicationCode: result.applicationCode,
                className: selected?.name || form.classId,
                classCode: selected?.code,
                tuitionFee: result.feeAmount,
              })
                .then((sendRes) => {
                  if (sendRes.isRealSent) {
                    toast.success(`📧 Đã gửi thông tin khóa học & biên nhận tới: ${form.email}`);
                  } else if (sendRes.error) {
                    toast.warning(`⚠️ Chưa gửi được email qua Gmail (${sendRes.error}). Vui lòng kiểm tra lại tài khoản trong Quản trị > Cấu hình Email.`);
                  }
                })
                .catch((err) => console.error("Lỗi khi gửi email:", err));
            }

            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }
      } catch {
        // Continue polling
      }
    }, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [result, isPaymentConfirmed, form.phone, form.email, form.fullName, selected, form.classId]);

  async function handleConfirmPaymentDone() {
    if (!result) return;
    setConfirmingPayment(true);
    try {
      const repo = getRepositories().trainingRegistration;
      await repo.declarePayment(
        result.applicationCode,
        form.phone.replace(/\s/g, ""),
        `Học viên xác nhận đã chuyển khoản học phí qua ${paymentMethod}`,
      );
      setIsPaymentConfirmed(true);
      toast.success("Xác nhận chuyển khoản thành công! Đã ghi nhận hồ sơ.");

      // Gửi email thông tin khóa học & xác nhận thanh toán khi học viên bấm xác nhận
      if (form.email && form.email.trim()) {
        sendPaymentSuccessEmail({
          studentName: form.fullName.trim(),
          studentEmail: form.email.trim(),
          studentPhone: form.phone.replace(/\s/g, ""),
          applicationCode: result.applicationCode,
          className: selected?.name || form.classId,
          classCode: selected?.code,
          tuitionFee: result.feeAmount,
        })
          .then((sendRes) => {
            if (sendRes.isRealSent) {
              toast.success(`📧 Đã gửi thông tin khóa học & biên nhận tới: ${form.email}`);
            } else if (sendRes.error) {
              toast.warning(`⚠️ Chưa gửi được email qua Gmail (${sendRes.error}). Vui lòng kiểm tra lại tài khoản trong Quản trị > Cấu hình Email.`);
            }
          })
          .catch((err) => console.error("Lỗi khi gửi email:", err));
      }

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setIsPaymentConfirmed(true);
      toast.success("Đã ghi nhận chuyển khoản thành công!");
    } finally {
      setConfirmingPayment(false);
    }
  }

  async function handleSignContract() {
    if (!result) return;
    if (!signatureDataUrl) {
      toast.error("Vui lòng vẽ hoặc tải ảnh chữ ký của bạn trước khi tiếp tục.");
      return;
    }
    if (!agreedToContractTerms) {
      toast.error("Vui lòng tích chọn đồng ý với các điều khoản của Hợp đồng.");
      return;
    }

    setIsSigningContract(true);
    try {
      saveSignedContract({
        applicationCode: result.applicationCode,
        classId: form.classId,
        className: selected?.name || form.classId,
        classCode: selected?.code,
        studentName: form.fullName.trim(),
        studentDob: form.dateOfBirth,
        citizenId: form.citizenId,
        citizenIssuedOn: form.citizenIssuedOn,
        citizenIssuedAt: form.citizenIssuedAt,
        organization: form.organization,
        address: form.address,
        phone: form.phone.replace(/\s/g, ""),
        email: form.email,
        targetGroup: APPLICANT_TYPE_LABEL[form.applicantType] || "Học viên tự do",
        durationMonths: 1,
        tuitionFee: result.feeAmount,
        signatureDataUrl: signatureDataUrl,
        signatureType: "CANVAS",
      });

      try {
        const repo = getRepositories().trainingRegistration;
        await repo.setContractSigned(
          result.applicationCode,
          true,
          `Học viên đã ký điện tử lúc ${new Date().toLocaleString("vi-VN")}`,
        );
      } catch {
        // ignore
      }

      setIsContractSigned(true);
      toast.success("🎉 Đã ký Hợp đồng Đào tạo điện tử thành công! Chuyển sang bước thanh toán.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi ghi nhận chữ ký hợp đồng.");
    } finally {
      setIsSigningContract(false);
    }
  }

  // BƯỚC 3: KHI ĐÃ CHUYỂN KHOẢN XONG -> HIỆN THÔNG BÁO TRẠNG THÁI & BIÊN NHẬN HỒ SƠ ĐẦY ĐỦ
  if (result && isPaymentConfirmed) {
    return (
      <PublicPage>
        <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
          {/* Header trạng thái thành công */}
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-6 shadow-sm">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="mt-0.5 size-7 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="space-y-1">
                <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-200">
                  ĐÃ NỘP HỒ SƠ & XÁC NHẬN THANH TOÁN THÀNH CÔNG!
                </h1>
                <p className="text-xs text-muted-foreground">
                  Mã hồ sơ: <strong className="font-mono text-foreground">{result.applicationCode}</strong> · Trạng thái:{" "}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Đã thanh toán ({formatCurrencyVnd(result.feeAmount)})
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Phòng Đào tạo đã tiếp nhận hồ sơ và sẽ liên hệ xếp lớp theo thông tin bạn đã đăng ký.
                </p>
              </div>
            </div>
          </div>

          {/* Phiếu biên nhận hồ sơ điện tử chi tiết */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <FileText className="size-5 text-primary" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Phiếu Xác Nhận Hồ Sơ Đăng Ký
                </h2>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Mã: {result.applicationCode}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-lg bg-muted/30 p-3.5 border">
                <div className="space-y-1">
                  <span className="text-muted-foreground block">Học viên đăng ký:</span>
                  <span className="font-bold text-sm uppercase text-foreground">{form.fullName}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground block">Số điện thoại tra cứu:</span>
                  <span className="font-mono font-bold text-sm text-primary">{form.phone}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground block">Email liên hệ:</span>
                  <span className="font-medium text-foreground">{form.email || "Chưa cung cấp"}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground block">Số CCCD / CMND:</span>
                  <span className="font-mono font-medium text-foreground">{form.citizenId || "Chưa cung cấp"}</span>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-muted-foreground block">Đơn vị công tác / Địa chỉ:</span>
                  <span className="font-medium text-foreground">{form.organization || form.address || "Tự do"}</span>
                </div>
              </div>

              <div className="space-y-2 border rounded-lg p-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Khóa học đăng ký:</span>
                  <span className="font-semibold text-right max-w-[280px]">
                    {selected ? `${selected.code} — ${selected.name}` : "Khóa đào tạo y khoa"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Học phí:</span>
                  <span className="font-bold text-sm text-primary">
                    {result.feeAmount > 0 ? formatCurrencyVnd(result.feeAmount) : "Miễn phí"}
                  </span>
                </div>
                {result.paymentReference && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Mã tham chiếu thanh toán:</span>
                    <span className="font-mono font-bold">{result.paymentReference}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Hợp đồng đào tạo:</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="size-3.5" /> Đã ký kết điện tử
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Tài khoản nhận học phí:</span>
                  <span className="font-mono font-medium">ACB · 44500077 · NGUYEN VAN NAM</span>
                </div>
                <div className="flex justify-between items-center border-t pt-2 mt-2">
                  <span className="text-muted-foreground">Thời gian nộp:</span>
                  <span className="font-medium">{new Date().toLocaleString("vi-VN")}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
              <Link
                to="/dang-ky/hop-dong"
                search={{ code: result.applicationCode, phone: form.phone.replace(/\s/g, "") }}
                className="inline-flex h-9 items-center rounded-md bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 gap-1.5 shadow-sm"
              >
                <FileSignature className="size-3.5" />
                Xem / In Hợp Đồng Đã Ký (A4)
              </Link>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-9"
                onClick={() => window.print()}
              >
                <Printer className="size-3.5" />
                In phiếu xác nhận
              </Button>
              <Link
                to="/dang-ky/tra-cuu"
                className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Search className="mr-1.5 size-3.5" />
                Tra cứu tiến độ hồ sơ
              </Link>
            </div>
          </div>
        </div>
      </PublicPage>
    );
  }

  // BƯỚC 2: KHI NỘP FORM XONG -> KÝ HỢP ĐỒNG ĐÀO TẠO TRỰC TUYẾN
  if (result && !isContractSigned && result.feeAmount > 0) {
    return (
      <PublicPage>
        <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
          {/* Header chỉ dẫn Bước 2 */}
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400 mb-1.5">
                  <FileSignature className="size-3" /> Bước 2/3: Ký Hợp Đồng Đào Tạo
                </span>
                <h1 className="text-base sm:text-lg font-bold text-foreground">
                  Hợp Đồng Đăng Ký Học Đào Tạo Liên Tục Ngành Y Tế
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Học viên: <strong>{form.fullName}</strong> • Mã hồ sơ:{" "}
                  <strong className="font-mono text-foreground">{result.applicationCode}</strong>
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] text-muted-foreground block">Học phí khóa học</span>
                <span className="text-base sm:text-lg font-bold text-primary">
                  {formatCurrencyVnd(result.feeAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Bản văn bản Hợp đồng A4 chuẩn */}
          <ContractDocumentView
            config={getContractConfig()}
            contractData={{
              contractNumber: `${result.applicationCode.replace(/^APP-/, "")}/${getContractConfig().contractNumberPrefix}`,
              studentName: form.fullName,
              studentDob: form.dateOfBirth,
              citizenId: form.citizenId,
              citizenIssuedOn: form.citizenIssuedOn,
              citizenIssuedAt: form.citizenIssuedAt,
              organization: form.organization,
              address: form.address,
              phone: form.phone,
              email: form.email,
              targetGroup: APPLICANT_TYPE_LABEL[form.applicantType] || "Học viên tự do",
              className: selected ? `${selected.code} — ${selected.name}` : form.classId,
              classCode: selected?.code,
              tuitionFee: result.feeAmount,
              durationMonths: 1,
              signatureDataUrl: signatureDataUrl,
            }}
            isSigned={false}
            showActions={false}
          />

          {/* Vùng vẽ Chữ Ký Điện Tử */}
          <div className="p-6 rounded-2xl bg-card border shadow-sm space-y-5">
            <div className="border-b pb-3 space-y-1">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <FileSignature className="size-4 text-primary" />
                Ký Tên Xác Nhận Hợp Đồng (Bên B)
              </h3>
              <p className="text-xs text-muted-foreground">
                Dùng chuột hoặc màn hình cảm ứng để vẽ chữ ký tay của bạn vào ô dưới đây.
              </p>
            </div>

            <SignaturePad
              onSignatureChange={setSignatureDataUrl}
              signerName={form.fullName}
            />

            <div className="p-4 rounded-xl bg-muted/40 border space-y-3">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="agree-contract-step"
                  checked={agreedToContractTerms}
                  onCheckedChange={(c) => setAgreedToContractTerms(c === true)}
                  className="mt-0.5"
                />
                <label
                  htmlFor="agree-contract-step"
                  className="text-xs text-foreground font-medium leading-relaxed cursor-pointer select-none"
                >
                  Tôi cam kết các thông tin khai báo là hoàn toàn chính xác. Tôi đã đọc, hiểu rõ và đồng ý
                  với toàn bộ <strong>8 điều khoản</strong> trong Hợp đồng đào tạo của Bệnh viện Đa khoa
                  Trung ương Cần Thơ.
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsContractSigned(true)}
                className="text-xs text-muted-foreground hover:text-foreground font-medium underline"
              >
                Bỏ qua bước ký & chuyển sang đóng học phí →
              </button>

              <Button
                size="lg"
                onClick={handleSignContract}
                disabled={!signatureDataUrl || !agreedToContractTerms || isSigningContract}
                className="w-full sm:w-auto h-11 px-8 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md gap-2"
              >
                <CheckCircle2 className="size-4" />
                {isSigningContract ? "Đang lưu chữ ký..." : "Ký & Tiếp Tục Thanh Toán"}
              </Button>
            </div>
          </div>
        </div>
      </PublicPage>
    );
  }

  // BƯỚC 3: KHI ĐÃ KÝ HỢP ĐỒNG XONG -> HIỆN MÀN HÌNH CHỜ THANH TOÁN (MÃ QR ACB 44500077)
  if (result && !isPaymentConfirmed) {
    return (
      <PublicPage>
        <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
          {/* Header chỉ dẫn bước thanh toán */}
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary mb-1.5">
                  <Sparkles className="size-3" /> Bước 3/3: Thanh toán học phí
                </span>
                <h1 className="text-base sm:text-lg font-bold text-foreground">
                  Quét mã để chuyển khoản học phí
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Khóa học: <strong>{selected ? selected.name : "Đào tạo liên tục"}</strong> · Học viên: <strong>{form.fullName}</strong>
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] text-muted-foreground block">Học phí cần nộp</span>
                <span className="text-base sm:text-lg font-bold text-primary">
                  {formatCurrencyVnd(result.feeAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Thanh trạng thái tự động lắng nghe giao dịch từ Ngân hàng ACB */}
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-950 dark:text-emerald-200">
            <span className="relative flex size-3 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex size-3 rounded-full bg-emerald-500"></span>
            </span>
            <div className="flex-1">
              <div className="font-semibold flex items-center gap-1.5">
                <span>Hệ thống đang tự động lắng nghe giao dịch chuyển khoản từ Ngân hàng ACB...</span>
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Sau khi chuyển khoản thành công tới STK <strong>44500077</strong>, màn hình sẽ <strong>tự động chuyển sang Phiếu Biên Nhận</strong> trong giây lát.
              </div>
            </div>
          </div>

          {/* Panel đa phương thức thanh toán */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <PaymentMethodPanel
              amount={result.feeAmount}
              reference={result.paymentReference ?? `HP-${result.applicationCode}`}
              applicationCode={result.applicationCode}
              defaultMethod={paymentMethod}
            />

            {/* Nút xác nhận chuyển khoản xong & nút đối soát */}
            <div className="mt-6 space-y-2.5 border-t pt-4">
              <Button
                size="lg"
                className="h-12 w-full text-sm font-semibold gap-2 shadow-sm bg-primary hover:bg-primary/90"
                onClick={handleConfirmPaymentDone}
                disabled={confirmingPayment}
              >
                {confirmingPayment ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Đang kiểm tra và xác nhận giao dịch...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    Tôi đã chuyển khoản xong (Xác nhận hoàn tất)
                  </>
                )}
              </Button>

              <div className="flex justify-between items-center pt-1">
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                >
                  <ArrowLeft className="size-3" /> Sửa lại thông tin cá nhân
                </button>
                <span className="text-[11px] text-muted-foreground">
                  Mã tham chiếu: <code className="font-mono font-semibold">{result.paymentReference}</code>
                </span>
              </div>
            </div>
          </div>
        </div>
      </PublicPage>
    );
  }

  // BƯỚC 1: FORM ĐĂNG KÝ NỘP HỒ SƠ
  return (
    <PublicPage>
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
        <Link
          to="/dang-ky"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Danh sách khóa học
        </Link>

        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Đăng ký nộp hồ sơ trực tuyến</h1>
          <p className="text-sm text-muted-foreground">
            Điền đầy đủ thông tin bên dưới, sau đó chuyển sang bước quét mã thanh toán học phí.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-sm"
        >
          <section className="space-y-2">
            <Label htmlFor="classId">Chọn khóa học *</Label>
            <Select value={form.classId} onValueChange={(v) => set("classId", v)}>
              <SelectTrigger id="classId" className="h-11">
                <SelectValue
                  placeholder={
                    classesQuery.isLoading ? "Đang tải khóa học…" : "-- Chọn khóa học --"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} — {c.name}
                    {c.tuitionFee > 0 ? ` (${formatCurrencyVnd(c.tuitionFee)})` : " (Miễn phí)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </section>

          {selected ? (
            <section className="space-y-2 rounded-lg border border-border bg-muted/40 p-4 text-sm">
              <div className="font-semibold text-foreground">{selected.name}</div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-4">
                <div>
                  <span className="block text-muted-foreground">Mã khóa:</span>
                  <span className="font-medium text-foreground">{selected.code}</span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Hình thức:</span>
                  <span className="font-medium text-foreground">{selected.mode}</span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Khai giảng:</span>
                  <span className="font-medium text-foreground">{formatDateVn(selected.startDate)}</span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Học phí chuẩn:</span>
                  <span className="font-semibold text-primary">
                    {selected.tuitionFee > 0 ? formatCurrencyVnd(selected.tuitionFee) : "Miễn phí"}
                  </span>
                </div>
              </div>
            </section>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Họ và tên *" id="fullName">
              <Input
                id="fullName"
                required
                className="h-11"
                placeholder="VD: Nguyễn Văn Nam"
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                autoComplete="name"
              />
            </Field>

            <Field label="Giới tính" id="gender">
              <Select
                value={form.gender}
                onValueChange={(v) => set("gender", v as FormState["gender"])}
              >
                <SelectTrigger id="gender" className="h-11">
                  <SelectValue placeholder="-- Chọn giới tính --" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Nam</SelectItem>
                  <SelectItem value="FEMALE">Nữ</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Ngày sinh" id="dateOfBirth">
              <Input
                id="dateOfBirth"
                type="date"
                className="h-11"
                value={form.dateOfBirth}
                onChange={(e) => set("dateOfBirth", e.target.value)}
              />
            </Field>

            <Field label="Số CCCD / CMND" id="citizenId">
              <Input
                id="citizenId"
                className="h-11 font-mono"
                placeholder="12 chữ số"
                maxLength={12}
                value={form.citizenId}
                onChange={(e) => set("citizenId", e.target.value)}
              />
            </Field>

            <Field label="Số điện thoại *" id="phone">
              <Input
                id="phone"
                required
                type="tel"
                inputMode="tel"
                className="h-11 font-mono font-medium"
                placeholder="VD: 0912345678"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
              />
            </Field>

            <Field label="Email" id="email">
              <Input
                id="email"
                type="email"
                className="h-11"
                placeholder="VD: nam@example.com"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
              />
            </Field>

            <Field label="Đơn vị công tác / Trường học" id="organization" full>
              <Input
                id="organization"
                className="h-11"
                placeholder="VD: Bệnh viện Đa khoa Tỉnh / Đại học Y Dược"
                value={form.organization}
                onChange={(e) => set("organization", e.target.value)}
              />
            </Field>

            <Field label="Ghi chú thêm" id="note" full>
              <Textarea
                id="note"
                rows={2}
                placeholder="Thông tin ghi chú thêm cho Phòng Đào tạo (nếu có)"
                value={form.note}
                onChange={(e) => set("note", e.target.value)}
              />
            </Field>

            {feeAmount > 0 ? (
              <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4 sm:col-span-2">
                <div>
                  <Label className="text-sm font-semibold">Chọn phương thức thanh toán dự kiến</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Học phí: <strong className="text-primary">{formatCurrencyVnd(feeAmount)}</strong>. Bạn sẽ thực hiện quét mã hoặc chuyển khoản ở bước tiếp theo:
                  </p>
                </div>
                <PaymentMethodPicker value={paymentMethod} onChange={setPaymentMethod} />
              </div>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="h-12 w-full text-base font-semibold shadow-sm" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Đang nộp hồ sơ…
              </>
            ) : feeAmount > 0 ? (
              "Tiếp tục chuyển sang bước thanh toán →"
            ) : (
              "Nộp hồ sơ trực tuyến"
            )}
          </Button>
        </form>
      </div>
    </PublicPage>
  );
}

function Field({
  label,
  id,
  full,
  children,
}: {
  label: string;
  id: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-2 ${full ? "sm:col-span-2" : ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
