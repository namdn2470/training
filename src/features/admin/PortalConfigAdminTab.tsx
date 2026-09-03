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
  getPortalConfig,
  savePortalConfig,
  resetPortalConfig,
  DEFAULT_PORTAL_CONFIG,
} from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";

export function PortalConfigAdminTab() {
  const [form, setForm] = useState<PublicPortalConfig>(getPortalConfig);

  const handleSave = () => {
    savePortalConfig(form);
    toast.success("✅ Đã lưu cấu hình Cổng Đào Tạo Công Khai thành công!");
  };

  const handleReset = () => {
    const res = resetPortalConfig();
    setForm(res);
    toast.info("Đã khôi phục cấu hình chuẩn Bệnh viện Đa khoa Trung ương Cần Thơ");
  };

  return (
    <div className="space-y-6">
      {/* Header thanh công cụ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card p-4 rounded-xl border shadow-xs">
        <div className="flex items-center gap-3">
          <HospitalLogo className="size-10 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-foreground">
              Cấu Hình Cổng Tuyển Sinh & Đào Tạo Công Khai (Public Portal)
            </h2>
            <p className="text-xs text-muted-foreground">
              Tùy biến thông tin thương hiệu bệnh viện, liên kết website chính thức, banner tuyển sinh, hotline, và bài giới thiệu.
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
            <Building2 className="size-3.5" /> 1. Thương hiệu & Website BV
          </TabsTrigger>
          <TabsTrigger value="hero" className="text-xs gap-1.5 py-1.5">
            <Megaphone className="size-3.5" /> 2. Banner Tuyển Sinh & Thông Báo
          </TabsTrigger>
          <TabsTrigger value="stats" className="text-xs gap-1.5 py-1.5">
            <Award className="size-3.5" /> 3. Chỉ Số Thành Tựu
          </TabsTrigger>
          <TabsTrigger value="contact" className="text-xs gap-1.5 py-1.5">
            <Phone className="size-3.5" /> 4. Hotline & Tiếp Nhận Hồ Sơ
          </TabsTrigger>
          <TabsTrigger value="preview" className="text-xs gap-1.5 py-1.5">
            <Eye className="size-3.5" /> 5. Xem Trước (Live Preview)
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: THƯƠNG HIỆU */}
        <TabsContent value="brand">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Building2 className="size-4 text-primary" /> Thông tin nhận diện cơ sở đào tạo y tế & Link Website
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
                    placeholder="VD: Trung Tâm Đào Tạo & Chỉ Đạo Tuyến"
                    className="h-9 text-xs font-medium"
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
                    placeholder="VD: https://bvcantho.vn/"
                    className="h-9 text-xs font-mono font-bold text-blue-600 dark:text-blue-400"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Bài viết tóm tắt giới thiệu về Bệnh viện</Label>
                  <Textarea
                    rows={3}
                    value={form.hospitalOverview}
                    onChange={(e) => setForm((f) => ({ ...f, hospitalOverview: e.target.value }))}
                    placeholder="Nhập thông tin giới thiệu quy mô giường bệnh, trang thiết bị, các chuyên khoa mũi nhọn của Bệnh viện..."
                    className="text-xs resize-y"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: HERO BANNER & TUYỂN SINH */}
        <TabsContent value="hero">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Megaphone className="size-4 text-primary" /> Tiêu đề Hero Banner & Thông báo khẩn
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
                    placeholder="VD: Cổng Tuyển Sinh & Đào Tạo Y Khoa Trực Tuyến"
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
                    placeholder="VD: Tuyển sinh các lớp đào tạo chuyên môn y khoa & cấp chứng chỉ CME năm 2026..."
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: CHỈ SỐ THÀNH TỰU */}
        <TabsContent value="stats">
          <Card>
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Award className="size-4 text-primary" /> 4 Khối thống kê uy tín bệnh viện
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label htmlFor="sw-stats" className="text-xs cursor-pointer">Hiển thị khối thống kê</Label>
                  <Switch
                    id="sw-stats"
                    checked={form.showStatsBanner}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, showStatsBanner: c }))}
                  />
                </div>
              </div>
              <CardDescription className="text-xs">
                Giúp khẳng định quy mô và chất lượng đào tạo của bệnh viện đa khoa trung ương.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {/* Chỉ số 1 */}
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                  <Label className="text-xs font-bold text-primary">Chỉ số 1: Học viên</Label>
                  <Input
                    value={form.stat1Number}
                    onChange={(e) => setForm((f) => ({ ...f, stat1Number: e.target.value }))}
                    placeholder="15.000+"
                    className="h-8 text-xs font-bold font-mono"
                  />
                  <Input
                    value={form.stat1Label}
                    onChange={(e) => setForm((f) => ({ ...f, stat1Label: e.target.value }))}
                    placeholder="Học viên đã tốt nghiệp"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Chỉ số 2 */}
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                  <Label className="text-xs font-bold text-primary">Chỉ số 2: Chuyên đề</Label>
                  <Input
                    value={form.stat2Number}
                    onChange={(e) => setForm((f) => ({ ...f, stat2Number: e.target.value }))}
                    placeholder="120+"
                    className="h-8 text-xs font-bold font-mono"
                  />
                  <Input
                    value={form.stat2Label}
                    onChange={(e) => setForm((f) => ({ ...f, stat2Label: e.target.value }))}
                    placeholder="Chuyên đề CME"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Chỉ số 3 */}
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                  <Label className="text-xs font-bold text-primary">Chỉ số 3: Chứng chỉ</Label>
                  <Input
                    value={form.stat3Number}
                    onChange={(e) => setForm((f) => ({ ...f, stat3Number: e.target.value }))}
                    placeholder="100%"
                    className="h-8 text-xs font-bold font-mono"
                  />
                  <Input
                    value={form.stat3Label}
                    onChange={(e) => setForm((f) => ({ ...f, stat3Label: e.target.value }))}
                    placeholder="Chứng chỉ chuẩn BYT"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Chỉ số 4 */}
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2">
                  <Label className="text-xs font-bold text-primary">Chỉ số 4: Chỉ đạo tuyến</Label>
                  <Input
                    value={form.stat4Number}
                    onChange={(e) => setForm((f) => ({ ...f, stat4Number: e.target.value }))}
                    placeholder="50+"
                    className="h-8 text-xs font-bold font-mono"
                  />
                  <Input
                    value={form.stat4Label}
                    onChange={(e) => setForm((f) => ({ ...f, stat4Label: e.target.value }))}
                    placeholder="Bệnh viện tuyến dưới"
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: HOTLINE & LIÊN HỆ */}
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

        {/* TAB 5: LIVE PREVIEW */}
        <TabsContent value="preview">
          <Card className="overflow-hidden border shadow-sm">
            <CardHeader className="p-3 bg-muted/40 border-b">
              <CardTitle className="text-xs font-bold text-foreground flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Eye className="size-3.5 text-primary" /> Khung Xem Trước Trực Quan Cổng Đào Tạo Public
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
                    <div>
                      <div className="text-lg font-black text-amber-300 font-mono">{form.stat1Number}</div>
                      <div className="text-[11px] text-blue-200">{form.stat1Label}</div>
                    </div>
                    <div>
                      <div className="text-lg font-black text-emerald-300 font-mono">{form.stat2Number}</div>
                      <div className="text-[11px] text-blue-200">{form.stat2Label}</div>
                    </div>
                    <div>
                      <div className="text-lg font-black text-cyan-300 font-mono">{form.stat3Number}</div>
                      <div className="text-[11px] text-blue-200">{form.stat3Label}</div>
                    </div>
                    <div>
                      <div className="text-lg font-black text-purple-300 font-mono">{form.stat4Number}</div>
                      <div className="text-[11px] text-blue-200">{form.stat4Label}</div>
                    </div>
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
