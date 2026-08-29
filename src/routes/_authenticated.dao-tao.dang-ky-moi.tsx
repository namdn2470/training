import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Inbox,
  MapPin,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getRepositories } from "@/data/repository-provider";
import type {
  ApplicationRecord,
  SubmitApplicationResult,
} from "@/data/contracts/training-registration-repository";
import type { PaymentMethod } from "@/features/registration/payment-methods";
import { PaymentMethodPanel } from "@/features/registration/payment-methods";
import {
  RegistrationForm,
  useOpenClasses,
} from "@/features/registration/registration-form";
import {
  APPLICANT_TYPE_LABEL,
  APPLICATION_STATUS_COLOR,
  APPLICATION_STATUS_LABEL,
  formatCurrencyVnd,
  formatDateVn,
} from "@/features/registration/format";
import { usePermissionState } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";
import { PermissionDenied } from "@/components/shared/states/PermissionDenied";

export const Route = createFileRoute("/_authenticated/dao-tao/dang-ky-moi")({
  head: () => ({ meta: [{ title: "Đăng ký khóa học — Quản lý đào tạo MobiFone" }] }),
  component: Page,
});

type Step = "CATALOG" | "FORM" | "DONE";

function useApplications(enabled: boolean) {
  return useQuery({
    queryKey: ["training-applications"],
    enabled,
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listApplications();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });
}

