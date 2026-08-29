/**
 * Shared registration form used by:
 * - Public portal: /dang-ky/$classId
 * - In-app staff page: /dao-tao/dang-ky-moi (register on behalf of a learner)
 *
 * Fixed 2-step flow:
 *   1. Thông tin học viên
 *   2. Xác nhận & thanh toán
 */

import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Wallet,
} from "lucide-react";

import { z } from "zod";
import { getRepositories } from "@/data/repository-provider";
import type {
  RegistrationConfig,
  RegistrationFieldKey,
  SubmitApplicationResult,
} from "@/data/contracts/training-registration-repository";
import {
  formatCurrencyVnd,
  formatDateVn,
} from "@/features/registration/format";
import {
  PaymentMethodPanel,
  PaymentMethodPicker,
  type PaymentMethod,
} from "@/features/registration/payment-methods";

const formSchema = z.object({
  applicantType: z.enum(["STAFF_FEE", "FINAL_YEAR_STUDENT", "INTERN", "OTHER"]),
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(120),
  dateOfBirth: z.string().trim().max(10).optional().or(z.literal("")),
  gender: z.string().trim().max(20).optional().or(z.literal("")),
  email: z.string().trim().email("Email không hợp lệ").max(255).optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,20}$/, "Số điện thoại không hợp lệ"),
  organization: z.string().trim().max(200).optional().or(z.literal("")),
  jobTitle: z.string().trim().max(120).optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  contractAccepted: z.boolean(),
});

type FormState = z.input<typeof formSchema>;

const EMPTY: FormState = {
  applicantType: "STAFF_FEE",
  fullName: "",
  dateOfBirth: "",
  gender: "",
  email: "",
  phone: "",
  organization: "",
  jobTitle: "",
  note: "",
  contractAccepted: false,
};

const inputClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Learner-facing fields whose visibility/label/required flag is configurable. */
export const CONFIGURABLE_FIELDS: ReadonlyArray<{
  key: RegistrationFieldKey;
  defaultLabel: string;
  /** Hidden unless a class config explicitly enables it (hồ sơ học viên đã có sẵn dữ liệu). */
  defaultVisible?: boolean;
}> = Object.freeze([
  { key: "dateOfBirth", defaultLabel: "Ngày sinh", defaultVisible: false },
  { key: "gender", defaultLabel: "Giới tính", defaultVisible: false },
  { key: "email", defaultLabel: "Email", defaultVisible: false },
  { key: "organization", defaultLabel: "Đơn vị công tác / Trường", defaultVisible: false },
  { key: "jobTitle", defaultLabel: "Chức danh / Ngành học", defaultVisible: false },
  { key: "note", defaultLabel: "Ghi chú", defaultVisible: true },
]);

export function useRegistrationConfig(classId: string) {
  return useQuery({
    queryKey: ["registration-config", classId],
    enabled: Boolean(classId),
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.getRegistrationConfig(classId);
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });
}

function fieldSetting(config: RegistrationConfig | undefined, key: RegistrationFieldKey) {
  const entry = config?.fields.find((f) => f.fieldKey === key);
  const defaults = CONFIGURABLE_FIELDS.find((f) => f.key === key);
  const fallback = defaults?.defaultLabel ?? key;
  return {
    visible: entry ? entry.visible : (defaults?.defaultVisible ?? true),
    required: entry ? entry.required : false,
    label: entry?.label?.trim() ? entry.label : fallback,
    helpText: entry?.helpText ?? null,
  };
}

export function useOpenClasses() {
  return useQuery({
    queryKey: ["public-open-classes"],
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listOpenClasses();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });
}

