import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";
import { formatCurrencyVnd, formatDateVn } from "@/features/registration/format";

export const Route = createFileRoute("/dang-ky/")({
  head: () => ({
    meta: [
      { title: "Đăng ký khóa đào tạo — MobiFone" },
      {
        name: "description",
        content:
          "Danh sách khóa đào tạo liên tục đang mở đăng ký: nộp hồ sơ trực tuyến, ký hợp đồng đào tạo và thanh toán học phí online.",
      },
      { property: "og:title", content: "Đăng ký khóa đào tạo — MobiFone" },
      {
        property: "og:description",
        content: "Nộp hồ sơ đăng ký khóa đào tạo trực tuyến và thanh toán học phí online.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OpenClassesPage,
});

function OpenClassesPage() {
  const q = useQuery({
    queryKey: ["public-open-classes"],
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listOpenClasses();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  const classes = q.data ?? [];

  return (
    <PublicPage>
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <header className="mb-8 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Đăng ký khóa đào tạo</h1>
          <p className="text-sm text-muted-foreground">
            Chọn khóa học đang mở đăng ký và nộp hồ sơ trực tuyến, không cần đăng nhập.
          </p>
        </header>

        {q.isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải danh sách khóa học…</p>
        ) : q.isError ? (
          <p className="text-sm text-destructive">
            Không tải được danh sách khóa học. Vui lòng thử lại sau.
          </p>
        ) : classes.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Hiện chưa có khóa đào tạo nào mở đăng ký trực tuyến.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {classes.map((c) => {
              const full = c.quota > 0 && c.registered >= c.quota;
              return (
                <li
                  key={c.id}
                  className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm"
                >
                  <div className="text-xs font-medium text-muted-foreground">{c.code}</div>
                  <h2 className="mt-1 text-base font-semibold">{c.name}</h2>
                  {c.description ? (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {c.description}
                    </p>
                  ) : null}

                  <dl className="mt-4 space-y-1.5 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="size-4 shrink-0" />
                      <span>
                        {formatDateVn(c.startDate)} – {formatDateVn(c.endDate)} · {c.totalHours} giờ
                      </span>
                    </div>
                    {c.location ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="size-4 shrink-0" />
                        <span>{c.location}</span>
                      </div>
                    ) : null}
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Users className="size-4 shrink-0" />
                      <span>
                        Còn {Math.max(c.quota - c.registered, 0)}/{c.quota} chỗ
                      </span>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                    <div>
                      <div className="text-xs text-muted-foreground">Học phí</div>
                      <div className="text-sm font-semibold">
                        {c.tuitionFee > 0 ? formatCurrencyVnd(c.tuitionFee) : "Miễn phí"}
                      </div>
                    </div>
                    {full ? (
                      <span className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                        Đã đủ chỉ tiêu
                      </span>
                    ) : (
                      <Link
                        to="/dang-ky/truc-tuyen"
                        search={{ classId: c.id }}
                        className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        Đăng ký
                      </Link>
                    )}
                  </div>
                  {c.registrationDeadline ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Hạn đăng ký: {formatDateVn(c.registrationDeadline)}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PublicPage>
  );
}
