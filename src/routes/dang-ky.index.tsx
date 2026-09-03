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
  FileText,
  AlertCircle,
  HelpCircle,
  Download,
  Info,
  ExternalLink,
  Globe,
  Check,
} from "lucide-react";
import { PublicPage } from "@/components/app/PublicHeader";
import { getRepositories } from "@/data/repository-provider";
import { formatCurrencyVnd, formatDateVn } from "@/features/registration/format";
import { usePortalConfig } from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/dang-ky/")({
  head: () => ({
    meta: [
      { title: "Cổng Tuyển Sinh & Đào Tạo — Bệnh viện Đa khoa Trung ương Cần Thơ" },
      {
        name: "description",
        content:
          "Cổng tiếp nhận hồ sơ tuyển sinh đào tạo thực hành cấp Giấy phép hành nghề (Nghị định 96/2023/NĐ-CP), đào tạo y khoa liên tục (CME) và chuyển giao kỹ thuật Đề án 1816 của Bệnh viện Đa khoa Trung ương Cần Thơ (Mã cơ sở: C01.27).",
      },
      {
        property: "og:title",
        content: "Cổng Tuyển Sinh & Đào Tạo — Bệnh viện Đa khoa Trung ương Cần Thơ",
      },
      {
        property: "og:description",
        content:
          "Thông tin tuyển sinh các lớp đào tạo y khoa liên tục (CME), thực hành khám chữa bệnh và chuyển giao kỹ thuật trực tuyến.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: OpenClassesPage,
});

const ADMISSION_PROGRAM_TABS = [
  { id: "ALL", label: "Tất cả chương trình tuyển sinh", icon: Layers },
  { id: "PRACTICE_96", label: "Thực hành cấp GPHN (Nghị định 96)", icon: Stethoscope },
  { id: "CME_SHORT", label: "Đào tạo CME & Kỹ thuật ngắn hạn", icon: Award },
  { id: "NURSE_TECH", label: "Điều dưỡng & Kỹ thuật viên", icon: HeartPulse },
  { id: "TRANSFER_1816", label: "Chuyển giao kỹ thuật Đề án 1816", icon: Activity },
];

export function OpenClassesPage() {
  const config = usePortalConfig();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProgram, setSelectedProgram] = useState("ALL");

  const q = useQuery({
    queryKey: ["public-open-classes"],
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listOpenClasses();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  const rawClasses = q.data ?? [];

  // Lọc lớp theo từ khóa và chương trình đào tạo
  const filteredClasses = useMemo(() => {
    return rawClasses.filter((c) => {
      const term = searchTerm.trim().toLowerCase();
      const matchSearch =
        !term ||
        [c.code, c.name, c.description, c.location].some((field) =>
          (field ?? "").toLowerCase().includes(term),
        );

      let matchProgram = true;
      if (selectedProgram === "PRACTICE_96") {
        matchProgram =
          c.code.includes("TH") ||
          c.name.toLowerCase().includes("thực hành") ||
          c.name.toLowerCase().includes("hành nghề") ||
          c.name.toLowerCase().includes("18 tháng");
      } else if (selectedProgram === "CME_SHORT") {
        matchProgram =
          c.code.includes("CME") ||
          c.code.includes("SA") ||
          c.code.includes("CC") ||
          c.name.toLowerCase().includes("cme") ||
          c.name.toLowerCase().includes("siêu âm") ||
          c.name.toLowerCase().includes("nhiễm khuẩn") ||
          c.name.toLowerCase().includes("cấp cứu");
      } else if (selectedProgram === "NURSE_TECH") {
        matchProgram =
          c.code.includes("DD") ||
          c.name.toLowerCase().includes("điều dưỡng") ||
          c.name.toLowerCase().includes("kỹ thuật viên") ||
          c.name.toLowerCase().includes("gây mê");
      } else if (selectedProgram === "TRANSFER_1816") {
        matchProgram =
          c.code.includes("1816") ||
          c.name.toLowerCase().includes("1816") ||
          c.name.toLowerCase().includes("chuyển giao") ||
          c.name.toLowerCase().includes("tim mạch");
      }

      return matchSearch && matchProgram;
    });
  }, [rawClasses, searchTerm, selectedProgram]);

  return (
    <PublicPage>
      <div className="space-y-8 pb-16">
        {/* ================= HERO BANNER: THÔNG TIN CỔNG TUYỂN SINH BVĐK TW CẦN THƠ ================= */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white px-4 py-10 md:py-16 shadow-xl border-b border-blue-800/40">
          {/* Subtle medical grid background pattern */}
          <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />

          <div className="relative mx-auto max-w-6xl space-y-6">
            {/* Header Logo Bệnh Viện & Quốc hiệu & Mã Pháp lý Cơ sở Đào tạo */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-500/20 pb-4">
              <div className="flex items-center gap-3.5">
                <HospitalLogo className="size-14 md:size-16 shrink-0 shadow-lg" />
                <div>
                  <div className="text-xs md:text-sm uppercase font-extrabold tracking-wider text-sky-300">
                    BỘ Y TẾ — BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ
                  </div>
                  <div className="text-sm md:text-lg font-bold text-white">
                    TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN
                  </div>
                  <div className="text-[11px] text-blue-200 mt-0.5">
                    Đơn vị hạt nhân y tế chuyên sâu vùng Đồng bằng sông Cửu Long
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={config.websiteUrl || "https://bvcantho.vn/"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-500/30 hover:bg-blue-500/50 text-sky-200 border border-sky-400/40 text-xs font-bold transition-all shadow-xs"
                >
                  <Globe className="size-3.5" />
                  <span>Trang chủ bvcantho.vn</span>
                  <ExternalLink className="size-3" />
                </a>

                <Badge variant="outline" className="bg-emerald-500/20 text-emerald-300 border-emerald-400/30 text-xs font-bold px-3 py-1">
                  <ShieldCheck className="size-3.5 mr-1" /> Mã CME: C01.27
                </Badge>
                <Badge variant="outline" className="bg-amber-500/20 text-amber-200 border-amber-400/30 text-xs font-bold px-3 py-1">
                  <Sparkles className="size-3.5 mr-1 text-amber-400" /> Nghị Định 96/2023/NĐ-CP
                </Badge>
              </div>
            </div>

            {/* Tiêu đề Cổng Tuyển Sinh Chính Thức */}
            <div className="space-y-3 max-w-3xl">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white leading-tight">
                CỔNG TUYỂN SINH & TIẾP NHẬN HỒ SƠ ĐÀO TẠO Y KHOA TRỰC TUYẾN
              </h1>
              <p className="text-xs sm:text-sm md:text-base text-blue-100/90 leading-relaxed font-normal">
                Bệnh viện Đa khoa Trung ương Cần Thơ thông báo tuyển sinh liên tục các khóa đào tạo thực hành khám bệnh, chữa bệnh cấp Giấy phép hành nghề, đào tạo y khoa liên tục (CME) cấp chứng chỉ chuẩn Bộ Y tế và chuyển giao gói kỹ thuật chuyên sâu Đề án 1816 cho cán bộ y tế khu vực Đồng bằng sông Cửu Long và toàn quốc.
              </p>
            </div>

            {/* 4 Trụ Cột Thống Kê Năng Lực Đào Tạo Tuyển Sinh */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-blue-500/20">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-1">
                <div className="text-xl md:text-2xl font-black text-amber-300 font-mono">
                  {config.stat1Number || "15.000+"}
                </div>
                <div className="text-xs text-blue-200">{config.stat1Label || "Học viên & Bác sĩ tốt nghiệp"}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-1">
                <div className="text-xl md:text-2xl font-black text-emerald-300 font-mono">
                  {config.stat2Number || "120+"}
                </div>
                <div className="text-xs text-blue-200">{config.stat2Label || "Chuyên đề CME & Gói kỹ thuật"}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-1">
                <div className="text-xl md:text-2xl font-black text-cyan-300 font-mono">
                  {config.stat3Number || "100%"}
                </div>
                <div className="text-xs text-blue-200">{config.stat3Label || "Chứng chỉ chuẩn Bộ Y tế (C01.27)"}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-1">
                <div className="text-xl md:text-2xl font-black text-purple-300 font-mono">
                  {config.stat4Number || "50+"}
                </div>
                <div className="text-xs text-blue-200">{config.stat4Label || "Bệnh viện tuyến dưới tiếp nhận"}</div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= KHỐI GIỚI THIỆU BỆNH VIỆN & LINK ĐIỀU HƯỚNG TRANG CHỦ BVTWCT ================= */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-50/50 via-sky-50/30 to-card dark:from-blue-950/20 dark:via-card dark:to-card p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <HospitalLogo className="size-12 shrink-0" />
                <div>
                  <h2 className="text-base md:text-lg font-black uppercase text-foreground">
                    Về Bệnh Viện Đa Khoa Trung Ương Cần Thơ
                  </h2>
                  <div className="text-xs text-primary font-semibold">
                    Cơ sở khám chữa bệnh & Đào tạo thực hành y khoa hạng I trực thuộc Bộ Y tế
                  </div>
                </div>
              </div>

              {/* NÚT ĐIỀU HƯỚNG TRANG WEB CHÍNH THỨC */}
              <a
                href={config.websiteUrl || "https://bvcantho.vn/"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all shrink-0"
              >
                <Globe className="size-4" />
                <span>Truy cập Website Bệnh viện (bvcantho.vn)</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>

            <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
              {config.hospitalOverview ||
                "Bệnh viện Đa khoa Trung ương Cần Thơ là bệnh viện chuyên khoa - đa khoa hạng I trực thuộc Bộ Y tế, giữ vai trò hạt nhân y tế chuyên sâu của vùng Đồng bằng sông Cửu Long với quy mô hơn 1.200 giường bệnh nội trú, hệ thống trang thiết bị chẩn đoán & điều trị tối tân (MRI 3.0T, CT 128 lát cắt, Cathlab can thiệp tim mạch, phòng mổ Hybrid...). Trung tâm Đào tạo và Chỉ đạo tuyến của Bệnh viện là cơ sở đào tạo liên tục uy tín hàng đầu, được Bộ Y tế cấp mã C01.27."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-background/80 border flex items-center gap-2.5">
                <Building2 className="size-4 text-primary shrink-0" />
                <div>
                  <div className="font-bold text-foreground">Quy mô 1.200+ Giường bệnh</div>
                  <div className="text-[11px] text-muted-foreground">Hơn 40 khoa phòng lâm sàng</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-background/80 border flex items-center gap-2.5">
                <Activity className="size-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold text-foreground">Trang thiết bị hiện đại bậc nhất</div>
                  <div className="text-[11px] text-muted-foreground">Cathlab, MRI 3.0T, Phòng mổ Hybrid</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-background/80 border flex items-center gap-2.5">
                <GraduationCap className="size-4 text-purple-600 shrink-0" />
                <div>
                  <div className="font-bold text-foreground">Giảng viên chuyên gia đầu ngành</div>
                  <div className="text-[11px] text-muted-foreground">Tiến sĩ, BSCKII, Thầy thuốc ưu tú</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= BANNER THÔNG BÁO TUYỂN SINH KHẨN CẤP ================= */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                <Megaphone className="size-5" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-sm text-foreground">
                  Thông báo tuyển sinh đào tạo y khoa đợt mới nhất năm 2026
                </div>
                <div className="text-muted-foreground mt-0.5">
                  Học viên có thể nộp hồ sơ, ký hợp đồng đào tạo điện tử và nhận xác nhận thanh toán trực tuyến 100% trên cổng.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <a
                href={`tel:${config.hotline.split("—")[0].trim()}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition-all"
              >
                <Phone className="size-3.5" /> Hotline: {config.hotline.split("—")[0].trim()}
              </a>
            </div>
          </div>
        </section>

        {/* ================= 4 KHỐI CHƯƠNG TRÌNH ĐÀO TẠO TRỌNG ĐIỂM ================= */}
        <section className="mx-auto max-w-6xl px-4 space-y-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="size-5 text-primary" />
            <h2 className="text-base md:text-lg font-bold text-foreground uppercase tracking-wide">
              Các Khung Chương Trình Tuyển Sinh Trọng Điểm
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Nhóm 1 */}
            <div className="p-4 rounded-2xl border bg-card shadow-2xs space-y-2.5 hover:border-primary/50 transition-all">
              <div className="size-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold">
                <Stethoscope className="size-5" />
              </div>
              <div className="font-bold text-sm text-foreground">
                Thực Hành Khám Chữa Bệnh Cấp GPHN
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Đào tạo thực hành lâm sàng cho Bác sĩ (18 tháng), Điều dưỡng & KTV (06 - 09 tháng) theo Luật Khám bệnh, chữa bệnh 2023.
              </p>
              <div className="text-[11px] font-bold text-primary pt-1">
                Đơn giá: 3.000.000 đ/tháng
              </div>
            </div>

            {/* Nhóm 2 */}
            <div className="p-4 rounded-2xl border bg-card shadow-2xs space-y-2.5 hover:border-primary/50 transition-all">
              <div className="size-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                <Award className="size-5" />
              </div>
              <div className="font-bold text-sm text-foreground">
                Đào Tạo Y Khoa Liên Tục (CME Ngắn Hạn)
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Cập nhật kiến thức y khoa, kiểm soát nhiễm khuẩn, cấp cứu phản vệ, siêu âm bụng, nội soi khớp (Cấp chứng chỉ CME C01.27).
              </p>
              <div className="text-[11px] font-bold text-emerald-600 pt-1">
                Thời lượng: 24 - 240 tiết CME
              </div>
            </div>

            {/* Nhóm 3 */}
            <div className="p-4 rounded-2xl border bg-card shadow-2xs space-y-2.5 hover:border-primary/50 transition-all">
              <div className="size-9 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
                <HeartPulse className="size-5" />
              </div>
              <div className="font-bold text-sm text-foreground">
                Điều Dưỡng, Y Sĩ & Kỹ Thuật Viên
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Gây mê hồi sức, lọc máu hấp phụ Resin, kỹ thuật bó bột bất động, phục hồi chức năng và chăm sóc người bệnh toàn diện.
              </p>
              <div className="text-[11px] font-bold text-purple-600 pt-1">
                Đơn giá: 2.000.000 đ/tháng
              </div>
            </div>

            {/* Nhóm 4 */}
            <div className="p-4 rounded-2xl border bg-card shadow-2xs space-y-2.5 hover:border-primary/50 transition-all">
              <div className="size-9 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center font-bold">
                <Activity className="size-5" />
              </div>
              <div className="font-bold text-sm text-foreground">
                Chuyển Giao Gói Kỹ Thuật (Đề Án 1816)
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Can thiệp tim mạch (Cathlab), phẫu thuật thay khớp, nội soi can thiệp đường tiêu hóa cho bệnh viện tuyến dưới ĐBSCL.
              </p>
              <div className="text-[11px] font-bold text-rose-600 pt-1">
                Chỉ đạo tuyến & Cầm tay chỉ việc
              </div>
            </div>
          </div>
        </section>

        {/* ================= KHU VỰC DANH SÁCH LỚP HỌC & BỘ LỌC CHUYÊN NGÀNH ================= */}
        <section className="mx-auto max-w-6xl px-4 space-y-6">
          <div className="rounded-2xl border bg-card p-4 md:p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <BookOpen className="size-5 text-primary" />
                  Danh Sách Lớp Đào Tạo Đang Mở Đăng Ký Tuyển Sinh
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Bấm vào từng lớp để xem chi tiết học phần, địa điểm khoa phòng thực hành và nộp hồ sơ trực tuyến.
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

            {/* Tabs Bộ Lọc Chương Trình Tuyển Sinh */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t">
              {ADMISSION_PROGRAM_TABS.map((tab) => {
                const isSelected = selectedProgram === tab.id;
                const IconComponent = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedProgram(tab.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <IconComponent className="size-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================= DANH SÁCH THẺ KHÓA HỌC Y KHOA ================= */}
          {q.isLoading ? (
            <div className="py-16 text-center text-sm text-muted-foreground space-y-2">
              <Activity className="size-8 text-primary animate-pulse mx-auto" />
              <div>Đang tải dữ liệu tuyển sinh từ Bệnh viện Đa khoa Trung ương Cần Thơ...</div>
            </div>
          ) : q.isError ? (
            <div className="p-8 text-center text-sm text-destructive font-semibold bg-destructive/5 rounded-2xl border border-destructive/20">
              Không thể tải danh sách tuyển sinh. Vui lòng kiểm tra lại kết nối mạng và thử lại sau.
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center space-y-3">
              <GraduationCap className="size-12 text-muted-foreground/40 mx-auto" />
              <div className="text-base font-bold text-foreground">Không tìm thấy khóa đào tạo phù hợp</div>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Không có lớp học nào khớp với từ khóa <strong>"{searchTerm}"</strong> hoặc chuyên ngành đã chọn.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedProgram("ALL");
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
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

                    <div className="space-y-3">
                      {/* Mã lớp & Tag trạng thái tuyển sinh */}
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
                          {isFull ? "Đã đủ chỉ tiêu" : "Đang nhận hồ sơ"}
                        </Badge>
                      </div>

                      {/* Tên lớp đào tạo chuyên môn */}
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
                            {formatDateVn(c.startDate)} – {formatDateVn(c.endDate)} · <strong className="text-foreground">{c.totalHours} tiết CME / giờ thực hành</strong>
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
                            Hạn nộp hồ sơ: {formatDateVn(c.registrationDeadline)}
                          </div>
                        )}
                      </div>

                      {isFull ? (
                        <Button disabled size="sm" variant="outline" className="text-xs h-10 px-4 rounded-xl">
                          Hết chỉ tiêu
                        </Button>
                      ) : (
                        <Link
                          to="/dang-ky/truc-tuyen"
                          search={{ classId: c.id }}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-all"
                        >
                          Đăng ký nộp hồ sơ <ArrowRight className="size-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= THÀNH PHẦN HỒ SƠ TUYỂN SINH CẦN CHUẨN BỊ ================= */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="rounded-2xl border bg-card p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="size-5 text-primary" />
              <h3 className="text-base md:text-lg font-bold text-foreground uppercase tracking-wide">
                Thành Phần Hồ Sơ Tuyển Sinh Cần Chuẩn Bị (Quy Định Chuẩn BVĐK TW Cần Thơ)
              </h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Học viên chuẩn bị sẵn bản scan hoặc chụp ảnh rõ nét các giấy tờ sau để tải lên khi đăng ký trực tuyến:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl border bg-muted/20 space-y-1 text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  1. Đơn đăng ký học
                </div>
                <div className="text-muted-foreground text-[11px]">
                  Điền trực tuyến và ký chữ ký điện tử trực tiếp trên hệ thống.
                </div>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20 space-y-1 text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  2. Bằng tốt nghiệp chuyên môn
                </div>
                <div className="text-muted-foreground text-[11px]">
                  Bản sao công chứng bằng Bác sĩ, Dược sĩ, Cử nhân điều dưỡng, KTV...
                </div>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20 space-y-1 text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  3. Căn cước công dân (CCCD)
                </div>
                <div className="text-muted-foreground text-[11px]">
                  Bản sao công chứng CCCD gắn chip còn thời hạn sử dụng.
                </div>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20 space-y-1 text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  4. Quyết định cử đi học (nếu có)
                </div>
                <div className="text-muted-foreground text-[11px]">
                  Giấy giới thiệu hoặc Quyết định cử đi học của cơ quan công tác.
                </div>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20 space-y-1 text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  5. Ảnh thẻ 3x4 (Áo blouse)
                </div>
                <div className="text-muted-foreground text-[11px]">
                  02 ảnh 3x4 nền trắng, trang phục y tế blouse trắng chụp trong 06 tháng.
                </div>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20 space-y-1 text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  6. Chứng chỉ hành nghề (nếu có)
                </div>
                <div className="text-muted-foreground text-[11px]">
                  Bản sao Giấy phép hành nghề đã được cấp đối với học viên học CME nâng cao.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= QUY TRÌNH 4 BƯỚC ĐĂNG KÝ TUYỂN SINH TRỰC TUYẾN ================= */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 md:p-8 space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-1">
              <h3 className="text-lg md:text-xl font-bold text-foreground uppercase tracking-wide">
                Quy Trình 4 Bước Đăng Ký Tuyển Sinh Trực Tuyến
              </h3>
              <p className="text-xs text-muted-foreground">
                Hệ thống số hóa 100% quy trình tuyển sinh, giúp học viên tiết kiệm thời gian và chi phí đi lại.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                <div className="size-8 rounded-lg bg-blue-500/10 text-blue-600 font-black flex items-center justify-center text-xs font-mono">
                  01
                </div>
                <div className="font-bold text-xs text-foreground">Chọn Lớp & Điền Hồ Sơ</div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Lựa chọn lớp đào tạo phù hợp, điền thông tin cá nhân và thông tin chuyên môn.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 font-black flex items-center justify-center text-xs font-mono">
                  02
                </div>
                <div className="font-bold text-xs text-foreground">Ký Hợp Đồng Điện Tử</div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Xem hợp đồng đào tạo chuẩn BV và ký chữ ký điện tử trực tiếp trên màn hình.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                <div className="size-8 rounded-lg bg-purple-500/10 text-purple-600 font-black flex items-center justify-center text-xs font-mono">
                  03
                </div>
                <div className="font-bold text-xs text-foreground">Thanh Toán Học Phí Online</div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Quét mã VietQR tự động để nộp học phí và nhận biên lai điện tử tức thì.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-card border shadow-2xs space-y-2">
                <div className="size-8 rounded-lg bg-rose-500/10 text-rose-600 font-black flex items-center justify-center text-xs font-mono">
                  04
                </div>
                <div className="font-bold text-xs text-foreground">Nhận Giấy Báo Nhập Học</div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Hệ thống cấp Giấy báo nhập học có mã QR xác thực và hướng dẫn tham gia khai giảng.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= LIÊN HỆ TIẾP NHẬN HỒ SƠ & TƯ VẤN TUYỂN SINH ================= */}
        <section className="mx-auto max-w-6xl px-4">
          <div className="rounded-2xl border bg-card p-6 md:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="text-sm font-black uppercase text-foreground flex items-center gap-2">
                <HospitalLogo className="size-6" />
                TRUNG TÂM ĐÀO TẠO & CHỈ ĐẠO TUYẾN — BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ
              </div>
              <div className="text-xs font-semibold text-primary">
                Cơ sở đào tạo y khoa liên tục mã: <span className="font-mono font-bold">C01.27</span> (Bộ Y tế)
              </div>
              <div className="text-xs text-muted-foreground space-y-1 pt-1">
                <div className="flex items-start gap-2">
                  <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{config.address || "Số 315 Nguyễn Văn Linh, P. An Khánh, Q. Ninh Kiều, TP. Cần Thơ"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="size-3.5 text-primary shrink-0" />
                  <span>{config.workingHours || "Thứ 2 – Thứ 6: 07:00 – 17:00 (Nghỉ Thứ 7, Chủ Nhật)"}</span>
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
                href={config.websiteUrl || "https://bvcantho.vn/"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all"
              >
                <Globe className="size-4" /> Website bvcantho.vn <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </PublicPage>
  );
}

export default OpenClassesPage;
