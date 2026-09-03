import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  MapPin,
  Users,
  Search,
  Sparkles,
  Award,
  BookOpen,
  Phone,
  Mail,
  Building2,
  Clock,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  FileSignature,
  CreditCard,
  Megaphone,
  CheckCircle2,
  Filter,
  Stethoscope,
  HeartPulse,
  Activity,
  Layers,
} from "lucide-react";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";
import { formatCurrencyVnd, formatDateVn } from "@/features/registration/format";
import { usePortalConfig } from "@/features/portal/portal-config";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/dang-ky/")({
  head: () => ({
    meta: [
      { title: "Đăng ký khóa đào tạo y khoa — BV Đa khoa Trung ương Cần Thơ" },
      {
        name: "description",
        content:
          "Cổng tiếp nhận hồ sơ đăng ký đào tạo y khoa liên tục (CME), thực hành khám chữa bệnh và chuyển giao kỹ thuật trực tuyến của BV Đa khoa Trung ương Cần Thơ.",
      },
      {
        property: "og:title",
        content: "Đăng ký khóa đào tạo y khoa — BV Đa khoa Trung ương Cần Thơ",
      },
      {
        property: "og:description",
        content:
          "Nộp hồ sơ đào tạo trực tuyến, ký hợp đồng điện tử và thanh toán học phí online 100%.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: OpenClassesPage,
});

const CATEGORY_TABS = [
  { id: "ALL", label: "Tất cả khóa học" },
  { id: "DOCTOR", label: "Bác sĩ / Lâm sàng" },
  { id: "NURSE", label: "Điều dưỡng & KTV" },
  { id: "EMERGENCY", label: "Cấp cứu & Hồi sức" },
  { id: "1816", label: "Chỉ đạo tuyến 1816" },
];

function OpenClassesPage() {
  const config = usePortalConfig();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedMode, setSelectedMode] = useState("ALL");

  const q = useQuery({
    queryKey: ["public-open-classes"],
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listOpenClasses();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  const rawClasses = q.data ?? [];

  // Lọc lớp theo từ khóa, chuyên mục và hình thức
  const filteredClasses = useMemo(() => {
    return rawClasses.filter((c) => {
      const term = searchTerm.trim().toLowerCase();
      const matchSearch =
        !term ||
        [c.code, c.name, c.description, c.location].some((field) =>
          (field ?? "").toLowerCase().includes(term),
        );

      let matchCategory = true;
      if (selectedCategory === "DOCTOR") {
        matchCategory = c.code.includes("BS") || c.name.toLowerCase().includes("bác sĩ");
      } else if (selectedCategory === "NURSE") {
        matchCategory =
          c.code.includes("DD") ||
          c.name.toLowerCase().includes("điều dưỡng") ||
          c.name.toLowerCase().includes("kỹ thuật viên");
      } else if (selectedCategory === "EMERGENCY") {
        matchCategory =
          c.code.includes("CC") ||
          c.name.toLowerCase().includes("cấp cứu") ||
          c.name.toLowerCase().includes("hồi sức") ||
          c.name.toLowerCase().includes("sốc");
      } else if (selectedCategory === "1816") {
        matchCategory =
          c.code.includes("1816") ||
          c.name.toLowerCase().includes("chuyển giao") ||
          c.name.toLowerCase().includes("tuyến");
      }

      let matchMode = true;
      if (selectedMode !== "ALL") {
        // match according to mode if needed
      }

      return matchSearch && matchCategory && matchMode;
    });
  }, [rawClasses, searchTerm, selectedCategory, selectedMode]);

  return (
    <PublicPage>
      <div className="space-y-8 pb-16">
        {/* ================= HERO BANNER ĐẲNG CẤP BỆNH VIỆN Y TẾ ================= */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white px-4 py-12 md:py-16 shadow-lg border-b border-blue-800/30">
          {/* Subtle medical backdrop overlay */}
          <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:20px_20px]" />

          <div className="relative mx-auto max-w-6xl space-y-6">
            {/* Accreditation Badge */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-bold shadow-xs">
                <Sparkles className="size-3.5 text-amber-400" />
                <span>{config.heroBadge}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
                <ShieldCheck className="size-3.5" />
                <span>{config.facilityCode}</span>
              </div>
            </div>

            {/* Headline & Description */}
            <div className="space-y-3 max-w-3xl">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
                {config.heroTitle}
              </h1>
              <p className="text-sm md:text-base text-blue-100/90 leading-relaxed font-normal">
                {config.heroDescription}
              </p>
            </div>

            {/* 4 Chỉ Số Thành Tựu Uy Tín */}
            {config.showStatsBanner && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-blue-500/20">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <div className="text-xl md:text-2xl font-black text-amber-300 font-mono">
                    {config.stat1Number}
                  </div>
                  <div className="text-xs text-blue-200 mt-0.5">{config.stat1Label}</div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <div className="text-xl md:text-2xl font-black text-emerald-300 font-mono">
                    {config.stat2Number}
                  </div>
                  <div className="text-xs text-blue-200 mt-0.5">{config.stat2Label}</div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <div className="text-xl md:text-2xl font-black text-cyan-300 font-mono">
                    {config.stat3Number}
                  </div>
                  <div className="text-xs text-blue-200 mt-0.5">{config.stat3Label}</div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <div className="text-xl md:text-2xl font-black text-purple-300 font-mono">
                    {config.stat4Number}
                  </div>
                  <div className="text-xs text-blue-200 mt-0.5">{config.stat4Label}</div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ================= THÔNG BÁO KHẨN & TICKER ================= */}
        {config.bannerAnnouncement && (
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-medium shadow-xs">
              <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                <Megaphone className="size-4" />
              </div>
              <span className="flex-1 font-semibold">{config.bannerAnnouncement}</span>
              <a
                href={`tel:${config.hotline.split("—")[0].trim()}`}
                className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline shrink-0"
              >
                <Phone className="size-3" /> Gọi tư vấn ngay
              </a>
            </div>
          </div>
        )}

        {/* ================= KHU VỰC TÌM KIẾM & BỘ LỌC KHÓA HỌC ================= */}
        <section className="mx-auto max-w-6xl px-4 space-y-6">
          <div className="rounded-2xl border bg-card p-4 md:p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <BookOpen className="size-5 text-primary" />
                  Danh Sách Lớp Đào Tạo Đang Mở Đăng Ký
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Chọn khóa học phù hợp với chuyên ngành để nộp hồ sơ, ký hợp đồng điện tử và nhận xác nhận học phí tức thì.
                </p>
              </div>

              {/* Ô Tìm Kiếm Nhanh */}
              <div className="relative w-full md:w-80">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm tên lớp, mã lớp, khoa phòng..."
                  className="pl-9 h-10 text-xs rounded-xl shadow-2xs font-medium"
                />
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t">
              {CATEGORY_TABS.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================= DANH SÁCH THẺ KHÓA HỌC Y KHOA ================= */}
          {q.isLoading ? (
            <div className="py-16 text-center text-sm text-muted-foreground space-y-2">
              <Activity className="size-8 text-primary animate-pulse mx-auto" />
              <div>Đang tải danh mục khóa học y tế trực tuyến từ Bệnh viện...</div>
            </div>
          ) : q.isError ? (
            <div className="p-8 text-center text-sm text-destructive font-semibold bg-destructive/5 rounded-2xl border border-destructive/20">
              Không thể tải danh sách lớp học. Vui lòng kiểm tra lại kết nối mạng và thử lại sau.
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center space-y-3">
              <GraduationCap className="size-12 text-muted-foreground/40 mx-auto" />
              <div className="text-base font-bold text-foreground">Không tìm thấy khóa đào tạo phù hợp</div>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Không có lớp học nào khớp với từ khóa <strong>"{searchTerm}"</strong> hoặc nhóm chuyên ngành đã chọn.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("ALL");
                }}
                className="text-xs mt-2"
              >
                Xóa bộ lọc tìm kiếm
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredClasses.map((c) => {
                const remainingSlots = Math.max(c.quota - c.registered, 0);
                const isFull = c.quota > 0 && remainingSlots === 0;
                const percentRegistered = c.quota > 0 ? Math.min(100, Math.round((c.registered / c.quota) * 100)) : 0;

                return (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-5 md:p-6 shadow-sm hover:shadow-md hover:border-primary/50 transition-all group relative overflow-hidden"
                  >
                    {/* Dải màu nhận diện trên đỉnh card */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

                    <div className="space-y-3">
                      {/* Mã lớp & Tag trạng thái */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg">
                          {c.code}
                        </span>

                        <Badge
                          variant="outline"
                          className={
                            isFull
                              ? "bg-destructive/10 text-destructive text-[10px] font-semibold"
                              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold border-emerald-500/30"
                          }
                        >
                          {isFull ? "Đã đủ chỉ tiêu" : "Đang mở nhận hồ sơ"}
                        </Badge>
                      </div>

                      {/* Tên lớp đào tạo */}
                      <div>
                        <h3 className="text-base font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                          {c.name}
                        </h3>
                        {c.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
                            {c.description}
                          </p>
                        )}
                      </div>

                      {/* Thông tin chi tiết: Thời gian, Địa điểm, Sĩ số */}
                      <div className="space-y-2 pt-2 border-t text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarDays className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
                          <span>
                            {formatDateVn(c.startDate)} – {formatDateVn(c.endDate)} · <strong className="text-foreground">{c.totalHours} tiết CME</strong>
                          </span>
                        </div>

                        {c.location && (
                          <div className="flex items-center gap-2">
                            <MapPin className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span className="truncate">{c.location}</span>
                          </div>
                        )}

                        {/* Thanh chỉ tiêu sĩ số */}
                        <div className="space-y-1 pt-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Users className="size-3.5" /> Chỉ tiêu tuyển sinh:
                            </span>
                            <span className="font-bold text-foreground">
                              {c.registered}/{c.quota} học viên ({percentRegistered}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                isFull ? "bg-destructive" : percentRegistered > 75 ? "bg-amber-500" : "bg-emerald-500"
                              }`}
                              style={{ width: `${percentRegistered}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Chân card: Học phí và Nút Đăng ký */}
                    <div className="mt-5 pt-4 border-t flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[10.5px] uppercase font-bold text-muted-foreground">Học phí đào tạo</div>
                        <div className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                          {c.tuitionFee > 0 ? formatCurrencyVnd(c.tuitionFee) : "Miễn phí (Theo đề án)"}
                        </div>
                        {c.registrationDeadline && (
                          <div className="text-[10px] text-muted-foreground">
                            Hạn nộp: {formatDateVn(c.registrationDeadline)}
                          </div>
                        )}
                      </div>

                      {isFull ? (
                        <Button disabled size="sm" variant="outline" className="text-xs h-10 px-4 rounded-xl">
                          Hết chỗ
                        </Button>
                      ) : (
                        <Link
                          to="/dang-ky/truc-tuyen"
                          search={{ classId: c.id }}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-all"
                        >
                          Đăng ký ngay <ArrowRight className="size-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= KHỐI HƯỚNG DẪN 3 BƯỚC NỘP HỒ SƠ ================= */}
        {config.showAdmissionSteps && (
          <section className="mx-auto max-w-6xl px-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 md:p-8 space-y-6">
              <div className="text-center max-w-2xl mx-auto space-y-1">
                <h3 className="text-lg md:text-xl font-bold text-foreground">
                  Quy Trình 3 Bước Đăng Ký & Nhập Học Trực Tuyến
                </h3>
                <p className="text-xs text-muted-foreground">
                  Học viên thực hiện hoàn toàn trên môi trường số, không cần đến trực tiếp bệnh viện để nộp hồ sơ giấy.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                  <div className="size-9 rounded-lg bg-blue-500/10 text-blue-600 font-black flex items-center justify-center text-sm font-mono">
                    01
                  </div>
                  <div className="font-bold text-sm text-foreground">Chọn Lớp & Điền Hồ Sơ</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Lựa chọn lớp đào tạo phù hợp, điền thông tin cá nhân, CCCD và đơn vị công tác để hệ thống khởi tạo hồ sơ.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                  <div className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 font-black flex items-center justify-center text-sm font-mono">
                    02
                  </div>
                  <div className="font-bold text-sm text-foreground">Ký Hợp Đồng Điện Tử</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Xem dự thảo hợp đồng đào tạo theo mẫu chuẩn BV và ký chữ ký điện tử trực tiếp trên điện thoại hoặc máy tính.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                  <div className="size-9 rounded-lg bg-purple-500/10 text-purple-600 font-black flex items-center justify-center text-sm font-mono">
                    03
                  </div>
                  <div className="font-bold text-sm text-foreground">Thanh Toán & Nhận Giấy Báo</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Quét mã VietQR tự động để nộp học phí và nhận ngay Giấy báo nhập học điện tử kèm hướng dẫn tham gia lớp.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= CHÂN TRANG LIÊN HỆ TIẾP NHẬN HỒ SƠ ================= */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="rounded-2xl border bg-card p-6 md:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="text-sm font-black uppercase text-foreground">
                {config.hospitalName}
              </div>
              <div className="text-xs font-semibold text-primary">
                {config.subTitle} — {config.facilityCode}
              </div>
              <div className="text-xs text-muted-foreground space-y-1 pt-1">
                <div className="flex items-start gap-2">
                  <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{config.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="size-3.5 text-primary shrink-0" />
                  <span>{config.workingHours}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <a
                href={`tel:${config.hotline.split("—")[0].trim()}`}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
              >
                <Phone className="size-4" /> Hotline: {config.hotline.split("—")[0].trim()}
              </a>
              <a
                href={`mailto:${config.email}`}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-input bg-background hover:bg-muted text-xs font-bold shadow-2xs transition-all"
              >
                <Mail className="size-4" /> Gửi Email Tư Vấn
              </a>
            </div>
          </div>
        </section>
      </div>
    </PublicPage>
  );
}