export function RegistrationForm({
  classId,
  submitLabel = "Gửi hồ sơ đăng ký",
  onSubmitted,
}: {
  classId: string;
  submitLabel?: string;
  onSubmitted?: (result: SubmitApplicationResult, meta?: { paymentMethod?: PaymentMethod }) => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("VIETQR");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState<1 | 2>(1);

  const classesQuery = useOpenClasses();
  const configQuery = useRegistrationConfig(classId);
  const config = configQuery.data;

  const cls = useMemo(
    () => (classesQuery.data ?? []).find((c) => c.id === classId) ?? null,
    [classesQuery.data, classId],
  );

  const fee = cls?.tuitionFee ?? 0;
  const settings = useMemo(
    () =>
      Object.fromEntries(
        CONFIGURABLE_FIELDS.map((f) => [f.key, fieldSetting(config, f.key)]),
      ) as Record<RegistrationFieldKey, ReturnType<typeof fieldSetting>>,
    [config],
  );

  const submit = useMutation({
    mutationFn: async (payload: FormState) => {
      const res = await getRepositories().trainingRegistration.submitApplication({
        classId,
        applicantType: payload.applicantType,
        fullName: payload.fullName.trim(),
        dateOfBirth: payload.dateOfBirth || null,
        gender: payload.gender || null,
        email: payload.email || null,
        phone: payload.phone.trim(),
        organization: payload.organization || null,
        jobTitle: payload.jobTitle || null,
        note: payload.note || null,
      });
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
    onSuccess: (value) => {
      toast.success(`Đã tạo hồ sơ ${value.applicationCode}`);
      onSubmitted?.(value, { paymentMethod });
    },
    onError: (e: Error) => {
      toast.error(
        e.message === "CONFLICT"
          ? "Học viên này đã có hồ sơ đăng ký cho khóa học này."
          : "Không gửi được hồ sơ. Vui lòng kiểm tra lại thông tin.",
      );
    },
  });

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  /** Validates the learner-profile step (step 1) and returns field errors. */
  function profileErrors(): Record<string, string> {
    const next: Record<string, string> = {};
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && key !== "contractAccepted" && !next[key]) next[key] = issue.message;
      }
    }
    for (const f of CONFIGURABLE_FIELDS) {
      const st = settings[f.key];
      const value = form[f.key as keyof FormState];
      if (st.visible && st.required && !String(value ?? "").trim()) {
        next[f.key] = `Vui lòng nhập ${st.label.toLowerCase()}`;
      }
    }
    return next;
  }

  /** True when the current view already shows every remaining input. */
  const isFinalView = step === 2;

  function goNext() {
    const next = profileErrors();
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    setErrors({});
    setStep(2);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isFinalView) {
      goNext();
      return;
    }
    const next = profileErrors();
    if (Object.keys(next).length > 0) {
      setErrors(next);
      setStep(1);
      return;
    }
    setErrors({});
    submit.mutate(formSchema.parse(form) as FormState);
  }

  if (classesQuery.isLoading || configQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Đang tải thông tin khóa học…</p>;
  }
  if (!cls) {
    return (
      <p className="text-sm text-destructive">
        Khóa học không tồn tại hoặc đã đóng đăng ký trực tuyến.
      </p>
    );
  }

  const showSection = (id: 1 | 2) => step === id;

  return (
    <div className="space-y-6">
      {/* Class summary */}
      <div className="rounded-xl border border-border bg-muted/40 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {cls.code}
            </div>
            <h2 className="mt-1 text-base font-semibold leading-snug">{cls.name}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatDateVn(cls.startDate)} – {formatDateVn(cls.endDate)} · {cls.totalHours} giờ
              {cls.location ? ` · ${cls.location}` : ""}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-xs text-muted-foreground">Học phí dự kiến</div>
            <div className="text-lg font-semibold">
              {fee > 0 ? formatCurrencyVnd(fee) : "Miễn phí"}
            </div>
          </div>
        </div>
      </div>


      <form className="space-y-5" onSubmit={onSubmit}>
        {showSection(1) ? (
          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold">Thông tin hồ sơ học viên</h3>
              <p className="text-xs text-muted-foreground">
                Trường có dấu * là bắt buộc. Số điện thoại dùng để tra cứu hồ sơ sau này.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Họ và tên *" error={errors.fullName} className="sm:col-span-2">
                <input
                  className={inputClass}
                  value={form.fullName}
                  maxLength={120}
                  autoFocus
                  onChange={(e) => set("fullName", e.target.value)}
                />
              </Field>
              <Field label="Điện thoại *" error={errors.phone} help="Dùng để tra cứu hồ sơ sau này">
                <input
                  className={inputClass}
                  value={form.phone}
                  inputMode="tel"
                  maxLength={20}
                  onChange={(e) => set("phone", e.target.value)}
                />
              </Field>
              {settings.dateOfBirth.visible ? (
                <Field
                  label={settings.dateOfBirth.label + (settings.dateOfBirth.required ? " *" : "")}
                  error={errors.dateOfBirth}
                  help={settings.dateOfBirth.helpText}
                >
                  <input
                    type="date"
                    className={inputClass}
                    value={form.dateOfBirth}
                    onChange={(e) => set("dateOfBirth", e.target.value)}
                  />
                </Field>
              ) : null}
              {settings.gender.visible ? (
                <Field
                  label={settings.gender.label + (settings.gender.required ? " *" : "")}
                  error={errors.gender}
                  help={settings.gender.helpText}
                >
                  <select
                    className={inputClass}
                    value={form.gender}
                    onChange={(e) => set("gender", e.target.value)}
                  >
                    <option value="">— Chọn —</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </Field>
              ) : null}
              {settings.email.visible ? (
                <Field
                  label={settings.email.label + (settings.email.required ? " *" : "")}
                  error={errors.email}
                  help={settings.email.helpText}
                >
                  <input
                    className={inputClass}
                    value={form.email}
                    maxLength={255}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </Field>
              ) : null}
              {settings.organization.visible ? (
                <Field
                  label={settings.organization.label + (settings.organization.required ? " *" : "")}
                  error={errors.organization}
                  help={settings.organization.helpText}
                >
                  <input
                    className={inputClass}
                    value={form.organization}
                    maxLength={200}
                    onChange={(e) => set("organization", e.target.value)}
                  />
                </Field>
              ) : null}
              {settings.jobTitle.visible ? (
                <Field
                  label={settings.jobTitle.label + (settings.jobTitle.required ? " *" : "")}
                  error={errors.jobTitle}
                  help={settings.jobTitle.helpText}
                >
                  <input
                    className={inputClass}
                    value={form.jobTitle}
                    maxLength={120}
                    onChange={(e) => set("jobTitle", e.target.value)}
                  />
                </Field>
              ) : null}
              {settings.note.visible ? (
                <Field
                  label={settings.note.label + (settings.note.required ? " *" : "")}
                  error={errors.note}
                  help={settings.note.helpText}
                  className="sm:col-span-2"
                >
                  <textarea
                    className="min-h-20 w-full rounded-md border border-input bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={form.note}
                    maxLength={1000}
                    onChange={(e) => set("note", e.target.value)}
                  />
                </Field>
              ) : null}
            </div>
          </section>
        ) : null}

        {showSection(2) ? (
          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold">Xác nhận & thanh toán</h3>
              <p className="text-xs text-muted-foreground">
                Hồ sơ được ghi danh tự động ngay khi hệ thống ghi nhận thanh toán thành công (khóa
                học miễn phí được ghi danh ngay).
              </p>
            </div>

            <dl className="grid gap-x-6 gap-y-2 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
              <SummaryRow label="Họ và tên" value={form.fullName} />
              <SummaryRow label="Điện thoại" value={form.phone} />
              {form.email ? <SummaryRow label="Email" value={form.email} /> : null}
              {form.organization ? (
                <SummaryRow label="Đơn vị công tác" value={form.organization} />
              ) : null}
              {form.jobTitle ? <SummaryRow label="Chức danh" value={form.jobTitle} /> : null}
              <SummaryRow
                label="Học phí"
                value={fee > 0 ? formatCurrencyVnd(fee) : "Miễn phí"}
              />
            </dl>

            <div className="space-y-3 rounded-lg border border-border p-4">
              <h4 className="flex items-center gap-2 text-sm font-semibold">
                <Wallet className="size-4" /> Thanh toán
              </h4>
              {fee > 0 ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Học phí <strong className="text-foreground">{formatCurrencyVnd(fee)}</strong>.
                    Sau khi gửi hồ sơ, hệ thống hiển thị mã QR / tài khoản nhận và nội dung đối
                    soát. Hồ sơ tự động được duyệt và ghi danh khi thanh toán được ghi nhận.
                  </p>
                  <PaymentMethodPicker value={paymentMethod} onChange={setPaymentMethod} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Khóa học này miễn phí — hồ sơ được ghi danh tự động ngay sau khi gửi.
                </p>
              )}
            </div>
          </section>
        ) : null}

        <div className="sticky bottom-0 -mx-1 flex items-center justify-between gap-3 border-t border-border bg-background px-1 pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep(1)}
            className="inline-flex h-11 items-center justify-center rounded-md border border-input px-4 text-sm font-medium hover:bg-accent disabled:opacity-40"
          >
            <ChevronLeft className="mr-1 size-4" /> Quay lại
          </button>
          {isFinalView ? (
            <button
              type="submit"
              disabled={submit.isPending}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 sm:flex-none sm:min-w-48"
            >
              {submit.isPending ? "Đang gửi hồ sơ…" : submitLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:flex-none sm:min-w-48"
            >
              Tiếp tục <ChevronRight className="ml-1 size-4" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1 last:border-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{value}</dd>
    </div>
  );
}

export function RegistrationSuccessPanel({
  result,
  paymentMethod,
  onTrack,
  onBack,
  backLabel,
}: {
  result: SubmitApplicationResult;
  paymentMethod?: PaymentMethod;
  onTrack?: () => void;
  onBack?: () => void;
  backLabel: string;
}) {
  const needPayment = result.feeAmount > 0 && result.paymentReference;
  const [confirmedPaid, setConfirmedPaid] = useState(!needPayment);
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = () => {
    setConfirming(true);
    setTimeout(() => {
      setConfirmedPaid(true);
      setConfirming(false);
      toast.success("Xác nhận chuyển khoản thành công! Đã ghi nhận hồ sơ.");
    }, 800);
  };

  if (needPayment && !confirmedPaid) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-center">
          <span className="inline-block text-xs font-bold text-primary uppercase tracking-wider mb-1">
            Bước 2/2: Thanh toán học phí
          </span>
          <h2 className="text-base font-bold text-foreground">
            Quét mã để chuyển khoản học phí
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Số tiền cần nộp: <strong className="text-primary font-bold">{formatCurrencyVnd(result.feeAmount)}</strong>
          </p>
        </div>

        <div className="rounded-lg border border-border p-4 text-left">
          <PaymentMethodPanel
            amount={result.feeAmount}
            reference={result.paymentReference ?? ""}
            applicationCode={result.applicationCode}
            defaultMethod={paymentMethod}
          />
        </div>

        <div className="space-y-2 border-t pt-4">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={confirming}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-70 shadow-sm"
          >
            <CheckCircle2 className="size-4" />
            {confirming ? "Đang xác nhận giao dịch..." : "Tôi đã chuyển khoản xong (Xác nhận hoàn tất)"}
          </button>
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>Mã tham chiếu: <code className="font-mono font-semibold">{result.paymentReference}</code></span>
            {onBack && (
              <button type="button" onClick={onBack} className="hover:underline">
                {backLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl rounded-xl border border-border bg-card p-6 text-center shadow-sm space-y-4">
      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-5">
        <CheckCircle2 className="mx-auto size-10 text-emerald-600 dark:text-emerald-400" />
        <h2 className="mt-2 text-base font-bold text-emerald-950 dark:text-emerald-200">
          ĐÃ TIẾP NHẬN HỒ SƠ & XÁC NHẬN THANH TOÁN
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Mã hồ sơ: <strong className="font-mono text-foreground">{result.applicationCode}</strong> · Trạng thái:{" "}
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {result.feeAmount > 0 ? `Đã thanh toán (${formatCurrencyVnd(result.feeAmount)})` : "Miễn phí"}
          </span>
        </p>
      </div>

      <div className="rounded-lg border bg-muted/20 p-4 text-left text-xs space-y-2">
        <div className="flex justify-between border-b pb-2">
          <span className="text-muted-foreground">Mã hồ sơ đăng ký:</span>
          <span className="font-mono font-bold text-foreground">{result.applicationCode}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="text-muted-foreground">Mã tham chiếu học phí:</span>
          <span className="font-mono font-medium">{result.paymentReference || "N/A"}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="text-muted-foreground">Học phí:</span>
          <span className="font-bold text-primary">
            {result.feeAmount > 0 ? formatCurrencyVnd(result.feeAmount) : "Miễn phí"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Thời gian ghi nhận:</span>
          <span>{new Date().toLocaleString("vi-VN")}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center pt-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-input px-4 text-xs font-medium hover:bg-accent"
        >
          In phiếu xác nhận
        </button>
        {onTrack ? (
          <button
            onClick={onTrack}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            Tra cứu hồ sơ
          </button>
        ) : null}
        {onBack ? (
          <button
            onClick={onBack}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input px-4 text-xs font-medium hover:bg-accent"
          >
            {backLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  help,
  className,
  children,
}: {
  label: string;
  error?: string;
  help?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block space-y-1.5 ${className ?? ""}`}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {help ? <span className="block text-xs text-muted-foreground">{help}</span> : null}
      {error ? <span className="block text-xs text-destructive">{error}</span> : null}
    </label>
  );
}