function Page() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { evaluator, isResolving } = usePermissionState();
  const canManage = evaluator.hasPermission(PERMISSIONS.ENROLLMENT_MANAGE);

  const classesQuery = useOpenClasses();
  const classes = useMemo(() => classesQuery.data ?? [], [classesQuery.data]);

  const [step, setStep] = useState<Step>("CATALOG");
  const [classId, setClassId] = useState("");
  const [result, setResult] = useState<SubmitApplicationResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | undefined>(undefined);
  const [reviewing, setReviewing] = useState<ApplicationRecord | null>(null);

  const applicationsQuery = useApplications(canManage && step === "DONE");
  const applications = applicationsQuery.data ?? [];

  const selectedClass = classes.find((c) => c.id === classId) ?? null;

  if (isResolving) {
    return <p className="text-sm text-muted-foreground">Đang kiểm tra quyền truy cập…</p>;
  }
  if (!canManage) return <PermissionDenied />;

  return (
    <div className="space-y-6">
      <PageHeader title="Đăng ký khóa học" />
      <p className="-mt-4 text-sm text-muted-foreground">
        Cán bộ đào tạo nhập hồ sơ hộ học viên. Hồ sơ tạo ở đây chảy vào cùng danh sách tiếp nhận
        như đăng ký trực tuyến (ký hợp đồng, thanh toán, duyệt ghi danh).
      </p>

      <Steps step={step} />

      {step === "CATALOG" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Khóa học đang mở đăng ký</h2>
          </div>

          {classesQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Đang tải danh sách khóa học…</p>
          ) : classes.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-10 text-center text-sm text-muted-foreground">
                <Inbox className="size-6" />
                Không có khóa học mới.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {classes.map((c) => {
                const full = c.quota > 0 && c.registered >= c.quota;
                return (
                  <Card key={c.id} className="flex flex-col">
                    <CardContent className="flex flex-1 flex-col gap-3 p-5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">{c.code}</span>
                        <Badge variant={full ? "secondary" : "outline"}>
                          {full ? "Đã đủ chỉ tiêu" : "Đang mở"}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-semibold leading-snug">{c.name}</h3>
                      <ul className="space-y-1.5 text-xs text-muted-foreground">
                        <li className="flex items-center gap-2">
                          <CalendarDays className="size-3.5" />
                          {formatDateVn(c.startDate)} – {formatDateVn(c.endDate)} · {c.totalHours} giờ
                        </li>
                        {c.location ? (
                          <li className="flex items-center gap-2">
                            <MapPin className="size-3.5" />
                            {c.location}
                          </li>
                        ) : null}
                        <li className="flex items-center gap-2">
                          <Users className="size-3.5" />
                          {c.registered}/{c.quota > 0 ? c.quota : "—"} học viên
                        </li>
                      </ul>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <span className="text-sm font-semibold">
                          {c.tuitionFee > 0 ? formatCurrencyVnd(c.tuitionFee) : "Miễn phí"}
                        </span>
                        <Button
                          size="sm"
                          disabled={full}
                          onClick={() => {
                            setClassId(c.id);
                            setResult(null);
                            setStep("FORM");
                          }}
                        >
                          Đăng ký
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {step === "FORM" && classId ? (
        <div className="mx-auto w-full max-w-2xl space-y-4">
          <button
            type="button"
            onClick={() => setStep("CATALOG")}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Chọn khóa học khác
          </button>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <RegistrationForm
              key={classId}
              classId={classId}
              submitLabel="Tạo hồ sơ đăng ký"
              onSubmitted={(value, meta) => {
                setPaymentMethod(meta?.paymentMethod);
                setResult(value);
                setStep("DONE");
                void queryClient.invalidateQueries({ queryKey: ["training-applications"] });
              }}
            />
          </div>
        </div>
      ) : null}

      {step === "DONE" ? (
        <section className="space-y-4">
          {result ? (
            <Card className="border-success/40 bg-success/5">
              <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 text-success" />
                  <div>
                    <p className="text-sm font-semibold">
                      Đã tạo hồ sơ {result.applicationCode}
                      {selectedClass ? ` — ${selectedClass.name}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Học phí{" "}
                      {result.feeAmount > 0 ? formatCurrencyVnd(result.feeAmount) : "miễn phí"} ·
                      Trạng thái {APPLICATION_STATUS_LABEL[result.status]}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setResult(null);
                      setClassId("");
                      setStep("CATALOG");
                    }}
                  >
                    Đăng ký hồ sơ khác
                  </Button>
                  <Button size="sm" onClick={() => navigate({ to: "/dao-tao/lop" })}>
                    Sang xử lý hồ sơ
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {result && result.feeAmount > 0 && result.paymentReference ? (
            <Card>
              <CardContent className="space-y-3 p-5">
                <h3 className="text-sm font-semibold">Hướng dẫn thanh toán</h3>
                <PaymentMethodPanel
                  amount={result.feeAmount}
                  reference={result.paymentReference}
                  applicationCode={result.applicationCode}
                  defaultMethod={paymentMethod}
                />
              </CardContent>
            </Card>
          ) : null}

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Danh sách hồ sơ đã đăng ký</h2>
          </div>

          <Card>
            <CardContent className="p-0">
              {applicationsQuery.isLoading ? (
                <p className="p-5 text-sm text-muted-foreground">Đang tải hồ sơ…</p>
              ) : applications.length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">Chưa có hồ sơ nào.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {applications.slice(0, 20).map((a) => (
                    <li
                      key={a.id}
                      className={`flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between ${
                        result && a.code === result.applicationCode ? "bg-success/5" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {a.fullName}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            · {a.code}
                          </span>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {a.classCode ? `${a.classCode} — ` : ""}
                          {a.className ?? "—"} · {APPLICANT_TYPE_LABEL[a.applicantType]} ·{" "}
                          {a.feeAmount > 0 ? formatCurrencyVnd(a.feeAmount) : "Miễn phí"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={APPLICATION_STATUS_COLOR[a.status]}>
                          {APPLICATION_STATUS_LABEL[a.status]}
                        </Badge>
                        <Button variant="outline" size="sm" onClick={() => setReviewing(a)}>
                          Xem lại
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}

      <Dialog open={Boolean(reviewing)} onOpenChange={(open) => !open && setReviewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Hồ sơ {reviewing?.code}</DialogTitle>
          </DialogHeader>
          {reviewing ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Row label="Học viên" value={reviewing.fullName} />
              <Row label="Điện thoại" value={reviewing.phone ?? "—"} />
              <Row label="Email" value={reviewing.email ?? "—"} />
              <Row label="Nhóm đối tượng" value={APPLICANT_TYPE_LABEL[reviewing.applicantType]} />
              <Row
                label="Khóa học"
                value={`${reviewing.classCode ? reviewing.classCode + " — " : ""}${reviewing.className ?? "—"}`}
                full
              />
              <Row label="Đơn vị công tác" value={reviewing.organization ?? "—"} />
              <Row label="Chức danh" value={reviewing.jobTitle ?? "—"} />
              <Row
                label="Học phí"
                value={
                  reviewing.feeAmount > 0 ? formatCurrencyVnd(reviewing.feeAmount) : "Miễn phí"
                }
              />
              <Row label="Trạng thái" value={APPLICATION_STATUS_LABEL[reviewing.status]} />
              <Row label="Ngày nộp" value={formatDateVn(reviewing.createdAt)} />
              <Row label="Mã thanh toán" value={reviewing.paymentReference ?? "—"} />
              <Row label="Ghi chú" value={reviewing.note ?? "—"} full />
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const items: Array<{ key: Step; label: string }> = [
    { key: "CATALOG", label: "1. Chọn khóa học" },
    { key: "FORM", label: "2. Nhập hồ sơ" },
    { key: "DONE", label: "3. Danh sách đăng ký" },
  ];
  const activeIndex = items.findIndex((i) => i.key === step);
  return (
    <ol className="flex flex-wrap gap-2 text-xs">
      {items.map((item, index) => (
        <li
          key={item.key}
          className={`rounded-full border px-3 py-1.5 ${
            index === activeIndex
              ? "border-primary bg-primary/10 font-medium text-primary"
              : index < activeIndex
                ? "border-border text-muted-foreground"
                : "border-dashed border-border text-muted-foreground"
          }`}
        >
          {item.label}
        </li>
      ))}
    </ol>
  );
}
