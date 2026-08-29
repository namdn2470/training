import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useTranslation } from "react-i18next";
import { BadgeCheck, HeartPulse, ShieldQuestion, Ban, Clock } from "lucide-react";
import { getRepositories } from "@/data/repository-provider";
import type { CertificateVerification } from "@/data/contracts";

export const Route = createFileRoute("/certificate/verify/$code")({
  component: CertificateVerifyPage,
});

type VerifyRow = {
  code: string;
  status: string;
  issued_at: string;
  expire_at: string | null;
  revoked_at: string | null;
  verification_hash: string;
  student_name: string;
  student_code: string;
  class_code: string;
  class_name: string;
  tenant_name: string;
};

function toRow(v: CertificateVerification): VerifyRow {
  return {
    code: v.code,
    status: v.status,
    issued_at: v.issuedAt,
    expire_at: v.expireAt,
    revoked_at: v.revokedAt,
    verification_hash: v.verificationHash,
    student_name: v.studentName,
    student_code: v.studentCode,
    class_code: v.classCode,
    class_name: v.className,
    tenant_name: v.tenantName,
  };
}

function CertificateVerifyPage() {
  const { t } = useTranslation();
  const { code } = Route.useParams();

  const q = useQuery({
    queryKey: ["cert-verify", code],
    queryFn: async () => {
      const res = await getRepositories().certificateVerification.verifyByCode(code);
      if (!res.ok) throw new Error(res.error.code);
      return res.value ? toRow(res.value) : null;
    },
  });

  const record = q.data;
  const now = Date.now();
  const expired = record?.expire_at ? new Date(record.expire_at).getTime() < now : false;
  const revoked = record?.status === "REVOKED";
  const valid = !!record && !revoked && !expired;

  const [qr, setQr] = useState<string>("");
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/certificate/verify/${code}`;
    QRCode.toDataURL(url, { width: 240, margin: 1, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(""));
  }, [code]);

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 flex items-center gap-3">
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <HeartPulse className="size-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">{t("app.name")}</div>
            <div className="text-xs text-muted-foreground">
              {t("certificate.verifyTitle", "Xác thực chứng nhận")}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs text-muted-foreground">
                {t("certificate.code", "Mã chứng nhận")}
              </div>
              <div className="mt-1 font-mono text-base font-semibold">{code}</div>
            </div>
            {qr && (
              <div className="text-center">
                <img
                  src={qr}
                  alt="QR xác thực"
                  className="size-24 rounded border border-border bg-white p-1"
                />
                <div className="mt-1 text-[10px] text-muted-foreground">Quét để xác thực</div>
              </div>
            )}
          </div>

          <div className="mt-5">
            {q.isLoading && <div className="text-sm text-muted-foreground">Đang xác thực...</div>}
            {!q.isLoading && !record && (
              <div className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-3">
                <ShieldQuestion className="mt-0.5 size-5 text-muted-foreground" />
                <div className="text-sm">
                  <div className="font-semibold">Không tìm thấy chứng nhận</div>
                  <div className="mt-1 text-muted-foreground">Mã không tồn tại hoặc đã bị xoá.</div>
                </div>
              </div>
            )}
            {record && (
              <div
                className={`flex items-start gap-3 rounded-md border p-3 ${
                  valid
                    ? "border-success/40 bg-success/5"
                    : revoked
                      ? "border-destructive/40 bg-destructive/5"
                      : "border-warning/40 bg-warning/5"
                }`}
              >
                {valid ? (
                  <BadgeCheck className="mt-0.5 size-5 text-success" />
                ) : revoked ? (
                  <Ban className="mt-0.5 size-5 text-destructive" />
                ) : (
                  <Clock className="mt-0.5 size-5 text-warning" />
                )}
                <div className="text-sm w-full">
                  <div className="font-semibold">
                    {valid
                      ? "Chứng nhận có hiệu lực"
                      : revoked
                        ? "Chứng nhận đã bị thu hồi"
                        : "Chứng nhận đã hết hạn"}
                  </div>
                  <dl className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-xs">
                    <dt className="text-muted-foreground">Học viên</dt>
                    <dd className="col-span-2">
                      {record.student_name}{" "}
                      <span className="font-mono text-muted-foreground">
                        ({record.student_code})
                      </span>
                    </dd>
                    <dt className="text-muted-foreground">Lớp</dt>
                    <dd className="col-span-2">
                      {record.class_name}{" "}
                      <span className="font-mono text-muted-foreground">({record.class_code})</span>
                    </dd>
                    <dt className="text-muted-foreground">Đơn vị</dt>
                    <dd className="col-span-2">{record.tenant_name}</dd>
                    <dt className="text-muted-foreground">Cấp ngày</dt>
                    <dd className="col-span-2">
                      {new Date(record.issued_at).toLocaleDateString("vi-VN")}
                    </dd>
                    {record.expire_at && (
                      <>
                        <dt className="text-muted-foreground">Hết hạn</dt>
                        <dd className="col-span-2">
                          {new Date(record.expire_at).toLocaleDateString("vi-VN")}
                        </dd>
                      </>
                    )}
                    {record.revoked_at && (
                      <>
                        <dt className="text-muted-foreground">Thu hồi</dt>
                        <dd className="col-span-2">
                          {new Date(record.revoked_at).toLocaleDateString("vi-VN")}
                        </dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">Hash</dt>
                    <dd className="col-span-2 font-mono break-all">{record.verification_hash}</dd>
                  </dl>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-center gap-4 text-center text-xs">
          <Link to="/certificate/verify" className="text-muted-foreground hover:text-foreground">
            Tra cứu chứng nhận khác
          </Link>
          <Link to="/auth/login" className="text-muted-foreground hover:text-foreground">
            {t("auth.backToLogin", "Quay lại đăng nhập")}
          </Link>
        </div>
      </div>
    </div>
  );
}
