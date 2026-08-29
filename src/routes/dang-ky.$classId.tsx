import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { SubmitApplicationResult } from "@/data/contracts/training-registration-repository";
import type { PaymentMethod } from "@/features/registration/payment-methods";
import {
  RegistrationForm,
  RegistrationSuccessPanel,
} from "@/features/registration/registration-form";

export const Route = createFileRoute("/dang-ky/$classId")({
  head: () => ({
    meta: [
      { title: "Nộp hồ sơ đăng ký khóa đào tạo — MobiFone" },
      {
        name: "description",
        content:
          "Điền thông tin học viên, xác nhận hợp đồng đào tạo và thanh toán học phí trực tuyến để hoàn tất hồ sơ đăng ký.",
      },
      { property: "og:title", content: "Nộp hồ sơ đăng ký khóa đào tạo — MobiFone" },
      {
        property: "og:description",
        content: "Đăng ký khóa đào tạo trực tuyến: hồ sơ, hợp đồng và thanh toán học phí.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegistrationFormPage,
});

function RegistrationFormPage() {
  const { classId } = Route.useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState<SubmitApplicationResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | undefined>(undefined);

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        {result ? (
          <RegistrationSuccessPanel
            result={result}
            paymentMethod={paymentMethod}
            onTrack={() => navigate({ to: "/dang-ky/tra-cuu" })}
            backLabel="Về danh sách khóa học"
            onBack={() => navigate({ to: "/dang-ky" })}
          />
        ) : (
          <>
            <Link
              to="/dang-ky"
              className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" /> Danh sách khóa học
            </Link>
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <RegistrationForm
                classId={classId}
                onSubmitted={(value, meta) => {
                  setPaymentMethod(meta?.paymentMethod);
                  setResult(value);
                }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
