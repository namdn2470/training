import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Star,
  Trash2,
  Plus,
  Save,
  Upload,
  ImageIcon,
  Loader2,
  X,
  Printer,
  Sparkles,
  Award,
  Building2,
  FileCheck2,
  ZoomIn,
  ZoomOut,
  Stamp,
  QrCode,
  PenTool,
  Palette,
  FileText,
  Flag,
} from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useCertTemplates,
  useSaveCertTemplate,
  useDeleteCertTemplate,
  useSetDefaultCertTemplate,
  DEFAULT_CERT_TEMPLATE,
  HOSPITAL_CERT_TEMPLATES,
  fileToDataUrl,
  type CertTemplate,
  type CertTemplateInput,
} from "@/features/training/use-cert-templates";
import {
  buildCertPrintStyles,
  buildCertSheetHtml,
  generateBulkCertificateWindow,
} from "@/features/training/certificate-html";
import type { CertRow } from "@/features/training/use-training";

export const Route = createFileRoute("/_authenticated/dao-tao/mau-chung-nhan")({
  head: () => ({ meta: [{ title: "Mẫu Chứng Nhận Đào Tạo - BVĐK Trung Ương Cần Thơ" }] }),
  component: Page,
});

const SAMPLE_ROW: CertRow = {
  id: "sample-01",
  code: "BVCT-CME-2026-0886",
  status: "ISSUED",
  issued_at: new Date().toISOString(),
  expire_at: null,
  verification_hash: "a8f9c1b4e2d3f567890123456789abcdef0123456789abcdef0123456789abcd",
  student_code: "HV2026-0886",
  student_name: "BS. NGUYỄN VĂN AN",
  class_code: "ACLS-2026-01",
  class_name: "Kỹ thuật Đặt Catheter Tĩnh mạch Trung tâm & Cấp cứu Tim mạch nâng cao (ACLS)",
};

