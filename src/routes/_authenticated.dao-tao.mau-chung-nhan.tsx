import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Star, Trash2, Plus, Save, Upload, ImageIcon, Loader2, X } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  fileToDataUrl,
  type CertTemplate,
  type CertTemplateInput,
} from "@/features/training/use-cert-templates";
import { buildCertPrintStyles, buildCertSheetHtml } from "@/features/training/certificate-html";
import type { CertRow } from "@/features/training/use-training";

export const Route = createFileRoute("/_authenticated/dao-tao/mau-chung-nhan")({
  head: () => ({ meta: [{ title: "Mẫu chứng nhận đào tạo" }] }),
  component: Page,
});

const SAMPLE_ROW: CertRow = {
  id: "sample",
  code: "CN-DEMO-0001",
  status: "ISSUED",
  issued_at: new Date().toISOString(),
  expire_at: null,
  verification_hash: "0000000000000000000000000000000000000000000000000000000000000000",
  student_code: "HV001",
  student_name: "Nguyễn Văn A",
  class_code: "LOP-2026-01",
  class_name: "Lớp bồi dưỡng chuyên môn năm 2026",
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
      name: `Mẫu ${list.length + 1}`,
    });
    setDirty(true);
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
      toast.success("Đã lưu mẫu chứng nhận");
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
      toast.success("Đã xoá mẫu");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onSetDefault = async (t: CertTemplate) => {
    try {
      await setDef.mutateAsync(t.id);
      toast.success("Đã đặt làm mẫu mặc định");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onLogoFile = async (file: File) => {
    if (file.size > 500 * 1024) {
      toast.error("Logo tối đa 500KB");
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

  const previewHtml = useMemo(() => {
    return buildCertSheetHtml(SAMPLE_ROW, "", "", tenantName, form);
  }, [form, tenantName]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mẫu chứng nhận"
        crumbs={[{ label: "Đào tạo" }, { label: "Mẫu chứng nhận" }]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={onNew}>
              <Plus className="size-4 mr-1" /> Mẫu mới
            </Button>
            <Button onClick={onSave} disabled={save.isPending || !dirty}>
              {save.isPending ? (
                <Loader2 className="size-4 mr-1 animate-spin" />
              ) : (
                <Save className="size-4 mr-1" />
              )}
              Lưu
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[280px,1fr,minmax(360px,480px)] gap-4">
        {/* List */}
        <Card>
          <CardContent className="p-3 space-y-1">
            <div className="text-xs font-medium text-muted-foreground px-2 py-1">
              Danh sách ({list.length})
            </div>
            {q.isLoading && <div className="text-sm text-muted-foreground p-2">Đang tải…</div>}
            {list.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  if (dirty && !confirm("Bỏ thay đổi chưa lưu?")) return;
                  setSelectedId(t.id);
                }}
                className={`w-full text-left px-3 py-2 rounded-md text-sm hover:bg-muted flex items-center justify-between gap-2 ${selectedId === t.id ? "bg-muted font-medium" : ""}`}
              >
                <span className="truncate flex-1">{t.name}</span>
                {t.is_default && (
                  <Badge variant="secondary" className="text-xs">
                    Mặc định
                  </Badge>
                )}
              </button>
            ))}
            {list.length === 0 && !q.isLoading && (
              <div className="text-sm text-muted-foreground p-2">
                Chưa có mẫu. Nhấn “Mẫu mới” để tạo.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Form */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1 md:col-span-2">
                <Label>Tên mẫu</Label>
                <Input
                  value={form.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="Mẫu mặc định"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <Label>Logo đơn vị phát hành</Label>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-24 rounded-md border bg-muted flex items-center justify-center overflow-hidden">
                    {form.logo_url ? (
                      <img
                        src={form.logo_url}
                        alt="logo"
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="size-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                    >
                      {uploading ? (
                        <Loader2 className="size-4 mr-1 animate-spin" />
                      ) : (
                        <Upload className="size-4 mr-1" />
                      )}
                      Tải logo lên
                    </Button>
                    {form.logo_url && (
                      <Button variant="ghost" size="sm" onClick={() => patch({ logo_url: null })}>
                        <X className="size-4 mr-1" /> Gỡ logo
                      </Button>
                    )}
                    <p className="text-xs text-muted-foreground">PNG / JPG / SVG, tối đa 500KB.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Tên đơn vị phát hành</Label>
                <Input
                  value={form.issuer_name ?? ""}
                  onChange={(e) => patch({ issuer_name: e.target.value || null })}
                  placeholder="Bệnh viện ABC"
                />
              </div>
              <div className="space-y-1">
                <Label>Cơ quan chủ quản</Label>
                <Input
                  value={form.issuer_title ?? ""}
                  onChange={(e) => patch({ issuer_title: e.target.value || null })}
                  placeholder="Sở Y tế Tỉnh XYZ"
                />
              </div>

              <div className="space-y-1">
                <Label>Tiêu đề chính</Label>
                <Input
                  value={form.header_title}
                  onChange={(e) => patch({ header_title: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Tiêu đề phụ</Label>
                <Input
                  value={form.subtitle}
                  onChange={(e) => patch({ subtitle: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label>Câu dẫn (trước tên học viên)</Label>
                <Input
                  value={form.intro_text}
                  onChange={(e) => patch({ intro_text: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Câu dẫn (trước tên lớp)</Label>
                <Input
                  value={form.body_text}
                  onChange={(e) => patch({ body_text: e.target.value })}
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <Label>Ghi chú chân trang</Label>
                <Textarea
                  rows={2}
                  value={form.footer_note ?? ""}
                  onChange={(e) => patch({ footer_note: e.target.value || null })}
                  placeholder="Ví dụ: Chứng nhận có giá trị trong hệ thống đào tạo liên tục ngành y tế."
                />
              </div>

              <div className="space-y-1">
                <Label>Chức danh người ký</Label>
                <Input
                  value={form.signer_title ?? ""}
                  onChange={(e) => patch({ signer_title: e.target.value || null })}
                  placeholder="Giám đốc"
                />
              </div>
              <div className="space-y-1">
                <Label>Tên người ký</Label>
                <Input
                  value={form.signer_name ?? ""}
                  onChange={(e) => patch({ signer_name: e.target.value || null })}
                  placeholder={tenantName ?? "Nguyễn Văn B"}
                />
              </div>

              <div className="space-y-1">
                <Label>Nơi ký</Label>
                <Input
                  value={form.signer_location ?? ""}
                  onChange={(e) => patch({ signer_location: e.target.value || null })}
                  placeholder="Hà Nội"
                />
              </div>
              <div className="space-y-1">
                <Label>Màu chủ đạo</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    className="w-14 h-10 p-1"
                    value={form.primary_color}
                    onChange={(e) => patch({ primary_color: e.target.value })}
                  />
                  <Input
                    value={form.primary_color}
                    onChange={(e) => patch({ primary_color: e.target.value })}
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="md:col-span-2 flex items-center gap-2 pt-2">
                <input
                  id="chk-default"
                  type="checkbox"
                  checked={form.is_default}
                  onChange={(e) => patch({ is_default: e.target.checked })}
                  className="size-4"
                />
                <Label htmlFor="chk-default" className="cursor-pointer">
                  Đặt làm mẫu mặc định của đơn vị
                </Label>
              </div>
            </div>

            {selected && (
              <div className="flex justify-between pt-3 border-t">
                <div className="flex gap-2">
                  {!selected.is_default && (
                    <Button variant="outline" size="sm" onClick={() => onSetDefault(selected)}>
                      <Star className="size-4 mr-1" /> Đặt mặc định
                    </Button>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => setConfirmDel(selected)}
                >
                  <Trash2 className="size-4 mr-1" /> Xoá mẫu
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Preview */}
        <Card>
          <CardContent className="p-3">
            <div className="text-xs font-medium text-muted-foreground mb-2">
              Xem trước (dữ liệu mẫu)
            </div>
            <div
              className="border rounded-md bg-muted/30 overflow-auto p-2"
              style={{ maxHeight: "70vh" }}
            >
              <style>{buildCertPrintStyles(form.primary_color)}</style>
              <div
                style={{ transform: "scale(0.42)", transformOrigin: "top left", width: "297mm" }}
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!confirmDel} onOpenChange={(v) => !v && setConfirmDel(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xoá mẫu chứng nhận</DialogTitle>
            <DialogDescription>
              Xác nhận xoá “{confirmDel?.name}”? Thao tác không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDel(null)}>
              Huỷ
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={del.isPending}>
              Xoá
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
