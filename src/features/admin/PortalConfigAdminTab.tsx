import { useState } from "react";
import {
  Building2,
  Globe,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Clock,
  Award,
  Save,
  RotateCcw,
  Eye,
  CheckCircle2,
  FileText,
  Sliders,
  Megaphone,
  ExternalLink,
  Plus,
  Trash2,
  GraduationCap,
  Activity,
  Layers,
  ListOrdered,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type PublicPortalConfig,
  type PortalStatItem,
  type PortalHighlightItem,
  type PortalProgramItem,
  type PortalDossierItem,
  type PortalStepItem,
  getPortalConfig,
  savePortalConfig,
  resetPortalConfig,
} from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";

export function PortalConfigAdminTab() {
  const [form, setForm] = useState<PublicPortalConfig>(getPortalConfig);

  const handleSave = () => {
    savePortalConfig(form);
    toast.success("✅ Đã lưu cấu hình Cổng Tuyển Sinh & Đào Tạo Công Khai thành công!");
  };

  const handleReset = () => {
    const res = resetPortalConfig();
    setForm(res);
    toast.info("Đã khôi phục toàn bộ cấu hình chuẩn BVĐK Trung ương Cần Thơ");
  };

  // ---- CRUD HANDLERS CHO CÁC KHỐI ĐỘNG ----

  // 1. Thống kê
  const addStat = () => {
    const newItem: PortalStatItem = {
      id: "stat-" + Date.now(),
      number: "100+",
      label: "Tiêu chí thống kê mới",
    };
    setForm((f) => ({ ...f, stats: [...(f.stats || []), newItem] }));
  };
  const updateStat = (id: string, field: "number" | "label", val: string) => {
    setForm((f) => ({
      ...f,
      stats: f.stats.map((s) => (s.id === id ? { ...s, [field]: val } : s)),
    }));
  };
  const deleteStat = (id: string) => {
    setForm((f) => ({ ...f, stats: f.stats.filter((s) => s.id !== id) }));
  };

  // 2. Điểm nổi bật BV
  const addHighlight = () => {
    const newItem: PortalHighlightItem = {
      id: "hl-" + Date.now(),
      title: "Tiêu điểm cơ sở vật chất mới",
      subtitle: "Mô tả ngắn gọn về quy mô hoặc trang thiết bị",
    };
    setForm((f) => ({ ...f, highlights: [...(f.highlights || []), newItem] }));
  };
  const updateHighlight = (id: string, field: "title" | "subtitle", val: string) => {
    setForm((f) => ({
      ...f,
      highlights: f.highlights.map((h) => (h.id === id ? { ...h, [field]: val } : h)),
    }));
  };
  const deleteHighlight = (id: string) => {
    setForm((f) => ({ ...f, highlights: f.highlights.filter((h) => h.id !== id) }));
  };

  // 3. Trụ cột đào tạo trọng điểm
  const addProgram = () => {
    const newItem: PortalProgramItem = {
      id: "prog-" + Date.now(),
      title: "Chương trình tuyển sinh mới",
      description: "Mô tả đối tượng đào tạo, thời gian và mục tiêu cấp chứng chỉ...",
      feeNote: "Đơn giá: Theo quy định",
    };
    setForm((f) => ({ ...f, programs: [...(f.programs || []), newItem] }));
  };
  const updateProgram = (id: string, field: keyof PortalProgramItem, val: string) => {
    setForm((f) => ({
      ...f,
      programs: f.programs.map((p) => (p.id === id ? { ...p, [field]: val } : p)),
    }));
  };
  const deleteProgram = (id: string) => {
    setForm((f) => ({ ...f, programs: f.programs.filter((p) => p.id !== id) }));
  };

  // 4. Hồ sơ tuyển sinh
  const addDossier = () => {
    const nextIdx = (form.dossierItems?.length || 0) + 1;
    const newItem: PortalDossierItem = {
      id: "dos-" + Date.now(),
      title: `${nextIdx}. Giấy tờ yêu cầu mới`,
      description: "Mô tả quy cách nộp bản sao công chứng hoặc chụp ảnh scan...",
    };
    setForm((f) => ({ ...f, dossierItems: [...(f.dossierItems || []), newItem] }));
  };
  const updateDossier = (id: string, field: keyof PortalDossierItem, val: string) => {
    setForm((f) => ({
      ...f,
      dossierItems: f.dossierItems.map((d) => (d.id === id ? { ...d, [field]: val } : d)),
    }));
  };
  const deleteDossier = (id: string) => {
    setForm((f) => ({ ...f, dossierItems: f.dossierItems.filter((d) => d.id !== id) }));
  };

  // 5. Các bước đăng ký
  const addStep = () => {
    const nextNum = String((form.steps?.length || 0) + 1).padStart(2, "0");
    const newItem: PortalStepItem = {
      id: "step-" + Date.now(),
      stepNumber: nextNum,
      title: "Tên bước quy trình mới",
      description: "Mô tả thao tác học viên cần thực hiện ở bước này...",
    };
    setForm((f) => ({ ...f, steps: [...(f.steps || []), newItem] }));
  };
  const updateStep = (id: string, field: keyof PortalStepItem, val: string) => {
    setForm((f) => ({
      ...f,
      steps: f.steps.map((s) => (s.id === id ? { ...s, [field]: val } : s)),
    }));
  };
  const deleteStep = (id: string) => {
    setForm((f) => ({ ...f, steps: f.steps.filter((s) => s.id !== id) }));
  };

  return (
    <div className="space-y-6">
      {/* Header thanh công cụ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card p-4 rounded-xl border shadow-xs">
        <div className="flex items-center gap-3">
          <HospitalLogo className="size-11 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-foreground">
              Quản Trị Toàn Diện Cổng Tuyển Sinh & Đào Tạo Công Khai (Public Portal)
            </h2>
            <p className="text-xs text-muted-foreground">
              Cấu hình và thêm / sửa / xóa linh hoạt toàn bộ tiêu đề, logo, banner, chỉ số thành tựu, bài giới thiệu, danh mục hồ sơ, quy trình và hotline.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="text-xs h-9 gap-1.5 border-dashed"
          >
            <RotateCcw className="size-3.5" /> Mặc định BVĐK TW Cần Thơ
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            className="text-xs h-9 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs"
          >
            <Save className="size-3.5" /> Lưu cấu hình cổng
          </Button>
        </div>
      </div>

      <Tabs defaultValue="brand" className="space-y-4">
        <TabsList className="bg-muted/60 p-1 h-auto flex-wrap">
          <TabsTrigger value="brand" className="text-xs gap-1.5 py-1.5">
            <Building2 className="size-3.5" /> 1. Thương hiệu & Pháp lý
          </TabsTrigger>
          <TabsTrigger value="hero" className="text-xs gap-1.5 py-1.5">
            <Megaphone className="size-3.5" /> 2. Hero & Banner Ticker
          </TabsTrigger>
          <TabsTrigger value="stats" className="text-xs gap-1.5 py-1.5">
            <Award className="size-3.5" /> 3. Chỉ Số Thành Tựu ({form.stats?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="intro" className="text-xs gap-1.5 py-1.5">
            <Activity className="size-3.5" /> 4. Giới Thiệu BV ({form.highlights?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="programs" className="text-xs gap-1.5 py-1.5">
            <GraduationCap className="size-3.5" /> 5. Trụ Cột Tuyển Sinh ({form.programs?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="dossier" className="text-xs gap-1.5 py-1.5">
            <FolderOpen className="size-3.5" /> 6. Thành Phần Hồ Sơ ({form.dossierItems?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="steps" className="text-xs gap-1.5 py-1.5">
            <ListOrdered className="size-3.5" /> 7. Quy Trình 4 Bước ({form.steps?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="contact" className="text-xs gap-1.5 py-1.5">
            <Phone className="size-3.5" /> 8. Hotline & Tiếp Nhận
          </TabsTrigger>
          <TabsTrigger value="preview" className="text-xs gap-1.5 py-1.5">
            <Eye className="size-3.5" /> 9. Xem Trước
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: THƯƠNG HIỆU */}
        <TabsContent value="brand">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Building2 className="size-4 text-primary" /> Thông tin nhận diện cơ quan y tế & Website chính thức
              </CardTitle>
              <CardDescription className="text-xs">
                Hiển thị trên toàn bộ thanh tiêu đề, logo nhận diện, chân trang và liên kết về trang chủ bệnh viện.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tên bệnh viện / Đơn vị chủ quản *</Label>
                  <Input
                    value={form.hospitalName}
                    onChange={(e) => setForm((f) => ({ ...f, hospitalName: e.target.value }))}
                    placeholder="VD: BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ"
                    className="h-9 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tên trung tâm / Khoa phụ trách đào tạo *</Label>
                  <Input
                    value={form.subTitle}
                    onChange={(e) => setForm((f) => ({ ...f, subTitle: e.target.value }))}
                    placeholder="VD: TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN"
                    className="h-9 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Mã cơ sở đào tạo liên tục Bộ Y tế cấp *</Label>
                  <Input
                    value={form.facilityCode}
                    onChange={(e) => setForm((f) => ({ ...f, facilityCode: e.target.value }))}
                    placeholder="VD: Mã cơ sở đào tạo liên tục Bộ Y tế: C01.27"
                    className="h-9 text-xs font-mono font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Globe className="size-3.5 text-primary" /> Link Website chính thức của Bệnh viện *
                  </Label>
                  <Input
                    value={form.websiteUrl}
                    onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
                    placeholder="VD: http://bvtwct.vn/"
                    className="h-9 text-xs font-mono font-bold text-blue-600 dark:text-blue-400"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Khẩu hiệu / Định vị sứ mệnh (Tagline)</Label>
                  <Input
                    value={form.tagline}
                    onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                    placeholder="VD: Đơn vị hạt nhân y tế chuyên sâu vùng Đồng bằng sông Cửu Long"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: HERO BANNER & TICKER */}
        <TabsContent value="hero">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Megaphone className="size-4 text-primary" /> Tiêu đề Hero Banner & Dòng tin thông báo tuyển sinh
              </CardTitle>
              <CardDescription className="text-xs">
                Khối banner chính nổi bật ở đầu trang giúp tạo ấn tượng chuyên nghiệp với học viên.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Huy hiệu chứng thực nổi bật (Badge)</Label>
                  <Input
                    value={form.heroBadge}
                    onChange={(e) => setForm((f) => ({ ...f, heroBadge: e.target.value }))}
                    placeholder="VD: Cơ Sở Đào Tạo Y Khoa Liên Tục Chuẩn Bộ Y Tế"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tiêu đề lớn Hero (Headline) *</Label>
                  <Input
                    value={form.heroTitle}
                    onChange={(e) => setForm((f) => ({ ...f, heroTitle: e.target.value }))}
                    placeholder="VD: CỔNG TUYỂN SINH & TIẾP NHẬN HỒ SƠ ĐÀO TẠO Y KHOA TRỰC TUYẾN"
                    className="h-9 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Lời giới thiệu / Mô tả sứ mệnh đào tạo *</Label>
                  <Textarea
                    rows={3}
                    value={form.heroDescription}
                    onChange={(e) => setForm((f) => ({ ...f, heroDescription: e.target.value }))}
                    placeholder="Nhập thông tin giới thiệu về hoạt động đào tạo CME, thực hành 18 tháng và chuyển giao kỹ thuật..."
                    className="text-xs resize-y"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Dòng tin thông báo tuyển sinh mới nhất (Ticker)</Label>
                  <Input
                    value={form.bannerAnnouncement}
                    onChange={(e) => setForm((f) => ({ ...f, bannerAnnouncement: e.target.value }))}
                    placeholder="VD: 🔔 Tuyển sinh các lớp đào tạo chuyên môn y khoa & cấp chứng chỉ CME năm 2026..."
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: CHỈ SỐ THÀNH TỰU (DYNAMIC LIST) */}
        <TabsContent value="stats">
          <Card>
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Award className="size-4 text-primary" /> Khối Chỉ Số Thành Tựu & Uy Tín
                </CardTitle>
                <CardDescription className="text-xs">
                  Thêm, sửa, xóa các khối chỉ số thống kê hiển thị ngay dưới Hero Banner.
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sw-stats" className="text-xs cursor-pointer">Hiển thị</Label>
                  <Switch
                    id="sw-stats"
                    checked={form.showStatsBanner}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, showStatsBanner: c }))}
                  />
                </div>
                <Button size="sm" onClick={addStat} className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  <Plus className="size-3.5" /> Thêm chỉ số
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {(form.stats || []).map((s, idx) => (
                  <div key={s.id} className="p-3 rounded-xl border bg-muted/20 space-y-2 relative group">
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] font-bold text-primary">Chỉ số #{idx + 1}</Label>
                      <button
                        type="button"
                        onClick={() => deleteStat(s.id)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Xóa chỉ số này"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <Input
                      value={s.number}
                      onChange={(e) => updateStat(s.id, "number", e.target.value)}
                      placeholder="VD: 15.000+"
                      className="h-8 text-xs font-bold font-mono"
                    />
                    <Input
                      value={s.label}
                      onChange={(e) => updateStat(s.id, "label", e.target.value)}
                      placeholder="VD: Học viên tốt nghiệp"
                      className="h-8 text-xs"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: GIỚI THIỆU BỆNH VIỆN & CƠ SỞ VẬT CHẤT (DYNAMIC LIST) */}
        <TabsContent value="intro">
          <Card>
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Activity className="size-4 text-primary" /> Bài Giới Thiệu Bệnh Viện & Cơ Sở Vật Chất
                </CardTitle>
                <CardDescription className="text-xs">
                  Cấu hình bài viết tổng quan và các điểm nổi bật (Quy mô giường bệnh, trang thiết bị, chuyên gia).
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sw-intro" className="text-xs cursor-pointer">Hiển thị</Label>
                  <Switch
                    id="sw-intro"
                    checked={form.showHospitalIntro}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, showHospitalIntro: c }))}
                  />
                </div>
                <Button size="sm" onClick={addHighlight} className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  <Plus className="size-3.5" /> Thêm điểm nổi bật
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Bài viết giới thiệu tóm tắt bệnh viện</Label>
                <Textarea
                  rows={4}
                  value={form.hospitalOverview}
                  onChange={(e) => setForm((f) => ({ ...f, hospitalOverview: e.target.value }))}
                  placeholder="Nhập thông tin giới thiệu quy mô giường bệnh, trang thiết bị, các chuyên khoa mũi nhọn của Bệnh viện..."
                  className="text-xs resize-y"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold">Danh sách thẻ điểm nổi bật ({form.highlights?.length || 0}):</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(form.highlights || []).map((h, idx) => (
                    <div key={h.id} className="p-3 rounded-xl border bg-muted/20 space-y-2 relative group">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-bold text-primary">Thẻ #{idx + 1}</Label>
                        <button
                          type="button"
                          onClick={() => deleteHighlight(h.id)}
                          className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                          title="Xóa thẻ này"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                      <Input
                        value={h.title}
                        onChange={(e) => updateHighlight(h.id, "title", e.target.value)}
                        placeholder="VD: Quy mô 1.200+ Giường bệnh"
                        className="h-8 text-xs font-bold"
                      />
                      <Input
                        value={h.subtitle}
                        onChange={(e) => updateHighlight(h.id, "subtitle", e.target.value)}
                        placeholder="VD: Hơn 40 khoa phòng lâm sàng"
                        className="h-8 text-xs text-muted-foreground"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: TRỤ CỘT ĐÀO TẠO TRỌNG ĐIỂM (DYNAMIC LIST) */}
        <TabsContent value="programs">
          <Card>
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <GraduationCap className="size-4 text-primary" /> Các Khung Chương Trình Tuyển Sinh Trọng Điểm
                </CardTitle>
                <CardDescription className="text-xs">
                  Thêm, sửa, xóa các thẻ nhóm đào tạo (Thực hành 18 tháng NĐ 96, CME ngắn hạn, Điều dưỡng - KTV, Chuyển giao 1816...).
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sw-programs" className="text-xs cursor-pointer">Hiển thị</Label>
                  <Switch
                    id="sw-programs"
                    checked={form.showProgramsSection}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, showProgramsSection: c }))}
                  />
                </div>
                <Button size="sm" onClick={addProgram} className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  <Plus className="size-3.5" /> Thêm chương trình
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(form.programs || []).map((p, idx) => (
                  <div key={p.id} className="p-4 rounded-xl border bg-muted/20 space-y-2.5 relative group">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-primary">Nhóm chương trình #{idx + 1}</Label>
                      <button
                        type="button"
                        onClick={() => deleteProgram(p.id)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Xóa chương trình này"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Tên chương trình tuyển sinh:</Label>
                      <Input
                        value={p.title}
                        onChange={(e) => updateProgram(p.id, "title", e.target.value)}
                        placeholder="VD: Thực Hành Khám Chữa Bệnh Cấp GPHN"
                        className="h-8 text-xs font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Mô tả tóm tắt đối tượng & thời lượng:</Label>
                      <Textarea
                        rows={2}
                        value={p.description}
                        onChange={(e) => updateProgram(p.id, "description", e.target.value)}
                        placeholder="Đào tạo thực hành lâm sàng cho Bác sĩ (18 tháng)..."
                        className="text-xs resize-y"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">Ghi chú học phí / định mức:</Label>
                      <Input
                        value={p.feeNote}
                        onChange={(e) => updateProgram(p.id, "feeNote", e.target.value)}
                        placeholder="VD: Đơn giá: 3.000.000 đ/tháng"
                        className="h-8 text-xs font-semibold text-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: THÀNH PHẦN HỒ SƠ TUYỂN SINH (DYNAMIC LIST) */}
        <TabsContent value="dossier">
          <Card>
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <FolderOpen className="size-4 text-primary" /> Thành Phần Hồ Sơ Tuyển Sinh Cần Chuẩn Bị
                </CardTitle>
                <CardDescription className="text-xs">
                  Thêm, sửa, xóa danh mục các loại giấy tờ học viên cần chuẩn bị để nộp trực tuyến hoặc nộp gốc.
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sw-dossier" className="text-xs cursor-pointer">Hiển thị</Label>
                  <Switch
                    id="sw-dossier"
                    checked={form.showDossierSection}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, showDossierSection: c }))}
                  />
                </div>
                <Button size="sm" onClick={addDossier} className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  <Plus className="size-3.5" /> Thêm giấy tờ hồ sơ
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {(form.dossierItems || []).map((d, idx) => (
                  <div key={d.id} className="p-3 rounded-xl border bg-muted/20 space-y-2 relative group">
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] font-bold text-primary">Giấy tờ #{idx + 1}</Label>
                      <button
                        type="button"
                        onClick={() => deleteDossier(d.id)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Xóa mục này"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <Input
                      value={d.title}
                      onChange={(e) => updateDossier(d.id, "title", e.target.value)}
                      placeholder="VD: 1. Đơn đăng ký học"
                      className="h-8 text-xs font-bold"
                    />

                    <Textarea
                      rows={2}
                      value={d.description}
                      onChange={(e) => updateDossier(d.id, "description", e.target.value)}
                      placeholder="Mô tả chi tiết loại giấy tờ..."
                      className="text-xs resize-y"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 7: QUY TRÌNH 4 BƯỚC ĐĂNG KÝ (DYNAMIC LIST) */}
        <TabsContent value="steps">
          <Card>
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <ListOrdered className="size-4 text-primary" /> Quy Trình Đăng Ký Tuyển Sinh Trực Tuyến
                </CardTitle>
                <CardDescription className="text-xs">
                  Thêm, sửa, xóa các bước hướng dẫn học viên thực hiện quy trình đăng ký nhập học số hóa.
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sw-steps" className="text-xs cursor-pointer">Hiển thị</Label>
                  <Switch
                    id="sw-steps"
                    checked={form.showAdmissionSteps}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, showAdmissionSteps: c }))}
                  />
                </div>
                <Button size="sm" onClick={addStep} className="text-xs h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  <Plus className="size-3.5" /> Thêm bước quy trình
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {(form.steps || []).map((st, idx) => (
                  <div key={st.id} className="p-3 rounded-xl border bg-muted/20 space-y-2 relative group">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={st.stepNumber}
                          onChange={(e) => updateStep(st.id, "stepNumber", e.target.value)}
                          placeholder="01"
                          className="h-6 w-10 text-[11px] font-black text-center font-mono p-0"
                        />
                        <Label className="text-[11px] font-bold text-primary">Bước #{idx + 1}</Label>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteStep(st.id)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Xóa bước này"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <Input
                      value={st.title}
                      onChange={(e) => updateStep(st.id, "title", e.target.value)}
                      placeholder="VD: Chọn Lớp & Điền Hồ Sơ"
                      className="h-8 text-xs font-bold"
                    />

                    <Textarea
                      rows={2}
                      value={st.description}
                      onChange={(e) => updateStep(st.id, "description", e.target.value)}
                      placeholder="Mô tả thao tác..."
                      className="text-xs resize-y"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 8: HOTLINE & LIÊN HỆ */}
        <TabsContent value="contact">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Phone className="size-4 text-primary" /> Hotline tư vấn & Địa chỉ tiếp nhận hồ sơ
              </CardTitle>
              <CardDescription className="text-xs">
                Hiển thị ở chân trang và banner hỗ trợ học viên giải đáp thắc mắc.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Số điện thoại Hotline tuyển sinh *</Label>
                  <Input
                    value={form.hotline}
                    onChange={(e) => setForm((f) => ({ ...f, hotline: e.target.value }))}
                    placeholder="0292.3820.071 — 0918.247.000"
                    className="h-9 text-xs font-bold text-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Hòm thư điện tử (Email tiếp nhận) *</Label>
                  <Input
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="daotao.bvtwct@gmail.com"
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Địa chỉ cơ quan tiếp nhận hồ sơ gốc *</Label>
                  <Input
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="Số 315 Nguyễn Văn Linh, Phường An Khánh, Quận Ninh Kiều, TP. Cần Thơ"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Thời gian làm việc & tiếp học viên</Label>
                  <Input
                    value={form.workingHours}
                    onChange={(e) => setForm((f) => ({ ...f, workingHours: e.target.value }))}
                    placeholder="Thứ 2 – Thứ 6: 07:00 – 17:00 (Nghỉ Thứ 7, Chủ Nhật)"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 9: LIVE PREVIEW */}
        <TabsContent value="preview">
          <Card className="overflow-hidden border shadow-sm">
            <CardHeader className="p-3 bg-muted/40 border-b">
              <CardTitle className="text-xs font-bold text-foreground flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Eye className="size-3.5 text-primary" /> Khung Xem Trước Trực Quan Cổng Tuyển Sinh
                </span>
                <span className="text-[11px] text-muted-foreground font-normal">
                  Được cập nhật tự động theo các trường cấu hình ở trên
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 bg-slate-50 dark:bg-slate-950 space-y-6">
              {/* Mini Hero Mockup */}
              <div className="rounded-2xl bg-gradient-to-br from-blue-900 via-sky-900 to-indigo-950 text-white p-6 md:p-8 space-y-4 shadow-xl border border-blue-500/20">
                <div className="flex items-center gap-3">
                  <HospitalLogo className="size-12 shadow-md" />
                  <div>
                    <div className="text-xs font-black uppercase text-sky-300">{form.hospitalName}</div>
                    <div className="text-sm font-bold text-white">{form.subTitle}</div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-bold">
                  <Sparkles className="size-3.5 text-amber-400" />
                  {form.heroBadge}
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                  {form.heroTitle}
                </h1>
                <p className="text-xs md:text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                  {form.heroDescription}
                </p>

                {form.showStatsBanner && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-blue-400/20">
                    {(form.stats || []).map((s) => (
                      <div key={s.id}>
                        <div className="text-lg font-black text-amber-300 font-mono">{s.number}</div>
                        <div className="text-[11px] text-blue-200">{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct link mockup */}
              <div className="p-4 rounded-xl bg-card border shadow-xs flex items-center justify-between">
                <span className="text-xs font-semibold">Liên kết website chính thức:</span>
                <a
                  href={form.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 font-mono"
                >
                  {form.websiteUrl} <ExternalLink className="size-3" />
                </a>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default PortalConfigAdminTab;