function Page() {
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;
  const tenantName = orgCtx.data?.tenants.find((t) => t.id === tenantId)?.name;

  const q = useCertTemplates(tenantId);
  const save = useSaveCertTemplate(tenantId);
  const del = useDeleteCertTemplate(tenantId);
  const setDef = useSetDefaultCertTemplate(tenantId);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<CertTemplateInput>(DEFAULT_CERT_TEMPLATE);
  const [dirty, setDirty] = useState(false);
  const [confirmDel, setConfirmDel] = useState<CertTemplate | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewScale, setPreviewScale] = useState(0.48);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => q.data ?? [], [q.data]);
  const selected = list.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    if (list.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !list.some((t) => t.id === selectedId)) {
      const def = list.find((t) => t.is_default) ?? list[0];
      setSelectedId(def.id);
    }
  }, [list, selectedId]);

  useEffect(() => {
    if (selected) {
      setForm({
        name: selected.name,
        is_default: selected.is_default,
        logo_url: selected.logo_url,
        header_title: selected.header_title,
        subtitle: selected.subtitle,
        intro_text: selected.intro_text,
        body_text: selected.body_text,
        footer_note: selected.footer_note,
        issuer_name: selected.issuer_name,
        issuer_title: selected.issuer_title,
        signer_name: selected.signer_name,
        signer_title: selected.signer_title,
        signer_location: selected.signer_location,
        primary_color: selected.primary_color,

        agency_name: selected.agency_name ?? "BỘ Y TẾ",
        hospital_name: selected.hospital_name ?? selected.issuer_name ?? "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
        center_name: selected.center_name ?? selected.issuer_title ?? "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
        facility_code: selected.facility_code ?? "Mã cơ sở đào tạo liên tục: C01.27",
        national_title: selected.national_title ?? "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
        national_motto: selected.national_motto ?? "Độc lập – Tự do – Hạnh phúc",
        show_national_header: selected.show_national_header ?? true,
        student_info_format: selected.student_info_format ?? "Mã học viên: {{student_code}} · Đơn vị công tác: Ngành Y tế / Tự do",
        course_detail_format: selected.course_detail_format ?? "Mã lớp: {{class_code}} · Thời lượng: 120 tiết (24 tín chỉ CME) · Xếp loại: GIỎI",
        second_signer_enabled: selected.second_signer_enabled ?? true,
        second_signer_title: selected.second_signer_title ?? "TRƯỞNG TRUNG TÂM ĐÀO TẠO & CĐT",
        second_signer_name: selected.second_signer_name ?? "BS.CKII. HUỲNH VĂN DŨNG",
        show_red_seal: selected.show_red_seal ?? true,
        seal_text: selected.seal_text ?? "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
        show_qr_code: selected.show_qr_code ?? true,
        qr_note: selected.qr_note ?? "Quét mã QR để xác thực văn bằng gốc",
        cert_number_prefix: selected.cert_number_prefix ?? "BVCT-CME-{{year}}",
        log_book_prefix: selected.log_book_prefix ?? "C01.27/{{year}}/CN-{{number}}",
        secondary_color: selected.secondary_color ?? "#b45309",
        border_style: selected.border_style ?? "DOUBLE_GOLD",
        bg_pattern: selected.bg_pattern ?? "GUILLOCHE",
      });
      setDirty(false);
    }
  }, [selected?.id]); // eslint-disable-line

  const patch = (p: Partial<CertTemplateInput>) => {
    setForm((f) => ({ ...f, ...p }));
    setDirty(true);
  };

  const onNew = () => {
    setSelectedId(null);
    setForm({
      ...DEFAULT_CERT_TEMPLATE,
      is_default: list.length === 0,
      name: `Mẫu chứng nhận mới ${list.length + 1}`,
    });
    setDirty(true);
  };

  const applyPreset = (preset: CertTemplateInput) => {
    setForm((prev) => ({
      ...prev,
      ...preset,
      is_default: prev.is_default,
    }));
    setDirty(true);
    toast.info(`Đã nạp mẫu chuẩn: "${preset.name}"`);
  };

  const onSave = async () => {
    if (!form.name.trim()) {
      toast.error("Vui lòng nhập tên mẫu");
      return;
    }
    try {
      const id = await save.mutateAsync({ id: selectedId ?? undefined, values: form });
      setSelectedId(id);
      setDirty(false);
      toast.success("✅ Đã lưu cấu hình mẫu chứng nhận thành công!");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onDelete = async () => {
    if (!confirmDel) return;
    try {
      await del.mutateAsync(confirmDel.id);
      if (confirmDel.id === selectedId) setSelectedId(null);
      setConfirmDel(null);
      toast.success("Đã xoá mẫu chứng nhận");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onSetDefault = async (t: CertTemplate) => {
    try {
      await setDef.mutateAsync(t.id);
      toast.success("Đã đặt làm mẫu chứng nhận mặc định");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onLogoFile = async (file: File) => {
    if (file.size > 800 * 1024) {
      toast.error("Logo tối đa 800KB");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      patch({ logo_url: dataUrl });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleTestPrint = () => {
    try {
      generateBulkCertificateWindow([SAMPLE_ROW], tenantName, window.location.origin, form);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const previewHtml = useMemo(() => {
    return buildCertSheetHtml(SAMPLE_ROW, "", "", tenantName, form);
  }, [form, tenantName]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mẫu Chứng Nhận Đào Tạo"
        crumbs={[{ label: "Đào tạo" }, { label: "Mẫu chứng nhận chuẩn BVĐK Trung ương Cần Thơ" }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestPrint}
              className="text-xs h-9 gap-1.5 border-primary/30"
            >
              <Printer className="size-3.5 text-primary" /> In thử bản A4
            </Button>
            <Button variant="outline" size="sm" onClick={onNew} className="text-xs h-9 gap-1.5">
              <Plus className="size-3.5" /> Tạo mẫu mới
            </Button>
            <Button
              onClick={onSave}
              disabled={save.isPending || !dirty}
              size="sm"
              className="text-xs h-9 gap-1.5 bg-blue-600 hover:bg-blue-700 font-bold text-white shadow-xs"
            >
              {save.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              Lưu mẫu này
            </Button>
          </div>
        }
      />

      {/* Banner giới thiệu & Nút nạp nhanh 4 preset */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
            <Award className="size-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Mẫu Chứng Nhận Chuẩn Y Tế — Bệnh Viện Đa Khoa Trung Ương Cần Thơ (Mã C01.27)
            </h3>
            <p className="text-xs text-muted-foreground">
              Tùy chỉnh đầy đủ tiêu đề, cơ quan chủ quản, câu dẫn, định dạng khóa học, chữ ký 2 cấp, con dấu đỏ và mã QR xác thực theo NĐ 96/2023/NĐ-CP & TT 22, 26/BYT.
            </p>
          </div>
        </div>

        {/* Nút chọn nhanh preset */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-semibold text-muted-foreground mr-1">Nạp mẫu chuẩn:</span>
          {HOSPITAL_CERT_TEMPLATES.map((tpl, idx) => (
            <Button
              key={idx}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyPreset(tpl)}
              className="text-[11px] h-7 px-2.5 bg-card hover:bg-primary/10 hover:text-primary transition-colors font-medium shadow-2xs"
            >
              <Sparkles className="size-3 mr-1 text-amber-500" />
              {idx === 0 ? "1. CME (C01.27)" : idx === 1 ? "2. Thực hành GPHN" : idx === 2 ? "3. Kỹ thuật 1816" : "4. Hội thảo"}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[250px,1fr,minmax(420px,560px)] gap-4 items-start">
        {/* CỘT 1: DANH SÁCH MẪU */}
        <Card className="shadow-xs">
          <CardHeader className="p-3 pb-2 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileCheck2 className="size-3.5 text-primary" /> Mẫu lưu trữ ({list.length})
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={onNew} className="h-6 w-6" title="Tạo mới">
                <Plus className="size-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-2 space-y-1">
            {q.isLoading && <div className="text-xs text-muted-foreground p-3 text-center">Đang tải danh sách...</div>}
            {list.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (dirty && !confirm("Bạn có thay đổi chưa lưu, có chắc muốn chuyển mẫu khác?")) return;
                  setSelectedId(t.id);
                }}
                className={`w-full text-left p-2.5 rounded-lg text-xs hover:bg-muted/80 flex flex-col gap-1 transition-all border ${
                  selectedId === t.id
                    ? "bg-primary/5 border-primary/40 font-semibold text-primary shadow-xs"
                    : "border-transparent text-foreground"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate flex-1 font-medium">{t.name}</span>
                  {t.is_default && (
                    <Badge variant="default" className="text-[9px] h-4 px-1.5 bg-amber-500 hover:bg-amber-600 text-white gap-0.5">
                      <Star className="size-2.5 fill-current" /> Mặc định
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span className="truncate">{t.subtitle || t.header_title}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block shrink-0 border"
                    style={{ backgroundColor: t.primary_color || "#0d5c91" }}
                  />
                </div>
              </button>
            ))}
            {list.length === 0 && !q.isLoading && (
              <div className="text-xs text-muted-foreground p-3 text-center">
                Chưa có mẫu nào. Bấm “Tạo mẫu mới” hoặc nạp mẫu chuẩn phía trên.
              </div>
            )}
          </CardContent>
        </Card>

        {/* CỘT 2: FORM THIẾT KẾ ĐẦY ĐỦ CÁC TRƯỜNG THÔNG TIN (TABBED) */}
        <Card className="shadow-xs">
          <CardHeader className="p-4 pb-2 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Award className="size-4 text-primary" /> Cấu Hình Chi Tiết Mẫu Chứng Nhận
                </CardTitle>
                <CardDescription className="text-xs">
                  Chỉnh sửa từng khối tiêu đề, cơ quan, câu chữ chứng nhận, chữ ký và con dấu.
                </CardDescription>
              </div>
              {dirty && (
                <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300 bg-amber-50 animate-pulse font-semibold">
                  Chưa lưu thay đổi
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            {/* Tên mẫu quản trị */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Tên mẫu chứng nhận (Quản trị hệ thống) *</Label>
              <Input
                value={form.name}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="VD: Chứng nhận Đào tạo liên tục (CME) - BVĐK Trung ương Cần Thơ"
                className="h-8 text-xs font-semibold"
              />
            </div>

            {/* TABBED SECTIONS ĐẦY ĐỦ CẤU HÌNH */}
            <Tabs defaultValue="header" className="space-y-3">
              <TabsList className="grid grid-cols-4 w-full h-9 p-1">
                <TabsTrigger value="header" className="text-xs gap-1 py-1">
                  <Building2 className="size-3" /> 1. Cơ quan & Logo
                </TabsTrigger>
                <TabsTrigger value="body" className="text-xs gap-1 py-1">
                  <FileText className="size-3" /> 2. Tiêu đề & Nội dung
                </TabsTrigger>
                <TabsTrigger value="signers" className="text-xs gap-1 py-1">
                  <PenTool className="size-3" /> 3. Chữ ký & Dấu
                </TabsTrigger>
                <TabsTrigger value="style" className="text-xs gap-1 py-1">
                  <Palette className="size-3" /> 4. Màu & Mã số
                </TabsTrigger>
              </TabsList>

              {/* ================= TAB 1: CƠ QUAN & QUỐC HIỆU ================= */}
              <TabsContent value="header" className="space-y-3 pt-1">
                {/* Logo đơn vị */}
                <div className="space-y-1 p-3 rounded-lg border bg-muted/20">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Building2 className="size-3.5 text-primary" /> Logo Bệnh viện / Cơ sở Đào tạo
                  </Label>
                  <div className="flex items-center gap-3 pt-1">
                    <div className="w-14 h-14 rounded-lg border bg-background flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                      {form.logo_url ? (
                        <img
                          src={form.logo_url}
                          alt="logo"
                          className="max-w-full max-h-full object-contain p-1"
                        />
                      ) : (
                        <ImageIcon className="size-6 text-muted-foreground/40" />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/svg+xml,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onLogoFile(f);
                          e.target.value = "";
                        }}
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileRef.current?.click()}
                          disabled={uploading}
                          className="h-7 text-xs gap-1"
                        >
                          {uploading ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
                          Tải logo lên
                        </Button>
                        {form.logo_url && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => patch({ logo_url: null })}
                            className="h-7 text-xs text-destructive gap-1"
                          >
                            <X className="size-3" /> Gỡ logo
                          </Button>
                        )}
                      </div>
                      <p className="text-[10.5px] text-muted-foreground">PNG nền trong suốt, tối đa 800KB.</p>
                    </div>
                  </div>
                </div>

                {/* Khối cơ quan chủ quản (Góc trái) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg border bg-muted/20">
                  <div className="sm:col-span-2">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">
                      Đơn vị cấp phát chứng nhận (Góc trái phía trên)
                    </span>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Cơ quan cấp trên (Dòng 1)</Label>
                    <Input
                      value={form.agency_name ?? "BỘ Y TẾ"}
                      onChange={(e) => patch({ agency_name: e.target.value })}
                      placeholder="BỘ Y TẾ"
                      className="h-8 text-xs font-bold uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Tên bệnh viện (Dòng 2) *</Label>
                    <Input
                      value={form.hospital_name ?? form.issuer_name ?? "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ"}
                      onChange={(e) => patch({ hospital_name: e.target.value, issuer_name: e.target.value })}
                      placeholder="BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ"
                      className="h-8 text-xs font-extrabold uppercase text-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Trung tâm / Đơn vị đào tạo (Dòng 3)</Label>
                    <Input
                      value={form.center_name ?? form.issuer_title ?? "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN"}
                      onChange={(e) => patch({ center_name: e.target.value, issuer_title: e.target.value })}
                      placeholder="TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN"
                      className="h-8 text-xs uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Mã cơ sở đào tạo liên tục (Dòng 4)</Label>
                    <Input
                      value={form.facility_code ?? "Mã cơ sở đào tạo liên tục: C01.27"}
                      onChange={(e) => patch({ facility_code: e.target.value })}
                      placeholder="Mã cơ sở đào tạo liên tục: C01.27"
                      className="h-8 text-xs italic"
                    />
                  </div>
                </div>

                {/* Khối Quốc hiệu & Tiêu ngữ (Góc phải) */}
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Flag className="size-3.5" /> Quốc hiệu & Tiêu ngữ (Góc phải phía trên)
                    </span>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="sw-nat" className="text-xs font-semibold">Hiển thị:</Label>
                      <Switch
                        id="sw-nat"
                        checked={form.show_national_header !== false}
                        onCheckedChange={(c) => patch({ show_national_header: c })}
                      />
                    </div>
                  </div>

                  {form.show_national_header !== false && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Quốc hiệu</Label>
                        <Input
                          value={form.national_title ?? "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM"}
                          onChange={(e) => patch({ national_title: e.target.value })}
                          className="h-8 text-xs font-bold uppercase"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Tiêu ngữ</Label>
                        <Input
                          value={form.national_motto ?? "Độc lập – Tự do – Hạnh phúc"}
                          onChange={(e) => patch({ national_motto: e.target.value })}
                          className="h-8 text-xs font-semibold"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* ================= TAB 2: TIÊU ĐỀ & NỘI DUNG ================= */}
              <TabsContent value="body" className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Tiêu đề chính (In hoa lớn) *</Label>
                    <Input
                      value={form.header_title}
                      onChange={(e) => patch({ header_title: e.target.value })}
                      placeholder="GIẤY CHỨNG NHẬN"
                      className="h-8 text-xs font-extrabold uppercase text-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Tiêu đề phụ (Chương trình đào tạo) *</Label>
                    <Input
                      value={form.subtitle}
                      onChange={(e) => patch({ subtitle: e.target.value })}
                      placeholder="ĐÀO TẠO Y KHOA LIÊN TỤC (CME)"
                      className="h-8 text-xs font-bold uppercase text-amber-700"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Lời chứng nhận (Trước tên học viên) *</Label>
                    <Input
                      value={form.intro_text}
                      onChange={(e) => patch({ intro_text: e.target.value })}
                      placeholder="GIÁM ĐỐC BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ CHỨNG NHẬN"
                      className="h-8 text-xs font-semibold"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Mẫu hiển thị thông tin học viên</Label>
                    <Input
                      value={form.student_info_format ?? "Mã học viên: {{student_code}} · Đơn vị công tác: Ngành Y tế / Tự do"}
                      onChange={(e) => patch({ student_info_format: e.target.value })}
                      placeholder="Mã học viên: {{student_code}} · Đơn vị công tác: {{workplace}}"
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">Thẻ hỗ trợ: <code>{"{{student_code}}"}</code>, <code>{"{{student_name}}"}</code>, <code>{"{{workplace}}"}</code></p>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Lời chứng nhận 2 (Trước tên lớp đào tạo) *</Label>
                    <Input
                      value={form.body_text}
                      onChange={(e) => patch({ body_text: e.target.value })}
                      placeholder="Đã hoàn thành khóa đào tạo bồi dưỡng chuyên môn:"
                      className="h-8 text-xs font-semibold"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Mẫu hiển thị chi tiết khóa học & Kết quả</Label>
                    <Input
                      value={form.course_detail_format ?? "Mã lớp: {{class_code}} · Thời lượng: 120 tiết (24 tín chỉ CME) · Xếp loại: GIỎI"}
                      onChange={(e) => patch({ course_detail_format: e.target.value })}
                      placeholder="Mã lớp: {{class_code}} · Thời lượng: 120 tiết (24 tín chỉ CME) · Xếp loại: GIỎI"
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">Thẻ hỗ trợ: <code>{"{{class_code}}"}</code>, <code>{"{{class_name}}"}</code>, <code>{"{{duration}}"}</code>, <code>{"{{credits}}"}</code>, <code>{"{{grade}}"}</code></p>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Ghi chú căn cứ pháp lý (Chân chứng nhận)</Label>
                    <Textarea
                      rows={2}
                      value={form.footer_note ?? ""}
                      onChange={(e) => patch({ footer_note: e.target.value || null })}
                      placeholder="Chứng nhận được cấp theo Thông tư số 22/2013/TT-BYT và Thông tư số 26/2020/TT-BYT của Bộ Y tế. Mã cơ sở đào tạo liên tục: C01.27..."
                      className="text-xs font-sans resize-y"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* ================= TAB 3: CHỮ KÝ & CON DẤU ================= */}
              <TabsContent value="signers" className="space-y-3 pt-1">
                {/* Người ký chính (Bên phải - Giám đốc BV) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg border bg-muted/20">
                  <div className="sm:col-span-2">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">
                      Người ký chính & Thẩm quyền cao nhất (Góc phải)
                    </span>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Địa danh ký cấp *</Label>
                    <Input
                      value={form.signer_location ?? "Cần Thơ"}
                      onChange={(e) => patch({ signer_location: e.target.value || null })}
                      placeholder="Cần Thơ"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Chức danh người ký *</Label>
                    <Input
                      value={form.signer_title ?? "GIÁM ĐỐC BỆNH VIỆN"}
                      onChange={(e) => patch({ signer_title: e.target.value || null })}
                      placeholder="GIÁM ĐỐC BỆNH VIỆN"
                      className="h-8 text-xs font-bold uppercase"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-semibold">Họ và tên người ký *</Label>
                    <Input
                      value={form.signer_name ?? "BS.CKII. NGUYỄN TRI THỨC"}
                      onChange={(e) => patch({ signer_name: e.target.value || null })}
                      placeholder="BS.CKII. NGUYỄN TRI THỨC"
                      className="h-8 text-xs font-bold uppercase"
                    />
                  </div>
                </div>

                {/* Người ký thứ 2 (Bên giữa/trái - Trưởng Trung tâm / Phòng Đào tạo) */}
                <div className="p-3 rounded-lg border bg-muted/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <PenTool className="size-3.5" /> Chữ ký thứ 2 (Trưởng Trung tâm / Phòng Đào tạo)
                    </span>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="sw-sig2" className="text-xs font-semibold">Bật:</Label>
                      <Switch
                        id="sw-sig2"
                        checked={form.second_signer_enabled !== false}
                        onCheckedChange={(c) => patch({ second_signer_enabled: c })}
                      />
                    </div>
                  </div>

                  {form.second_signer_enabled !== false && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Chức vụ người ký 2</Label>
                        <Input
                          value={form.second_signer_title ?? "TRƯỞNG TRUNG TÂM ĐÀO TẠO & CĐT"}
                          onChange={(e) => patch({ second_signer_title: e.target.value })}
                          placeholder="TRƯỞNG TRUNG TÂM ĐÀO TẠO & CĐT"
                          className="h-8 text-xs font-bold uppercase"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Họ tên người ký 2</Label>
                        <Input
                          value={form.second_signer_name ?? "BS.CKII. HUỲNH VĂN DŨNG"}
                          onChange={(e) => patch({ second_signer_name: e.target.value })}
                          placeholder="BS.CKII. HUỲNH VĂN DŨNG"
                          className="h-8 text-xs font-bold uppercase"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Con dấu đỏ & Mã QR */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-2 p-2 rounded-md bg-background border">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold flex items-center gap-1.5">
                        <Stamp className="size-3.5 text-red-600" /> Dấu Đỏ Bệnh Viện
                      </Label>
                      <Switch
                        checked={form.show_red_seal !== false}
                        onCheckedChange={(c) => patch({ show_red_seal: c })}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">Hiển thị con dấu tròn đỏ mô phỏng chữ ký số của bệnh viện.</p>
                  </div>

                  <div className="space-y-2 p-2 rounded-md bg-background border">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold flex items-center gap-1.5">
                        <QrCode className="size-3.5 text-primary" /> Mã QR Tra Cứu
                      </Label>
                      <Switch
                        checked={form.show_qr_code !== false}
                        onCheckedChange={(c) => patch({ show_qr_code: c })}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">Mã QR quét để xác thực văn bằng gốc trực tuyến.</p>
                  </div>
                </div>
              </TabsContent>

              {/* ================= TAB 4: MÀU SẮC & MÃ SỐ ================= */}
              <TabsContent value="style" className="space-y-3 pt-1">
                {/* Màu sắc chủ đạo & viền vàng */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Tông màu chủ đạo (Viền chính & Tiêu đề)</Label>
                    <div className="flex gap-2 items-center">
                      <Input
                        type="color"
                        className="w-10 h-8 p-1 cursor-pointer"
                        value={form.primary_color}
                        onChange={(e) => patch({ primary_color: e.target.value })}
                      />
                      <Input
                        value={form.primary_color}
                        onChange={(e) => patch({ primary_color: e.target.value })}
                        className="font-mono text-xs h-8 flex-1 uppercase font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Màu viền hoa văn phụ (Mạ vàng đồng / Điểm nhấn)</Label>
                    <div className="flex gap-2 items-center">
                      <Input
                        type="color"
                        className="w-10 h-8 p-1 cursor-pointer"
                        value={form.secondary_color ?? "#b45309"}
                        onChange={(e) => patch({ secondary_color: e.target.value })}
                      />
                      <Input
                        value={form.secondary_color ?? "#b45309"}
                        onChange={(e) => patch({ secondary_color: e.target.value })}
                        className="font-mono text-xs h-8 flex-1 uppercase font-semibold"
                      />
                    </div>
                  </div>
                </div>

                {/* Định dạng số vào sổ & mã chứng nhận */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Định dạng Số vào sổ cấp</Label>
                    <Input
                      value={form.log_book_prefix ?? "C01.27/{{year}}/CN-{{number}}"}
                      onChange={(e) => patch({ log_book_prefix: e.target.value })}
                      placeholder="C01.27/{{year}}/CN-{{number}}"
                      className="h-8 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Định dạng Tiền tố Mã chứng chỉ</Label>
                    <Input
                      value={form.cert_number_prefix ?? "BVCT-CME-{{year}}"}
                      onChange={(e) => patch({ cert_number_prefix: e.target.value })}
                      placeholder="BVCT-CME-{{year}}"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Checkbox mặc định */}
            <div className="flex items-center gap-2 pt-2 border-t">
              <input
                id="chk-default"
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => patch({ is_default: e.target.checked })}
                className="size-4 rounded accent-primary cursor-pointer"
              />
              <Label htmlFor="chk-default" className="cursor-pointer text-xs font-semibold">
                Đặt làm mẫu chứng nhận mặc định cho các khóa đào tạo của bệnh viện
              </Label>
            </div>

            {selected && (
              <div className="flex justify-between items-center pt-3 border-t">
                <div className="flex gap-2">
                  {!selected.is_default && (
                    <Button variant="outline" size="sm" onClick={() => onSetDefault(selected)} className="text-xs h-8 gap-1">
                      <Star className="size-3.5 text-amber-500 fill-amber-500" /> Đặt làm mặc định
                    </Button>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 text-xs h-8 gap-1"
                  onClick={() => setConfirmDel(selected)}
                >
                  <Trash2 className="size-3.5" /> Xoá mẫu này
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* CỘT 3: LIVE PREVIEW BẢN IN CHỨNG NHẬN (A4 LANDSCAPE) */}
        <Card className="shadow-xs sticky top-4">
          <CardHeader className="p-3 pb-2 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xs font-bold flex items-center gap-1.5">
                  <Award className="size-3.5 text-primary" /> Mô Phỏng Bản In A4 Khổ Ngang
                </CardTitle>
                <CardDescription className="text-[11px]">
                  Bản in hoàn chỉnh đúng chuẩn Bộ Y tế & BVĐK TW Cần Thơ
                </CardDescription>
              </div>

              {/* Zoom & Print controls */}
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewScale((s) => Math.max(0.3, s - 0.05))}
                  className="h-7 w-7"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="size-3.5" />
                </Button>
                <span className="text-[10px] font-mono font-bold w-10 text-center">
                  {Math.round(previewScale * 100)}%
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewScale((s) => Math.min(0.8, s + 0.05))}
                  className="h-7 w-7"
                  title="Phóng to"
                >
                  <ZoomIn className="size-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTestPrint}
                  className="h-7 text-xs px-2 gap-1 border-primary/40 text-primary hover:bg-primary/10 ml-1 font-semibold"
                >
                  <Printer className="size-3" /> In thử
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-2">
            <div
              className="border rounded-xl bg-slate-200 dark:bg-slate-900/60 overflow-auto p-3 flex justify-center shadow-inner"
              style={{ maxHeight: "78vh" }}
            >
              <style>{buildCertPrintStyles(form.primary_color, form.secondary_color || undefined)}</style>
              <div
                style={{
                  transform: `scale(${previewScale})`,
                  transformOrigin: "top center",
                  width: "297mm",
                  height: "210mm",
                  marginBottom: `calc((210mm * ${previewScale}) - 210mm)`,
                }}
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MODAL XÁC NHẬN XOÁ MẪU */}
      <Dialog open={!!confirmDel} onOpenChange={(v) => !v && setConfirmDel(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
              <Trash2 className="size-4" /> Xoá mẫu chứng nhận
            </DialogTitle>
            <DialogDescription className="text-xs">
              Bạn có chắc chắn muốn xoá mẫu chứng nhận “<strong>{confirmDel?.name}</strong>”? Thao tác này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmDel(null)} className="text-xs">
              Huỷ
            </Button>
            <Button variant="destructive" size="sm" onClick={onDelete} disabled={del.isPending} className="text-xs">
              Xác nhận xoá
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
