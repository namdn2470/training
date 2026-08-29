import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Ban, Clock, HeartPulse, Search, ShieldQuestion } from "lucide-react";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";

export const Route = createFileRoute("/certificate/verify")({
  head: () => ({
    meta: [
      { title: "Tra cứu chứng nhận — MobiFone" },
      {
        name: "description",
        content:
          "Cổng tra cứu công khai giấy chứng nhận đào tạo theo mã chứng nhận, họ tên học viên hoặc số CCCD.",
      },
      { property: "og:title", content: "Tra cứu chứng nhận — MobiFone" },
      {
        property: "og:description",
        content:
          "Cổng tra cứu công khai giấy chứng nhận đào tạo theo mã chứng nhận, họ tên học viên hoặc số CCCD.",
      },
    ],
  }),
  component: CertificateLookupPage,
});

function CertificateLookupPage() {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  const q = useQuery({
    queryKey: ["cert-search", query],
    enabled: query.trim().length >= 2,
    queryFn: async () => {
      const res = await getRepositories().certificateVerification.searchCertificates(
        query.trim(),
      );
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  const results = q.data ?? [];

  return (
    <PublicPage>
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <HeartPulse className="size-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">{t("app.name")}</div>
            <div className="text-xs text-muted-foreground">
              {t("certificate.lookupTitle", "Tra cứu giấy chứng nhận")}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-lg font-semibold">Tra cứu giấy chứng nhận</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Nhập <strong>mã chứng nhận</strong>, <strong>họ tên học viên</strong> hoặc{" "}
            <strong>số CCCD/CMND</strong> để kiểm tra tình trạng chứng nhận.
          </p>

          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="VD: CERT-2026-…, Nguyễn Văn A, 012345678901"
              className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Từ khóa tra cứu"
            />
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Search className="size-4" />
              Tra cứu
            </button>
          </form>

          <div className="mt-5">
            {q.isLoading && (
              <div className="text-sm text-muted-foreground">Đang tra cứu...</div>
            )}
            {q.isError && (
              <div className="text-sm text-destructive">
                Có lỗi khi tra cứu. Vui lòng thử lại.
              </div>
            )}
            {q.isSuccess && results.length === 0 && (
              <div className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-3">
                <ShieldQuestion className="mt-0.5 size-5 text-muted-foreground" />
                <div className="text-sm">
                  <div className="font-semibold">Không tìm thấy chứng nhận</div>
                  <div className="mt-1 text-muted-foreground">
                    Kiểm tra lại mã chứng nhận, họ tên hoặc số CCCD.
                  </div>
                </div>
              </div>
            )}
            {results.length > 0 && (
              <ul className="space-y-2">
                {results.map((r) => {
                  const expired = r.expireAt
                    ? new Date(r.expireAt).getTime() < Date.now()
                    : false;
                  const revoked = r.status === "REVOKED";
                  const valid = !revoked && !expired;
                  return (
                    <li key={r.code}>
                      <Link
                        to="/certificate/verify/$code"
                        params={{ code: r.code }}
                        className="flex items-start gap-3 rounded-md border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-accent/40"
                      >
                        {valid ? (
                          <BadgeCheck className="mt-0.5 size-5 shrink-0 text-success" />
                        ) : revoked ? (
                          <Ban className="mt-0.5 size-5 shrink-0 text-destructive" />
                        ) : (
                          <Clock className="mt-0.5 size-5 shrink-0 text-warning" />
                        )}
                        <div className="min-w-0 flex-1 text-sm">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <span className="font-medium">{r.studentName}</span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {r.code}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {r.className} · {r.tenantName} · Cấp ngày{" "}
                            {new Date(r.issuedAt).toLocaleDateString("vi-VN")}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                            valid
                              ? "bg-success/10 text-success"
                              : revoked
                                ? "bg-destructive/10 text-destructive"
                                : "bg-warning/10 text-warning"
                          }`}
                        >
                          {valid ? "Hiệu lực" : revoked ? "Đã thu hồi" : "Hết hạn"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-4 text-center text-xs">
          <Link to="/auth/login" className="text-muted-foreground hover:text-foreground">
            {t("auth.backToLogin", "Quay lại đăng nhập")}
          </Link>
        </div>
      </div>
    </PublicPage>
  );
}
